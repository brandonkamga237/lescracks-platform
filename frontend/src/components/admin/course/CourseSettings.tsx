import CoverField from '@/components/admin/CoverField';
import TagPicker from '@/components/admin/TagPicker';
import { Panel } from '@/components/admin/viz';
import type { CourseRequest } from '@/services/adminApi';
import type { Category, CourseRow, Tag } from '@/services/types';

interface CourseSettingsProps {
  value: CourseRequest;
  categories: Category[];
  tags: Tag[];
  /** The courses that may follow this one: every other course. */
  others: CourseRow[];
  onChange: (patch: Partial<CourseRequest>) => void;
  onTagCreated: () => void;
}

/** What a course says about itself: how it is announced, filed and followed. */
export default function CourseSettings({ value, categories, tags, others, onChange, onTagCreated }: CourseSettingsProps) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <CoverField value={value.coverImage} onChange={(coverImage) => onChange({ coverImage })} hint="Format 16:9, idéalement 1600 × 900." />
        <label className="block text-sm text-t2">Résumé
          <textarea rows={4} maxLength={600} value={value.summary} className="input mt-2" placeholder="Ce qu’on saura faire à la fin du cours." onChange={(event) => onChange({ summary: event.target.value })} />
        </label>
        <label className="block text-sm text-t2">Prérequis
          <input maxLength={300} value={value.prerequisites} className="input mt-2" placeholder="Ex. Savoir ouvrir un terminal." onChange={(event) => onChange({ prerequisites: event.target.value })} />
        </label>
      </div>
      <Panel title="Classement">
        <div className="space-y-4">
          <label className="block text-sm text-t2">Thème
            <select value={value.categoryId ?? ''} className="input mt-2" onChange={(event) => onChange({ categoryId: event.target.value ? Number(event.target.value) : null })}>
              <option value="">Choisir un thème</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <TagPicker tags={tags} selected={value.tagIds} onChange={(tagIds) => onChange({ tagIds })} onCreated={onTagCreated} />
          <label className="block text-sm text-t2">Cours à suivre ensuite
            <select value={value.nextCourseId ?? ''} className="input mt-2" onChange={(event) => onChange({ nextCourseId: event.target.value ? Number(event.target.value) : null })}>
              <option value="">Aucun</option>
              {others.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
          </label>
        </div>
      </Panel>
    </div>
  );
}
