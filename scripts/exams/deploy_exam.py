#!/usr/bin/env python3
"""Puts an exam, published, with its variants, into production over ssh.

The exam is described by a JSON file kept outside the repository (it holds the expected answers):
  {"title": "...", "category": "<theme name>", "tags": ["<tag name>"],
   "presentation": {summary, skills[], prerequisites, references, environment, setupCheck, cover},
   "rules": {durationMinutes, passPercent, distinctionPercent, resultDelayDays},
   "steps": [{title, minimumPoints, blocks: [...]}]}
Each variant is a pair `<name>-<n>.<ext>` (the file the candidate downloads) and `reponses-<n>.json`
(the expected answer for every short-answer key of the exam).

By default nothing leaves the machine: the SQL is written to --sql and checked. --deploy sends it.
It never needs the admin password: rows go in through psql inside the database container, files into
the private bucket with the credentials the MinIO container already holds. An exam whose address
exists is refused, never overwritten: a published version is not rewritten.

Usage: deploy_exam.py exam.json --variants DIR [--sql out.sql] [--draft] [--deploy]
Environment: LESCRACKS_SSH_HOST (default contabo), LESCRACKS_URL (default https://lescracks.com).
"""
import argparse
import json
import os
import re
import subprocess
import sys
import unicodedata
import urllib.request
import uuid
from pathlib import Path

SHORT = 'SHORT'
ASKS_ANSWER = {'QUIZ', 'SPOT', 'ORDER', 'SHORT', 'WRITTEN', 'CODE', 'LINK', 'DEPOSIT'}


def slug_of(title):
    folded = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', folded)).strip('-')


def quote(text):
    """A SQL string literal that survives any content: dollar quoting with a tag the text cannot contain."""
    tag = 'q'
    while f'${tag}$' in text:
        tag += 'q'
    return f'${tag}${text}${tag}$'


def load_variants(directory):
    answers = {}
    for path in directory.glob('reponses-*.json'):
        number = path.stem.rsplit('-', 1)[1]
        answers[number] = json.loads(path.read_text())
    variants = []
    for path in sorted(p for p in directory.iterdir() if p.is_file() and not p.name.startswith('reponses-')):
        match = re.search(r'-(\d+)\.[^/]+$', path.name)
        if not match or match.group(1) not in answers:
            continue
        variants.append({'number': match.group(1), 'file': path, 'answers': answers[match.group(1)]})
    return variants


def problems(exam, variants, publish):
    found = []
    if not exam.get('title', '').strip():
        found.append('The exam has no title.')
    steps = exam.get('steps') or []
    if not steps:
        found.append('The exam has no step.')
    rules = exam.get('rules') or {}
    if not 15 <= rules.get('durationMinutes', 0) <= 720:
        found.append('The duration goes from 15 minutes to 12 hours.')
    if not 1 <= rules.get('passPercent', 0) <= 100 or not rules.get('passPercent', 0) <= rules.get('distinctionPercent', 0) <= 100:
        found.append('The pass mark and the distinction mark are inconsistent.')
    if not 1 <= rules.get('resultDelayDays', 0) <= 60:
        found.append('The result is announced between 1 and 60 days.')
    presentation = exam.get('presentation') or {}
    if publish and (not presentation.get('summary', '').strip() or not presentation.get('skills')):
        found.append('A published exam needs a summary and at least one skill.')
    keys = {block.get('answerKey') for step in steps for block in step.get('blocks', []) if block.get('type') == SHORT}
    identifiers = [block['id'] for step in steps for block in step.get('blocks', [])]
    if len(identifiers) != len(set(identifiers)):
        found.append('Two blocks share an identifier.')
    if keys and not variants:
        found.append('The exam asks for short answers but no variant was found.')
    for variant in variants:
        missing = sorted(key for key in keys if not str(variant['answers'].get(key, '')).strip())
        if missing:
            found.append(f"Variant {variant['number']} has no expected answer for: {', '.join(missing)}.")
    return found


