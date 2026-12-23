import { useState } from 'react';

import ArticleRow from '@/components/blog/ArticleRow';
import SEO from '@/components/common/SEO';
import CourseRow from '@/components/course/CourseRow';
import InterestShelf from '@/components/dashboard/InterestShelf';
import ExamRow from '@/components/exam/ExamRow';
import { HelpCircle } from '@/components/icons';
import ArticleSearch from '@/components/member/ArticleSearch';
import DashSection from '@/components/member/DashSection';
import MyAgenda from '@/components/member/MyAgenda';
import MyLearning from '@/components/member/MyLearning';
import MyProofs from '@/components/member/MyProofs';
import NextStep, { type NextStepItem } from '@/components/member/NextStep';
import PanelLink from '@/components/member/PanelLink';
import ProfilePrompt from '@/components/member/ProfilePrompt';
import { Container } from '@/components/ui/container';
import { Loading, RowsLoading, Skeleton } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/useApi';
import { useLearning } from '@/hooks/useLearning';
import { useSession } from '@/hooks/useSession';
import { withoutHackathons } from '@/lib/events';
import { splitMyEvents } from '@/lib/myEvents';
import { api } from '@/services/api';

const SHELVES = 2;
const ARTICLES = 3;
const DISCOVERIES = 2;
const todayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * The member's dashboard: the one thing to do now, then what they can learn or read. The side
 * column holds what has a date or a count. Nothing is shown twice, and a block with nothing to
 * say is not drawn.
 */
export default function MemberHome() {
  const { user } = useSession();
  const [now] = useState(() => Date.now());
  const mine = useApi((signal) => api.myEvents(signal), [], `my-events:${user?.id}`);
  const reading = useApi((signal) => api.myReading(ARTICLES, signal), [], `my-reading:${user?.id}`);
  const upcoming = useApi((signal) => api.upcomingEvents(0, 9, signal), [], 'events:upcoming:dashboard');
  const recent = useApi((signal) => api.articles(0, ARTICLES, signal), [], 'articles:dashboard');
  const themes = useApi((signal) => api.themes(signal), [], 'themes');
  const exams = useApi((signal) => api.exams({ size: 6 }, signal), [], 'exams:dashboard');
  const review = useApi((signal) => api.review(signal), [], `my-review:${user?.id}`);
  const learning = useLearning();

  const agenda = mine.data ? splitMyEvents(mine.data) : null;
  const registered = new Set(mine.data?.map((event) => event.id));
  const joinable = withoutHackathons(upcoming.data?.content ?? []).find((event) => !registered.has(event.id));
  const datesAhead = Boolean(agenda && (agenda.live.length > 0 || agenda.coming.length > 0 || joinable));
  const due = review.data?.due ?? 0;

  // The top card takes the first thing under way; with nothing under way, a course comes before an exam: one learns before one proves.
  const examList = exams.data?.exams.content ?? [];
  const freshCourses = learning.catalogue.filter((course) => !course.done);
  const freshExams = examList.filter((exam) => !learning.registered.has(exam.slug));
  let next: NextStepItem | null = null;
  if (learning.exams[0]) next = { kind: 'sitting', step: learning.exams[0], cover: examList.find((exam) => exam.slug === learning.exams[0].registration.examSlug)?.cover ?? '' };
  else if (learning.courses[0]) next = { kind: 'course', course: learning.courses[0] };
  else if (freshCourses[0]) next = { kind: 'course', course: freshCourses[0] };
  else if (freshExams[0]) next = { kind: 'exam', exam: freshExams[0] };
  const settling = learning.loading || (exams.loading && !exams.data);
  const newCourses = freshCourses.filter((course) => !(next?.kind === 'course' && next.course.slug === course.slug)).slice(0, DISCOVERIES);
  const newExams = freshExams.filter((exam) => !(next?.kind === 'exam' && next.exam.slug === exam.slug)).slice(0, DISCOVERIES);

  // Nothing read yet: the newest articles stand in, so the first visit already offers something to open.
  const resumed = reading.data ?? [];
  const toRead = resumed.length ? resumed : reading.loading ? [] : recent.data?.content ?? [];
  const listed = new Set(toRead.map((article) => article.id));
  const shelves = (themes.data ?? []).filter((theme) => user?.interestIds.includes(theme.id)).slice(0, SHELVES);

  const agendaPanel = <MyAgenda agenda={agenda} loading={mine.loading} failed={Boolean(mine.error)} onRetry={mine.reload} suggestion={joinable} />;

  return (
    <>
      <SEO title="Tableau de bord" url="/" />
      <Container className="flex items-center justify-between gap-6 pb-4 pt-5 sm:pb-5 lg:pt-8">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">
          {user?.firstName ? `Bonjour ${user.firstName}` : 'Bonjour'}
          <span className="mt-0.5 block font-sans text-sm font-normal tracking-normal text-t3 first-letter:uppercase">{todayFormat.format(now)}</span>
        </h1>
        <ArticleSearch />
      </Container>

      <Container className="grid gap-x-10 gap-y-8 pb-16 xl:grid-cols-[minmax(0,1fr)_20rem] xl:grid-rows-[auto_auto_1fr] xl:gap-y-4">
        <div className="min-w-0 xl:col-span-2 xl:mb-4">
          {next && !settling ? <NextStep item={next} /> : settling && <Loading label="Chargement de ta prochaine étape…"><Skeleton className="h-36" /></Loading>}
        </div>

        {/* What has a date or is due comes second on a phone; what can wait closes the page. */}
        {(datesAhead || due > 0) && (
          <div className="grid min-w-0 content-start gap-4 sm:grid-cols-2 xl:col-start-2 xl:row-start-2 xl:grid-cols-1">
            {due > 0 && <PanelLink to="/cours/revision" Icon={HelpCircle} title={`${due} question${due > 1 ? 's' : ''} à réviser`}>Quelques minutes pour ne pas oublier.</PanelLink>}
            {datesAhead && agendaPanel}
          </div>
        )}

        <div className="min-w-0 space-y-8 xl:col-start-1 xl:row-span-2 xl:row-start-2">
          <MyLearning exams={learning.exams.slice(1)} courses={learning.courses.slice(learning.exams.length > 0 ? 0 : 1)} />

          {!settling && newCourses.length + newExams.length > 0 && (
            <DashSection id="discover-title" title="À découvrir">
              <ul>
                {newCourses.map((course) => <li key={`course-${course.slug}`}><CourseRow course={course} dense mixed /></li>)}
                {newExams.map((exam) => <li key={`exam-${exam.slug}`}><ExamRow exam={exam} dense mixed /></li>)}
              </ul>
            </DashSection>
          )}

          <DashSection id="reading-title" title={resumed.length ? 'Reprendre ta lecture' : 'À lire'} more={{ to: '/blog', label: 'Tous les articles' }}>
            {toRead.length > 0
              ? <ul>{toRead.map((article) => <li key={article.id}><ArticleRow article={article} dense /></li>)}</ul>
              : (reading.loading || recent.loading) && <RowsLoading rows={ARTICLES} label="Chargement des articles…" />}
          </DashSection>

          {shelves.map((theme) => <InterestShelf key={theme.id} theme={theme} listed={listed} />)}
        </div>

        <div className="grid min-w-0 content-start gap-4 sm:grid-cols-2 xl:col-start-2 xl:row-start-3 xl:grid-cols-1">
          {!datesAhead && agendaPanel}
          <MyProofs />
          {user && <ProfilePrompt user={user} />}
        </div>
      </Container>
    </>
  );
}
