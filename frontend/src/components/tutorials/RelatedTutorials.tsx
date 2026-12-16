import TutorialCard from '@/components/tutorials/TutorialCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import type { Tutorial } from '@/services/types';

const SHOWN = 2;

/** What to watch after this one: its category first, the latest videos when it is alone there. */
export default function RelatedTutorials({ tutorial }: { tutorial: Tutorial }) {
  const related = useApi(async (signal) => {
    const others = async (categoryId?: number) => {
      const page = await api.tutorials({ categoryId, size: SHOWN + 1 }, signal);
      return page.content.filter((item) => item.id !== tutorial.id).slice(0, SHOWN);
    };
    const same = await others(tutorial.categoryId);
    return same.length > 0 ? { title: 'Dans la même catégorie', items: same } : { title: 'Derniers tutoriels', items: await others() };
  }, [tutorial.id, tutorial.categoryId], `related-tutorials:${tutorial.id}`);

  if (!related.data || related.data.items.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="mt-14">
      <h2 id="related-title" className="text-xl font-semibold tracking-tight text-t1">{related.data.title}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {related.data.items.map((item) => <li key={item.id}><TutorialCard tutorial={item} /></li>)}
      </ul>
    </section>
  );
}
