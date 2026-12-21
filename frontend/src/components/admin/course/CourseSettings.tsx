import CoverField from '@/components/admin/CoverField';
import TagPicker from '@/components/admin/TagPicker';
import type { CourseRequest } from '@/services/adminApi';
import type { Category, CourseRow, Tag } from '@/services/types';

interface CourseSettingsProps {
  value: CourseRequest;
  categories: Category[];
  tags: Tag[];
  /** The courses that may follow this one: every other course. */
  others: CourseRow[];
  disabled: boolean;
  onChange: (patch: Partial<CourseRequest>) => void;
  onTagCreated: () => void;
}

/** What a course says about itself: how it is announced, filed and followed. */
export default function CourseSettings({ value, categories, tags, others, disabled, onChange, onTagCreated }: CourseSettingsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm text-t2 sm:col-span-2">Titre du cours
        <input required maxLength={160} disabled={disabled} value={value.title} className="input mt-2" onChange={(event) => onChange({ title: event.target.value })} />
      </label>
      <label className="block text-sm text-t2 sm:col-span-2">Résumé
        <textarea rows={3} maxLength={600} disabled={disabled} value={value.summary} className="input mt-2" placeholder="Ce qu’on saura faire à la fin du cours."
          onChange={(event) => onChange({ summary: event.target.value })} />
      </label>
      <label className="block text-sm text-t2 sm:col-span-2">Prérequis
        <input maxLength={300} disabled={disabled} value={value.prerequisites} className="input mt-2" placeholder="Ex. Savoir ouvrir un terminal."
          onChange={(event) => onChange({ prerequisites: event.target.value })} />
      </label>
      <label className="block text-sm text-t2">Thème
        <select disabled={disabled} value={value.categoryId ?? ''} className="input mt-2" onChange={(event) => onChange({ categoryId: event.target.value ? Number(event.target.value) : null })}>
          <option value="">Choisir un thème</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <label className="block text-sm text-t2">Cours à suivre ensuite
        <select disabled={disabled} value={value.nextCourseId ?? ''} className="input mt-2" onChange={(event) => onChange({ nextCourseId: event.target.value ? Number(event.target.value) : null })}>
          <option value="">Aucun</option>
          {others.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
      </label>
      <div className="sm:col-span-2">
        <TagPicker tags={tags} selected={value.tagIds} onChange={(tagIds) => onChange({ tagIds })} onCreated={onTagCreated} />
      </div>
      <CoverField value={value.coverImage} disabled={disabled} onChange={(coverImage) => onChange({ coverImage })}
        hint="Format 16:9, idéalement 1600 × 900. Elle annonce le cours dans la liste et dans les partages." />
    </div>
  );
}
