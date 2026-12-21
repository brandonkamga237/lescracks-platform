import { useState } from 'react';

import TagPicker from '@/components/admin/TagPicker';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { Exam } from '@/services/types';

interface ClassificationFieldsProps {
  examId: number;
  categoryId: number | null;
  tagIds: number[];
  /** The exam as the server now holds it, once the filing is saved. */
  onSaved: (exam: Exam) => void;
}

/** The theme and the tags that let visitors find the exam. They belong to the exam, so they save on their own, version or not. */
export default function ClassificationFields({ examId, categoryId, tagIds, onSaved }: ClassificationFieldsProps) {
  const categories = useApi((signal) => api.categories(signal), []);
  const tags = useApi((signal) => api.tags(signal), []);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function file(nextCategory: number | null, nextTags: number[]) {
    setBusy(true);
    setFailure('');
    try {
      onSaved(await adminApi.classifyExam(examId, nextCategory, nextTags));
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : 'Le classement n’a pas pu être enregistré.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={busy} className="space-y-4 rounded-lg border border-line-soft p-4">
      <legend className="px-1 text-sm font-medium text-t1">Classement</legend>
      <p className="text-xs text-t4">Le thème et les étiquettes filtrent la liste des examens, comme pour le blog. Ils s’enregistrent tout de suite, sans nouvelle version.</p>
      <label className="block text-sm text-t2">Thème
        <select value={categoryId ?? ''} className="input mt-2" onChange={(event) => void file(event.target.value ? Number(event.target.value) : null, tagIds)}>
          <option value="">Choisir un thème</option>
          {(categories.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <TagPicker tags={tags.data ?? []} selected={tagIds} onChange={(next) => void file(categoryId, next)} onCreated={tags.reload} />
      {failure && <p role="alert" className="text-sm text-error">{failure}</p>}
    </fieldset>
  );
}
