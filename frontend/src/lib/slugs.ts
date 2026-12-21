import type { ArticleSummary, EventSummary } from '@/services/types';

export function articlePath(article: Pick<ArticleSummary, 'id' | 'slug'>): string {
  return `/blog/${article.slug || article.id}`;
}

export function tutorialPath(tutorial: { slug: string }): string {
  return `/tutoriels/${tutorial.slug}`;
}

export function coursePath(slug: string, lessonSlug?: string): string {
  return lessonSlug ? `/cours/${slug}/${lessonSlug}` : `/cours/${slug}`;
}

export function examPath(slug: string): string {
  return `/examens/${slug}`;
}

export function eventPath(event: Pick<EventSummary, 'id' | 'slug'>): string {
  return `/rendez-vous/${event.slug || event.id}`;
}
