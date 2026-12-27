import { useState } from 'react';

import ArticleRow from '@/components/blog/ArticleRow';
import SEO from '@/components/common/SEO';
import ArticleSearch from '@/components/member/ArticleSearch';
import DashSection from '@/components/member/DashSection';
import FirstSteps from '@/components/member/FirstSteps';
import MyAgenda from '@/components/member/MyAgenda';
import MyLearning from '@/components/member/MyLearning';
import NextStep, { type NextStepItem } from '@/components/member/NextStep';
import PanelLink from '@/components/member/PanelLink';
import { Container } from '@/components/ui/container';
import { Loading, RowsLoading, Skeleton } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/useApi';
import { useLearning } from '@/hooks/useLearning';
import { useReminder } from '@/hooks/useReminder';
import { useSession } from '@/hooks/useSession';
import { useSnooze } from '@/hooks/useSnooze';
import { articlesFor, firstSteps } from '@/lib/dashboard';
import { withoutHackathons } from '@/lib/events';
import { splitMyEvents } from '@/lib/myEvents';
import { articlePath, coursePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

const ARTICLES = 4;
const RECENT = 12;
const todayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * The member's dashboard, meant to be read in one glance. Someone who has started nothing is told
 * where to begin; anyone else gets back to what they were doing. One thing in gold, the rest in
 * short lines, and a block with nothing to say is not drawn.
 */
export default function MemberHome() {
  const { user } = useSession();
  const [now] = useState(() => Date.now());
  const mine = useApi((signal) => api.myEvents(signal), [], `my-events:${user?.id}`);
  const reading = useApi((signal) => api.myReading(ARTICLES, signal), [], `my-reading:${user?.id}`);
  const upcoming = useApi((signal) => api.upcomingEvents(0, 9, signal), [], 'events:upcoming:dashboard');
  const recent = useApi((signal) => api.articles(0, RECENT, signal), [], 'articles:dashboard');
  const exams = useApi((signal) => api.exams({ size: 6 }, signal), [], 'exams:dashboard');
  const learning = useLearning();
  const reminder = useReminder();
  const interests = user?.interestIds ?? [];

  const agenda = mine.data ? splitMyEvents(mine.data) : null;
  const registered = new Set(mine.data?.map((event) => event.id));
  const joinable = withoutHackathons(upcoming.data?.content ?? []).find((event) => !registered.has(event.id));
  const signedUp = Boolean(agenda && (agenda.live.length > 0 || agenda.coming.length > 0));
  const [dateHidden, hideDate] = useSnooze(joinable ? `event-${joinable.id}` : 'no-event');
  const datesAhead = signedUp || Boolean(mine.error) || Boolean(agenda && joinable && !dateHidden);

  const settling = learning.loading || (exams.loading && !exams.data) || (reading.loading && !reading.data) || (recent.loading && !recent.data);
  const examList = exams.data?.exams.content ?? [];
  const freshCourses = learning.catalogue.filter((course) => !course.done);
  const freshExams = examList.filter((exam) => !learning.registered.has(exam.slug));

  // Nothing read yet: the newest articles stand in, so the first visit already offers something to open.
  const resumed = reading.data ?? [];
  const suggestions = articlesFor(recent.data?.content ?? [], interests, ARTICLES + 1);

  const arriving = learning.exams.length === 0 && learning.registered.size === 0 && freshCourses.length === learning.catalogue.length;
  const steps = firstSteps({
    interests, courses: learning.catalogue, read: resumed.length, courseTo: coursePath,
    article: suggestions[0] && { title: suggestions[0].title, to: articlePath(suggestions[0]) },
  });
  const [stepsHidden, hideSteps] = useSnooze('first-steps');
  const guided = !settling && arriving && !stepsHidden && steps.some((step) => !step.done);

  // The top takes the first thing under way; with nothing under way, a course comes before an exam: one learns before one proves.
  let next: NextStepItem | null = null;
  if (learning.exams[0]) next = { kind: 'sitting', step: learning.exams[0], exam: examList.find((exam) => exam.slug === learning.exams[0].registration.examSlug) };
  else if (learning.courses[0]) next = { kind: 'course', course: learning.courses[0] };
  else if (freshCourses[0]) next = { kind: 'course', course: freshCourses[0] };
  else if (freshExams[0]) next = { kind: 'exam', exam: freshExams[0] };
  // Something under way always stays in front of the member; a mere suggestion can be put off.
  const suggested = Boolean(next && next.kind !== 'sitting' && !(next.kind === 'course' && next.course.done));
  const [nextHidden, hideNext] = useSnooze(next?.kind === 'course' ? `course-${next.course.slug}` : next?.kind === 'exam' ? `exam-${next.exam.slug}` : 'next');
  // Closing the first steps does not bring up another suggestion in their place.
  const pointed = !settling && !guided && !(arriving && stepsHidden) && next && !(suggested && nextHidden) ? next : null;

  // The article named in the first steps is not repeated below them.
  const named = guided && steps.some((step) => step.key === 'article' && !step.done) ? suggestions[0]?.id : undefined;
  const toRead = (resumed.length ? resumed : suggestions.filter((article) => article.id !== named)).slice(0, ARTICLES);
  // The first steps already ask something of the member: the reminders wait for their turn.
  const reminded = guided ? null : reminder;
  const aside = datesAhead || reminded !== null;

  return (
    <>
      <SEO title="Tableau de bord" url="/" />
      <Container className="flex items-center justify-between gap-6 pb-5 pt-5 lg:pt-10">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight sm:text-3xl [overflow-wrap:anywhere]">
          {user?.firstName ? `Bonjour ${user.firstName}` : 'Bonjour'}
          <span className="mt-1 block font-sans text-sm font-normal tracking-normal text-t3 first-letter:uppercase">{todayFormat.format(now)}</span>
        </h1>
        <ArticleSearch />
      </Container>

      <Container className="space-y-8 pb-16">
        {settling && <Loading label="Chargement de ton tableau de bord…"><Skeleton className="h-36" /></Loading>}
        {guided && <FirstSteps steps={steps} onHide={hideSteps} />}
        {pointed && <NextStep item={pointed} onHide={suggested ? hideNext : undefined} />}

        <div className={cn('grid gap-x-10 gap-y-8', aside && 'xl:grid-cols-[minmax(0,1fr)_19rem]')}>
          {/* What has a date or is due comes before the rest on a phone. */}
          {aside && (
            <div className="grid min-w-0 content-start gap-3 sm:grid-cols-2 xl:col-start-2 xl:row-start-1 xl:grid-cols-1">
              {datesAhead && <MyAgenda agenda={agenda} loading={mine.loading} failed={Boolean(mine.error)} onRetry={mine.reload} suggestion={joinable} onHide={hideDate} />}
              {reminded && <PanelLink {...reminded} />}
            </div>
          )}

          <div className="min-w-0 space-y-8 xl:col-start-1 xl:row-start-1">
            {/* Someone still looking for where to begin is not handed a catalogue as well. */}
            {!settling && !guided && (
              <MyLearning
                exams={learning.exams.slice(1)}
                courses={learning.courses.slice(learning.exams.length > 0 ? 0 : 1)}
                newCourses={freshCourses.filter((course) => !(pointed?.kind === 'course' && pointed.course.slug === course.slug))}
                newExams={freshExams.filter((exam) => !(pointed?.kind === 'exam' && pointed.exam.slug === exam.slug))}
              />
            )}

            {(toRead.length > 0 || settling) && (
              <DashSection id="reading-title" title={resumed.length ? 'Reprendre ta lecture' : 'À lire'} more={{ to: '/blog', label: 'Tous les articles' }}>
                {toRead.length > 0
                  ? <ul className="-my-3 grid gap-x-8 sm:grid-cols-2">{toRead.map((article, index) => <li key={article.id} className={cn('min-w-0', index === 3 && 'max-sm:hidden')}><ArticleRow article={article} /></li>)}</ul>
                  : <RowsLoading rows={2} label="Chargement des articles…" />}
              </DashSection>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