def build_sql(exam, variants, keys, publish, label_format):
    slug = slug_of(exam['title'])
    presentation = json.dumps(exam.get('presentation') or {}, ensure_ascii=False)
    content = json.dumps({'steps': exam['steps']}, ensure_ascii=False)
    rules = exam['rules']
    out = ['BEGIN;',
           f"DO $$ BEGIN IF EXISTS (SELECT 1 FROM exams WHERE slug = {quote(slug)}) THEN RAISE EXCEPTION 'The exam {slug} already exists'; END IF; END $$;"]
    category = exam.get('category')
    if category:
        out.append(f"DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM categories WHERE name = {quote(category)}) THEN RAISE EXCEPTION 'No theme named %', {quote(category)}; END IF; END $$;")
    out.append(f"INSERT INTO exams (slug, title, category_id) VALUES ({quote(slug)}, {quote(exam['title'].strip())}, "
               + (f"(SELECT id FROM categories WHERE name = {quote(category)})" if category else 'NULL') + ');')
    for tag in exam.get('tags') or []:
        out.append(f"DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM tags WHERE name = {quote(tag)}) THEN RAISE EXCEPTION 'No tag named %', {quote(tag)}; END IF; END $$;")
        out.append(f"INSERT INTO exam_tags (exam_id, tag_id) SELECT e.id, t.id FROM exams e, tags t WHERE e.slug = {quote(slug)} AND t.name = {quote(tag)};")
    status = 'PUBLISHED' if publish else 'DRAFT'
    out.append("INSERT INTO exam_versions (exam_id, number, status, presentation, content, duration_minutes, pass_percent, distinction_percent, "
               "result_delay_days, published_at) SELECT id, 1, "
               f"'{status}', {quote(presentation)}::jsonb, {quote(content)}::jsonb, {rules['durationMinutes']}, {rules['passPercent']}, "
               f"{rules['distinctionPercent']}, {rules['resultDelayDays']}, " + ('now()' if publish else 'NULL') + f" FROM exams WHERE slug = {quote(slug)};")
    for variant, key in zip(variants, keys):
        answers = json.dumps(variant['answers'], ensure_ascii=False)
        file = variant['file']
        out.append("INSERT INTO exam_variants (exam_id, label, file_key, file_name, file_size, answers) SELECT id, "
                   f"{quote(label_format.format(n=variant['number']))}, {quote(key)}, {quote(file.name)}, {file.stat().st_size}, {quote(answers)}::jsonb "
                   f"FROM exams WHERE slug = {quote(slug)};")
    out.append('COMMIT;')
    return slug, '\n'.join(out) + '\n'


SSH_OPTIONS = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=30', '-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=8',
               '-o', 'ControlMaster=auto', '-o', 'ControlPath=/tmp/lescracks-exam-%C', '-o', 'ControlPersist=300']


def ssh(host, command, stdin=None, binary=None):
    """One multiplexed connection for every call: opening a new one takes tens of seconds on the server."""
    return subprocess.run(['ssh', *SSH_OPTIONS, host, command], input=binary if binary is not None else stdin, check=True,
                          capture_output=True, text=binary is None and stdin is not None, timeout=900)


def send_files(host, work, pairs):
    """All the variant files in one tar stream, named by the key they will have."""
    import io
    import tarfile
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode='w') as bundle:
        for file, key in pairs:
            bundle.add(file, arcname=key)
    ssh(host, f'tar -x -C {work}', binary=buffer.getvalue())


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('exam', type=Path)
    parser.add_argument('--variants', required=True, type=Path)
    parser.add_argument('--sql', type=Path, default=Path('exam-deploy.sql'))
    parser.add_argument('--label', default='Variante {n}', help='Label of a variant, {n} being its number.')
    parser.add_argument('--draft', action='store_true', help='Leave the version unpublished.')
    parser.add_argument('--deploy', action='store_true', help='Send it to production. Without it, only the SQL is written.')
    args = parser.parse_args()

    exam = json.loads(args.exam.read_text())
    variants = load_variants(args.variants)
    publish = not args.draft
    found = problems(exam, variants, publish)
    if found:
        sys.exit('Not ready:\n- ' + '\n- '.join(found))

    keys = [f'{uuid.uuid4()}{variant["file"].suffix.lower()}' for variant in variants]
    slug, sql = build_sql(exam, variants, keys, publish, args.label)
    args.sql.write_text(sql)
    args.sql.chmod(0o600)
    print(f'{slug}: {len(variants)} variant(s), {"published" if publish else "draft"}; SQL in {args.sql} (holds the expected answers: keep it private)')
    if not args.deploy:
        print('Dry run: nothing was sent. Add --deploy to put it in production.')
        return

    host = os.environ.get('LESCRACKS_SSH_HOST', 'contabo')
    site = os.environ.get('LESCRACKS_URL', 'https://lescracks.com').rstrip('/')
    work = f'/tmp/exam-{uuid.uuid4().hex[:8]}'
    ssh(host, f'mkdir -p {work}')
    try:
        # Files first: a row that names a missing file is worse than a file nobody names.
        send_files(host, work, [(variant['file'], key) for variant, key in zip(variants, keys)])
        names = ' '.join(keys)
        ssh(host, f'cd {work} && for k in {names}; do docker cp "$k" lescracks-minio:/tmp/"$k"; done && docker exec lescracks-minio sh -c '
                  f'"export MC_HOST_prod=http://\\$MINIO_ROOT_USER:\\$MINIO_ROOT_PASSWORD@localhost:9000; for k in {names}; do '
                  f'mc cp --attr Content-Type=application/octet-stream /tmp/\\$k prod/lescracks-private/\\$k >/dev/null && rm /tmp/\\$k; done"')
        result = ssh(host, 'docker exec -i lescracks-postgres sh -c "psql -U \\$POSTGRES_USER -d \\$POSTGRES_DB -q -v ON_ERROR_STOP=1"', stdin=sql)
        print(result.stdout.strip() or 'rows inserted')
    finally:
        ssh(host, f'rm -rf {work}')
    if publish:
        try:
            with urllib.request.urlopen(f'{site}/api/exams/{slug}', timeout=20) as response:
                print(f'{site}/examens/{slug}: the API answers {response.status}')
        except Exception as failure:
            print(f'The rows are in, but the public page did not answer yet: {failure}')


if __name__ == '__main__':
    main()
