import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from '@/components/icons';

import SEO from '@/components/common/SEO';
import ShareButton from '@/components/common/ShareButton';
import VideoPlayer from '@/components/media/VideoPlayer';
import RelatedCourses from '@/components/course/RelatedCourses';
import RelatedTutorials from '@/components/tutorials/RelatedTutorials';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { TypeTag } from '@/components/ui/type-tag';
import { useApi } from '@/hooks/useApi';
import { tutorialPath } from '@/lib/slugs';
import { youtubeThumbnail } from '@/lib/youtube';
import { api } from '@/services/api';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

/** One tutorial: the video first, then what it teaches. */
export default function TutorialDetail() {
  const { slug = '' } = useParams();
  const request = useApi((signal) => api.tutorial(slug, signal), [slug], `tutorial:${slug}`);
  const tutorial = !request.loading && !request.error ? request.data : null;
  const missing = request.error?.status === 404;
  const poster = tutorial ? tutorial.coverImage || youtubeThumbnail(tutorial.youtubeUrl) : null;

  return (
    <article>
      <SEO title={tutorial?.title ?? (missing ? 'Tutoriel introuvable' : 'Tutoriel')} description={tutorial?.description ?? 'Les tutoriels vidéo LesCracks.'} image={poster || undefined} url={tutorial ? tutorialPath(tutorial) : '/tutoriels'} />
      <Container className="pb-20 pt-6 sm:pt-8">
        <Link to="/tutoriels" className="group inline-flex min-h-10 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />Tous les tutoriels
        </Link>

        {request.loading && (
          <Loading label="Chargement du tutoriel…" className="mt-3 max-w-4xl space-y-4">
            <Skeleton className="aspect-[16/9]" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </Loading>
        )}
        {missing && <div className="py-16"><EmptyState title="Ce tutoriel est introuvable." description="Il a peut-être été retiré, ou le lien est incomplet." action={<Button asChild variant="secondary"><Link to="/tutoriels">Retour aux tutoriels</Link></Button>} /></div>}
        {!missing && request.error && <div className="py-16"><ErrorState title="Impossible de charger le tutoriel." message={request.error.message} onRetry={request.reload} /></div>}

        {tutorial && (
          <div className="mt-3 max-w-4xl">
            <VideoPlayer key={tutorial.id} url={tutorial.youtubeUrl} title={tutorial.title} poster={poster} platform="YouTube" />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <TypeTag kind="tutorial">Tutoriel</TypeTag>
              {tutorial.categoryName && <span className="text-sm font-medium text-gold-ink">{tutorial.categoryName}</span>}
            </div>
            <h1 className="mt-2 break-words text-[1.75rem] font-bold leading-tight tracking-tight sm:text-3xl">{tutorial.title}</h1>
            <p className="mt-3 text-sm text-t4">
              {tutorial.publishedAt && <>Publié le <time dateTime={tutorial.publishedAt}>{dateFormat.format(new Date(tutorial.publishedAt))}</time></>}
              {tutorial.publishedAt && tutorial.durationMinutes ? ' · ' : ''}
              {tutorial.durationMinutes ? `${tutorial.durationMinutes} min de vidéo` : ''}
            </p>
            <p className="reading-text mt-6 whitespace-pre-line break-words text-t2">{tutorial.description}</p>
            {tutorial.tags.length > 0 && (
              <ul aria-label="Sujets abordés" className="mt-8 flex flex-wrap gap-2">
                {tutorial.tags.map((tag) => <li key={tag} className="rounded-full border border-line px-3 py-1.5 text-sm text-t3">{tag}</li>)}
              </ul>
            )}
            <ShareButton title={tutorial.title} path={tutorialPath(tutorial)} label="Partager le tutoriel" className="mt-8 w-full sm:w-auto" />
            <RelatedTutorials tutorial={tutorial} />
            <RelatedCourses categoryId={tutorial.categoryId} />
          </div>
        )}
      </Container>
    </article>
  );
}
