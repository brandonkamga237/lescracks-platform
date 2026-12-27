import type { ArticleSummary, CourseCardItem } from '@/services/types';

export interface FirstStep {
  key: 'themes' | 'lesson' | 'article';
  done: boolean;
  title: string;
  /** What is proposed, by its name: a course or an article the member can open now. */
  detail: string;
  to: string;
  action: string;
}

interface Arrival {
  interests: number[];
  courses: CourseCardItem[];
  /** How many articles the member already opened. */
  read: number;
  article?: { title: string; to: string };
  courseTo: (slug: string) => string;
}

/** What someone who just arrived can do first, ticked from what they really did. A step with nothing to offer is left out. */
export function firstSteps({ interests, courses, read, article, courseTo }: Arrival): FirstStep[] {
  const started = courses.some((course) => (course.done ?? 0) > 0);
  const course = courses[0];
  const steps: FirstStep[] = [{
    key: 'themes', done: interests.length > 0, title: 'Choisis tes thèmes', detail: 'Les articles proposés ici suivront tes goûts.', to: '/profil#a-propos', action: 'Choisir',
  }];
  if (course) steps.push({ key: 'lesson', done: started, title: 'Termine ta première leçon', detail: course.title, to: courseTo(course.slug), action: 'Voir le cours' });
  if (article || read > 0) steps.push({ key: 'article', done: read > 0, title: 'Lis un article', detail: article?.title ?? 'Tous les articles t’attendent dans le blog.', to: article?.to ?? '/blog', action: 'Lire' });
  return steps;
}

/** The newest articles, those of the member's themes first. */
export function articlesFor(articles: ArticleSummary[], interests: number[], count: number): ArticleSummary[] {
  const liked = (article: ArticleSummary) => Number(interests.includes(article.categoryId));
  return [...articles].sort((a, b) => liked(b) - liked(a)).slice(0, count);
}
