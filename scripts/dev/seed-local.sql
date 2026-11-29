-- Local development data: members, articles, rendez-vous, Talks, certificates and badges.
-- Safe to run twice (it stops if the demo members already exist). Never run it on production.
--
--   docker exec -i lescracks-postgres-dev psql -U postgres -d lescracks -v ON_ERROR_STOP=1 < scripts/dev/seed-local.sql
--
-- Every demo member signs in with the password below. The admin comes from the backend's
-- own bootstrap (admin / admin in the dev profile), not from this file.
\set demo_password 'Cracks2026!'

CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- psql does not substitute variables inside a DO body, so the hash travels as a setting.
SELECT set_config('seed.hash', crypt(:'demo_password', gen_salt('bf', 10)), false);

DO $seed$
DECLARE
  hash text := current_setting('seed.hash');
  members text[][] := ARRAY[
    ['ada@lescracks.test',    'Ada',    'Nkomo',    'Douala',   'STUDENT',      'FIND_JOB'],
    ['moussa@lescracks.test', 'Moussa', 'Diallo',   'Dakar',    'EMPLOYED', 'LEVEL_UP'],
    ['aicha@lescracks.test',  'Aïcha',  'Traoré',   'Abidjan',  'CAREER_CHANGE','FREELANCE'],
    ['kevin@lescracks.test',  'Kevin',  'Mbarga',   'Yaoundé',  'STUDENT',      'BUILD_PROJECT'],
    ['fatou@lescracks.test',  'Fatou',  'Sow',      'Dakar',    'EMPLOYED', 'LEVEL_UP'],
    ['yann@lescracks.test',   'Yann',   'Tchoumi',  'Douala',   'STUDENT',      'FIND_JOB'],
    ['sarah@lescracks.test',  'Sarah',  'Ouédraogo','Ouagadougou','EMPLOYED','BUILD_PROJECT'],
    ['ismael@lescracks.test', 'Ismaël', 'Keita',    'Bamako',   'CAREER_CHANGE','FREELANCE']
  ];
  m text[];
  acc bigint;
  ev bigint;
  cert_n int := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM accounts WHERE email = 'ada@lescracks.test') THEN
    RAISE NOTICE 'Demo data already present, nothing to do.';
    RETURN;
  END IF;

  -- The demo article from the backend seeder carries a placeholder image: let it show the typographic cover.
  UPDATE articles SET cover_image = '' WHERE slug = 'bienvenue-sur-lescracks';

  -- Members ----------------------------------------------------------------
  FOREACH m SLICE 1 IN ARRAY members LOOP
    INSERT INTO accounts (email, password_hash, first_name, last_name, status, email_verified, provider, created_at, last_seen_at)
    VALUES (m[1], hash, m[2], m[3], 'ACTIVE', true, 'LOCAL', now() - (random() * interval '200 days'), now() - (random() * interval '5 days'))
    RETURNING id INTO acc;
    INSERT INTO member_profiles (account_id, username, location, country, situation, goal, bio, public_bio, public_location, marketing_consent, onboarded_at)
    VALUES (acc, lower(m[2]) || '-' || lower(m[3]), m[4], 'CM', m[5], m[6],
            'Je découvre la tech pas à pas et j''aime apprendre en construisant.', true, true, true, now());
  END LOOP;

  -- Articles ----------------------------------------------------------------
  INSERT INTO articles (category_id, title, description, cover_image, status, slug, published_at, body, plain_text, reading_minutes)
  SELECT c.id, a.title, a.descr, '', 'PUBLISHED', a.slug, now() - (a.days || ' days')::interval,
         jsonb_build_object('html', '<p>' || a.descr || '</p><h2>Le point de départ</h2><p>On commence par poser les bases, puis on construit un exemple concret que tu peux reproduire chez toi.</p><h2>Ce qu''il faut retenir</h2><ul><li>Comprendre avant d''optimiser</li><li>Écrire un petit test pour chaque idée</li><li>Relire son code le lendemain</li></ul>'),
         a.descr, a.minutes
  FROM (VALUES
    ('Fondamentaux & langages',     'De HTTP/1.0 à HTTP/3 : comment le web a appris à évoluer',            'Chaque version de HTTP est née pour supprimer une attente.',                  'http-1-0-a-http-3',            4,  15),
    ('Fondamentaux & langages',     'Comprendre et construire un serveur web from scratch',                  'Un serveur web tient en quelques dizaines de lignes : voyons lesquelles.',    'serveur-web-from-scratch',     12, 20),
    ('Architecture & qualité',      'Le Singleton en Java : six implémentations et leurs pièges',            'Six façons d''écrire un Singleton, et celle qu''il faut vraiment retenir.',   'singleton-en-java',            30, 12),
    ('Backend & bases de données',  'PostgreSQL : trois index qui changent tout',                            'Comment lire un plan d''exécution et choisir le bon index.',                  'postgresql-trois-index',       45, 10),
    ('Développement web',           'Ouvrir son localhost depuis son téléphone',                             'Tester son application sur un vrai téléphone, sans rien déployer.',           'localhost-depuis-son-telephone',2,  8),
    ('DevOps & Cloud',              'Docker en pratique : de la commande au Compose',                        'Ce qu''il faut savoir de Docker pour travailler au quotidien.',               'docker-en-pratique',           60, 14),
    ('Cybersécurité',               'Mots de passe : ce que le hachage change vraiment',                     'Pourquoi on ne stocke jamais un mot de passe, et ce qu''on stocke à la place.','mots-de-passe-et-hachage',    75, 9),
    ('Carrière tech',               'Préparer un premier entretien technique',                               'Ce que les recruteurs regardent, et comment s''y préparer sans stress.',      'premier-entretien-technique',  90, 7)
  ) AS a(cat, title, descr, slug, days, minutes)
  JOIN categories c ON c.name = a.cat;

  -- Rendez-vous ---------------------------------------------------------------
  INSERT INTO events (title, description, type, format, start_date, end_date, location, status, slug, registration_count)
  VALUES
    ('Atelier : ton premier endpoint REST',     'Deux heures pour écrire, tester et documenter une API.',          'WORKSHOP',   'ONLINE',  now() + interval '6 days',  now() + interval '6 days 2 hours',  NULL,                 'PUBLISHED', 'atelier-premier-endpoint-rest', 0),
    ('Webinaire : débuter en cybersécurité',    'Par où commencer, quels réflexes, quelles ressources.',          'WEBINAR',    'ONLINE',  now() + interval '13 days', now() + interval '13 days 1 hour',  NULL,                 'PUBLISHED', 'webinaire-debuter-cybersecurite', 0),
    ('Conférence : la tech africaine en 2027',  'Quatre intervenants, un panel et des échanges avec la salle.',   'CONFERENCE', 'HYBRID',  now() + interval '27 days', now() + interval '27 days 4 hours', 'Douala, Akwa',    'PUBLISHED', 'conference-tech-africaine-2027', 0),
    ('Atelier : Git sans peur',                 'Branches, rebase et résolution de conflits, en pratique.',       'WORKSHOP',   'ONLINE',  now() - interval '20 days', now() - interval '20 days' + interval '2 hours', NULL,         'COMPLETED', 'atelier-git-sans-peur', 0),
    ('Webinaire : lire un plan d''exécution',   'Comprendre pourquoi une requête SQL est lente.',                  'WEBINAR',    'ONLINE',  now() - interval '45 days', now() - interval '45 days' + interval '1 hour',  NULL,         'COMPLETED', 'webinaire-plan-execution', 0),
    ('Conférence : premiers pas en open source','Contribuer à un projet, de la première issue à la fusion.',      'CONFERENCE', 'OFFLINE', now() - interval '80 days', now() - interval '80 days' + interval '3 hours',  'Yaoundé, Bastos','COMPLETED','conference-open-source', 0);

  -- Registrations: everyone for the next workshop, the first five for the past ones.
  INSERT INTO event_registrations (event_id, user_id, status)
  SELECT e.id, a.id, 'REGISTERED' FROM events e, accounts a
  WHERE e.slug = 'atelier-premier-endpoint-rest' AND a.email LIKE '%@lescracks.test';
  INSERT INTO event_registrations (event_id, user_id, status)
  SELECT e.id, a.id, 'REGISTERED' FROM events e, accounts a
  WHERE e.slug IN ('webinaire-debuter-cybersecurite', 'conference-tech-africaine-2027') AND a.email IN ('ada@lescracks.test', 'moussa@lescracks.test', 'aicha@lescracks.test');
  INSERT INTO event_registrations (event_id, user_id, status)
  SELECT e.id, a.id, CASE WHEN a.email = 'ismael@lescracks.test' THEN 'ABSENT' ELSE 'ATTENDED' END
  FROM events e, accounts a
  WHERE e.status = 'COMPLETED' AND a.email IN ('ada@lescracks.test', 'moussa@lescracks.test', 'aicha@lescracks.test', 'kevin@lescracks.test', 'ismael@lescracks.test');

  UPDATE events SET registration_count = (SELECT count(*) FROM event_registrations r WHERE r.event_id = events.id AND r.status <> 'CANCELLED');

  -- Certificates for those who attended, and the matching badge ------------------
  FOR ev, acc IN
    SELECT r.event_id, r.user_id FROM event_registrations r WHERE r.status = 'ATTENDED'
  LOOP
    cert_n := cert_n + 1;
    INSERT INTO certificates (code, user_id, event_id, kind, holder_name, title, event_date, status, issued_at)
    SELECT 'LCDEMO' || lpad(cert_n::text, 4, '0'), a.id, e.id, 'PARTICIPATION', a.first_name || ' ' || a.last_name,
           'Participation à ' || lower(left(e.title, 1)) || substr(e.title, 2), e.start_date, 'ISSUED', e.end_date
    FROM accounts a, events e WHERE a.id = acc AND e.id = ev;
  END LOOP;

  INSERT INTO member_badges (badge_id, user_id, reason)
  SELECT b.id, r.user_id, 'Présent à un rendez-vous'
  FROM badges b, (SELECT DISTINCT user_id FROM event_registrations WHERE status = 'ATTENDED') r
  WHERE b.code = 'EVENT_PARTICIPANT';
  INSERT INTO member_badges (badge_id, user_id, reason)
  SELECT b.id, a.id, 'Parmi les premiers membres'
  FROM badges b, accounts a WHERE b.code = 'FOUNDING_MEMBER' AND a.email IN ('ada@lescracks.test', 'moussa@lescracks.test');

  -- Talk -----------------------------------------------------------------------
  INSERT INTO talk_videos (title, description, guest, youtube_url, duration_minutes, published_at, status)
  VALUES
    ('Du bootcamp à ingénieure backend',    'Un parcours de reconversion, les erreurs évitées et les conseils qui comptent.', 'Nadège Fotso',    'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 48, now() - interval '5 days',  'PUBLISHED'),
    ('Construire un produit avec peu de moyens', 'Lancer, mesurer, ajuster : le récit d''un produit né à Dakar.',               'Cheikh Ndiaye',   'https://www.youtube.com/watch?v=jNQXAC9IVRw', 52, now() - interval '25 days', 'PUBLISHED'),
    ('Open source : pourquoi et comment',   'Contribuer à un projet quand on débute.',                                          'Léa Mballa',      'https://www.youtube.com/watch?v=9bZkp7q19f0', 41, now() - interval '50 days', 'PUBLISHED'),
    ('Le métier de DevOps, vu de l''intérieur', 'Une journée type, les outils et ce qu''on apprend en astreinte.',               'Abdoulaye Cissé', 'https://www.youtube.com/watch?v=kJQP7kiw5Fk', 57, now() - interval '75 days', 'PUBLISHED');
END
$seed$;
