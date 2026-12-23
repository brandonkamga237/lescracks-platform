import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import ArticleRow from '@/components/blog/ArticleRow';
import SEO from '@/components/common/SEO';
import InterestShelf from '@/components/dashboard/InterestShelf';
import DashboardTools from '@/components/member/DashboardTools';
import DashSection from '@/components/member/DashSection';
import CoursesShelf from '@/components/member/CoursesShelf';
import ExamsShelf from '@/components/member/ExamsShelf';
import MyAgenda from '@/components/member/MyAgenda';
import MyLearning from '@/components/member/MyLearning';
import MyProofs from '@/components/member/MyProofs';
import NextStep from '@/components/member/NextStep';
import { Container } from '@/components/ui/container';
import { RowsLoading } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/useApi';
import { useLearning } from '@/hooks/useLearning';
import { useSession } from '@/hooks/useSession';
import { withoutHackathons } from '@/lib/events';
import { splitMyEvents } from '@/lib/myEvents';
import { api } from '@/services/api';

const SHELVES = 2;
const STARTERS = 3;
const todayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * The member's dashboard answers four questions: what do I do next, what is ahead for me, what
 * can I learn or prove, and what is worth reading. Figures and past rendez-vous live on the profile.
 */
export default function MemberHome() {
  const { user } = useSession();
  const [now] = useState(() => Date.now());
  const mine = useApi((signal) => api.myEvents(signal), [], `my-events:${user?.id}`);
  const reading = useApi((signal) => api.myReading(4, signal), [], `my-reading:${user?.id}`);
  const upcoming = useApi((signal) => api.upcomingEvents(0, 9, signal), [], 'events:upcoming:dashboard');
  const recent = useApi((signal) => api.articles(0, 5, signal), [], 'articles:latest');
  const themes = useApi((signal) => api.themes(signal), [], 'themes');
  const learning = useLearning();
  const exams = useApi((signal) => api.exams({ size: 6 }, signal), [], 'exams:dashboard');

  const agenda = mine.data ? splitMyEvents(mine.data) : null;
  const registered = new Set(mine.data?.map((event) => event.id));
  const open = withoutHackathons(upcoming.data?.content ?? []).filter((event) => !registered.has(event.id));
  // Nothing read yet: the newest articles stand in, so the first visit already offers something to open.
  const starters = (recent.data?.content ?? []).slice(0, STARTERS);
  const resumed = reading.data ?? [];
  const toRead = resumed.length ? resumed : reading.loading ? [] : starters;
  // The themes never repeat an article already listed above them.
  const listed = new Set(toRead.map((article) => article.id));
  const examList = exams.data?.exams.content ?? [];
  // The hero takes the first thing under way, so the list below skips it; with nothing under way the hero suggests an exam.
  const underWay = learning.exams.length + learning.courses.length;
  const suggestion = examList.find((exam) => !learning.registered.has(exam.slug));
  const shelves = (themes.data ?? []).filter((theme) => user?.interestIds.includes(theme.id)).slice(0, SHELVES);

  return (
    <>
      <SEO title="Tableau de bord" url="/" />
      <Container className="flex items-center justify-between gap-4 pb-6 pt-8 sm:pt-10">
        <div className="min-w-0">
          <p className="label">{todayFormat.format(now)}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{user?.firstName ? `Bonjour ${user.firstName}` : 'Bonjour'}<span className="text-gold-ink">.</span></h1>
        </div>
        <DashboardTools />
      </Container>

      <Container className="space-y-10 pb-20">
        <NextStep learning={learning} suggestion={suggestion} />
        {/* A phone reads top to bottom by importance: what to resume, what is ahead, what to read. A wide screen puts the agenda beside the rest. */}
        <div className="grid gap-10 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-x-12">
          <MyLearning learning={learning} skip={underWay > 0 ? 1 : 0} className="xl:col-start-1" />

          <div className="min-w-0 space-y-10 xl:col-start-2 xl:row-span-5 xl:row-start-1">
            <MyAgenda agenda={agenda} loading={mine.loading} failed={Boolean(mine.error)} onRetry={mine.reload} suggestion={open[0]} />
            <MyProofs />
          </div>

          <ExamsShelf exams={examList} registered={learning.registered} className="xl:col-start-1" />
          <CoursesShelf courses={learning.catalogue} className="xl:col-start-1" />

          <div className="min-w-0 xl:col-start-1">
            <DashSection id="reading-title" title={resumed.length ? 'Reprendre ta lecture' : 'À lire'} more={{ to: '/blog', label: 'Blog' }}>
              {toRead.length > 0
                ? <ul className="border-t border-line">{toRead.map((article) => <li key={article.id}><ArticleRow article={article} dense /></li>)}</ul>
                : (reading.loading || recent.loading) && <RowsLoading rows={STARTERS} label="Chargement des articles…" />}
            </DashSection>
          </div>

          <div className="min-w-0 space-y-10 xl:col-start-1">
            {shelves.length > 0
              ? shelves.map((theme) => <InterestShelf key={theme.id} theme={theme} listed={listed} />)
              : themes.data && (
                <Link to="/profil#a-propos" className="group flex items-center gap-4 border-y border-line py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium group-hover:text-gold-ink">Choisis tes thèmes</span>
                    <span className="mt-0.5 block text-xs text-t3">Ton tableau de bord te proposera les articles qui vont avec.</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-t4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              )}
          </div>
        </div>
      </Container>
    </>
  );
}
