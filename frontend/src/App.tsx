import { lazy, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';

import ThemeSync from '@/components/common/ThemeSync';
import { rememberArrival } from '@/lib/arrival';
import { useSession } from '@/hooks/useSession';
import AdminLayout from '@/components/layout/AdminLayout';
import AuthCallback from '@/pages/AuthCallback';
import AuthPage, { ResetPasswordPage } from '@/pages/AuthPage';
import AdminLogin from '@/pages/AdminLogin';
import Landing from '@/pages/Landing';
import NotFound from '@/pages/NotFound';
import SiteShell from '@/components/site/SiteShell';
import { Button } from '@/components/ui/button';

// Only the landing page and sign-in ship in the first load; each other page is its own chunk,
// so a visitor reading one article never downloads the code highlighter for the whole site.
const About = lazy(() => import('@/pages/About'));
const EvenementDetail = lazy(() => import('@/pages/EvenementDetail'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Terms = lazy(() => import('@/pages/Terms'));
const VerifyEmail = lazy(() => import('@/pages/VerifyEmail'));
const Unsubscribe = lazy(() => import('@/pages/Unsubscribe'));
const NewsletterConfirm = lazy(() => import('@/pages/NewsletterConfirm'));
const Evenements = lazy(() => import('@/pages/Evenements'));
const Profile = lazy(() => import('@/pages/Profile'));
const Security = lazy(() => import('@/pages/Security'));
const Blog = lazy(() => import('@/pages/Blog'));
const BlogPost = lazy(() => import('@/pages/BlogPost'));
const Courses = lazy(() => import('@/pages/Courses'));
const CourseReview = lazy(() => import('@/pages/CourseReview'));
const CourseDetail = lazy(() => import('@/pages/CourseDetail'));
const CourseLesson = lazy(() => import('@/pages/CourseLesson'));
const Exams = lazy(() => import('@/pages/Exams'));
const ExamDetail = lazy(() => import('@/pages/ExamDetail'));
const ExamSitting = lazy(() => import('@/pages/ExamSitting'));
const Tutorials = lazy(() => import('@/pages/Tutorials'));
const TutorialDetail = lazy(() => import('@/pages/TutorialDetail'));

// The back office is never part of a visitor's first load: it ships as its own chunk.
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminAudience = lazy(() => import('@/pages/admin/AdminAudience'));
const AdminAcquisition = lazy(() => import('@/pages/admin/AdminAcquisition'));
const AdminParticipation = lazy(() => import('@/pages/admin/AdminParticipation'));
const AdminMemberPortrait = lazy(() => import('@/pages/admin/AdminMemberPortrait'));
const AdminCategories = lazy(() => import('@/pages/admin/AdminCategories'));
const AdminEvents = lazy(() => import('@/pages/admin/AdminEvents'));
const AdminEventParticipants = lazy(() => import('@/pages/admin/AdminEventParticipants'));
const AdminBadges = lazy(() => import('@/pages/admin/AdminBadges'));
const AdminComments = lazy(() => import('@/pages/admin/AdminComments'));
const Attestation = lazy(() => import('@/pages/Attestation'));
const MemberProfile = lazy(() => import('@/pages/MemberProfile'));
const AdminBlog = lazy(() => import('@/pages/admin/AdminBlog'));
const AdminPerformance = lazy(() => import('@/pages/admin/AdminPerformance'));
const AdminRetention = lazy(() => import('@/pages/admin/AdminRetention'));
const AdminActivation = lazy(() => import('@/pages/admin/AdminActivation'));
const AdminOpportunities = lazy(() => import('@/pages/admin/AdminOpportunities'));
const AdminQuality = lazy(() => import('@/pages/admin/AdminQuality'));
const AdminShareLinks = lazy(() => import('@/pages/admin/AdminShareLinks'));
const AdminSegments = lazy(() => import('@/pages/admin/AdminSegments'));
const AdminNewsletter = lazy(() => import('@/pages/admin/AdminNewsletter'));
const AdminAdmins = lazy(() => import('@/pages/admin/AdminAdmins'));
const AdminTags = lazy(() => import('@/pages/admin/AdminTags'));
const AdminTutorials = lazy(() => import('@/pages/admin/AdminTutorials'));
const AdminExams = lazy(() => import('@/pages/admin/AdminExams'));
const AdminCourses = lazy(() => import('@/pages/admin/AdminCourses'));
const AdminExamPreview = lazy(() => import('@/pages/admin/AdminExamPreview'));
const AdminExamEditor = lazy(() => import('@/pages/admin/AdminExamEditor'));
const AdminCourseEditor = lazy(() => import('@/pages/admin/AdminCourseEditor'));
const AdminCourseStatistics = lazy(() => import('@/pages/admin/AdminCourseStatistics'));
const AdminLessonEditor = lazy(() => import('@/pages/admin/AdminLessonEditor'));
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'));
const ArticleStudio = lazy(() => import('@/pages/admin/ArticleStudio'));
const Welcome = lazy(() => import('@/pages/Welcome'));
const MemberHome = lazy(() => import('@/pages/MemberHome'));

function Waiting() {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 text-t3">
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-gold-400 border-t-transparent motion-reduce:animate-none" />
      <p>Vérification de ta session…</p>
    </div>
  );
}

function PageLoading() {
  return (
    <div role="status" aria-label="Chargement" className="flex min-h-screen items-center justify-center">
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-gold-400 border-t-transparent motion-reduce:animate-none" />
    </div>
  );
}

function SessionFailure() {
  const { error, reload } = useSession();
  return <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-6 text-center">
    <h1 className="font-display text-3xl text-t1">Ta session est indisponible</h1>
    <p role="alert" className="mt-4 text-t3">{error?.message}</p>
    <p className="mt-3 text-sm text-t4">Un problème de serveur ne signifie pas que tu es déconnecté.</p>
    <Button type="button" onClick={() => void reload().catch(() => undefined)} className="mt-6">Réessayer</Button>
    <Link to="/blog" className="mt-4 text-sm text-t2 underline">Lire le blog</Link>
  </div>;
}

interface MemberRouteProps {
  children: ReactNode;
}

/** Signed in or not, everyone may read the catalogue; only the door differs. */
function MemberRoute({ children }: MemberRouteProps) {
  const { isLoading, isSignedIn, error } = useSession();
  const location = useLocation();
  if (isLoading) return <Waiting />;
  if (error) return <SessionFailure />;
  if (!isSignedIn) return <Navigate to={`/connexion?retour=${encodeURIComponent(`${location.pathname}${location.search}${location.hash}`)}`} state={{ expired: true }} replace />;
  return <>{children}</>;
}

/**
 * A non-admin lands on the catalogue rather than on a refusal: they did nothing wrong,
 * they simply followed a link that was not for them.
 */
interface AdminRouteProps {
  /** Full-screen tools (the writing studio) bring their own chrome. */
  bare?: boolean;
}

function AdminRoute({ bare = false }: AdminRouteProps) {
  const { isLoading, isSignedIn, isAdmin, error } = useSession();
  const location = useLocation();
  if (isLoading) return <Waiting />;
  if (error) return <SessionFailure />;
  if (!isSignedIn) return <Navigate to={`/admin/connexion?retour=${encodeURIComponent(`${location.pathname}${location.search}${location.hash}`)}`} replace />;
  if (!isAdmin) return <Navigate to="/blog" replace />;
  if (bare) return <Suspense fallback={<Waiting />}><Outlet /></Suspense>;
  return <AdminLayout><Suspense fallback={<Waiting />}><Outlet /></Suspense></AdminLayout>;
}

/** One address, two doors: a visitor gets the landing, a member their dashboard. */
function Home() {
  const { isSignedIn, isAdmin, user } = useSession();
  return isSignedIn && !isAdmin && user ? <MemberHome /> : <Landing />;
}

// Pages where the welcome questions must not interrupt: signing in, legal reading, the welcome itself.
const WELCOME_EXEMPT = ['/bienvenue', '/desabonnement', '/newsletter/confirmer', '/auth/callback', '/connexion', '/inscription', '/reinitialiser', '/verifier-email', '/conditions-utilisation', '/politique-confidentialite', '/admin'];

function AppRoutes() {
  const location = useLocation();
  const { isSignedIn, isAdmin, user } = useSession();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => { rememberArrival(`${location.pathname}${location.search}`, location.search); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Once after sign-up, whatever the way in: the welcome questions, then back where the member was going.
  if (isSignedIn && !isAdmin && user?.onboardingRequired && !WELCOME_EXEMPT.some((path) => location.pathname.startsWith(path))) {
    return <Navigate to={`/bienvenue?retour=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace />;
  }

  return (
    <Suspense fallback={<PageLoading />}>
    <Routes>
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/connexion" element={<AuthPage key="login" mode="login" />} />
      <Route path="/inscription" element={<AuthPage key="register" mode="register" />} />
      <Route path="/reinitialiser" element={<ResetPasswordPage />} />
      <Route path="/verifier-email" element={<VerifyEmail />} />
      <Route path="/desabonnement" element={<Unsubscribe />} />
      <Route path="/newsletter/confirmer" element={<NewsletterConfirm />} />
      <Route path="/admin/connexion" element={<AdminLogin />} />

      <Route path="/formations" element={<Navigate to="/cours" replace />} />
      {/* The library became the blog: links already shared keep working. */}
      <Route path="/ressources" element={<Navigate to="/blog" replace />} />
      <Route path="/ressources/:slug" element={<LegacyArticle />} />
      {/* Events became rendez-vous: links already shared keep working. */}
      <Route path="/evenements" element={<Navigate to="/rendez-vous" replace />} />
      <Route path="/evenements/:id" element={<LegacyRendezVous />} />
      <Route path="/cracklab/*" element={<Navigate to="/" replace />} />
      <Route path="/bienvenue" element={<MemberRoute><Suspense fallback={<Waiting />}><Welcome /></Suspense></MemberRoute>} />
      {/* Sitting an exam takes the whole screen: nothing else to read or click. */}
      <Route path="/examens/:slug/epreuve" element={<MemberRoute><ExamSitting /></MemberRoute>} />
      {/* The platform: one frame for every page, members and visitors alike. Reading stays open. */}
      <Route element={<SiteShell />}>
        <Route path="/" element={<Home />} />
        {/* Reading is what brings people in; asking them to sign up first is what keeps them out. */}
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/cours" element={<Courses />} />
        <Route path="/cours/revision" element={<CourseReview />} />
        <Route path="/cours/:slug" element={<CourseDetail />} />
        <Route path="/cours/:slug/:lessonSlug" element={<CourseLesson />} />
        <Route path="/examens" element={<Exams />} />
        <Route path="/examens/:slug" element={<ExamDetail />} />
        <Route path="/rendez-vous" element={<Evenements />} />
        <Route path="/rendez-vous/:id" element={<EvenementDetail />} />
        {/* Verifying a code is done by a recruiter who has no account and wants none. */}
        <Route path="/attestations/:code" element={<Attestation />} />
        <Route path="/membres/:id" element={<MemberProfile />} />
        <Route path="/tutoriels" element={<Tutorials />} />
        <Route path="/tutoriels/:slug" element={<TutorialDetail />} />
        <Route path="/talk" element={<Navigate to="/tutoriels" replace />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/conditions-utilisation" element={<Terms />} />
        <Route path="/politique-confidentialite" element={<Privacy />} />
        <Route path="/profil" element={<MemberRoute><Profile /></MemberRoute>} />
        <Route path="/profil/securite" element={<MemberRoute><Security /></MemberRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin/articles" element={<AdminRoute bare />}>
        <Route path="nouveau" element={<ArticleStudio />} />
        <Route path=":id" element={<ArticleStudio />} />
      </Route>
      <Route path="/admin/examens/:id/apercu" element={<AdminRoute bare />}>
        <Route index element={<AdminExamPreview />} />
      </Route>
      <Route path="/admin" element={<AdminRoute />}>
        <Route index element={<AdminDashboard />} />
        <Route path="croissance" element={<AdminAcquisition />} />
        <Route path="croissance/audience" element={<AdminAudience />} />
        <Route path="croissance/activation" element={<AdminActivation />} />
        <Route path="croissance/retention" element={<AdminRetention />} />
        <Route path="contenus" element={<AdminBlog />} />
        <Route path="contenus/tutoriels" element={<AdminTutorials />} />
        <Route path="contenus/performance" element={<AdminPerformance />} />
        <Route path="contenus/opportunites" element={<AdminOpportunities />} />
        <Route path="contenus/commentaires" element={<AdminComments />} />
        <Route path="cours" element={<AdminCourses />} />
        <Route path="cours/:id" element={<AdminCourseEditor />} />
        <Route path="cours/:id/statistiques" element={<AdminCourseStatistics />} />
        <Route path="cours/:id/lecons/:lessonId" element={<AdminLessonEditor />} />
        <Route path="examens" element={<AdminExams />} />
        <Route path="examens/:id" element={<AdminExamEditor />} />
        <Route path="rendez-vous" element={<AdminEvents />} />
        <Route path="rendez-vous/participation" element={<AdminParticipation />} />
        <Route path="rendez-vous/:id" element={<AdminEventParticipants />} />
        <Route path="membres" element={<AdminUsers />} />
        <Route path="membres/segments" element={<AdminSegments />} />
        <Route path="membres/portrait" element={<AdminMemberPortrait />} />
        <Route path="membres/badges" element={<AdminBadges />} />
        <Route path="diffusion" element={<AdminNewsletter />} />
        <Route path="diffusion/liens" element={<AdminShareLinks />} />
        <Route path="reglages" element={<AdminCategories />} />
        <Route path="reglages/tags" element={<AdminTags />} />
        <Route path="reglages/admins" element={<AdminAdmins />} />
        <Route path="reglages/donnees" element={<AdminQuality />} />
        {Object.entries(MOVED_ADMIN_PAGES).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
        <Route path="evenements/:id" element={<LegacyAdminEvent />} />
      </Route>

    </Routes>
    </Suspense>
  );
}

/** Where the back office pages lived before they were arranged in sections: bookmarks still work. */
const MOVED_ADMIN_PAGES: Record<string, string> = {
  audience: '/admin/croissance/audience',
  blog: '/admin/contenus',
  ressources: '/admin/contenus',
  tutoriels: '/admin/contenus/tutoriels',
  commentaires: '/admin/contenus/commentaires',
  evenements: '/admin/rendez-vous',
  utilisateurs: '/admin/membres',
  badges: '/admin/membres/badges',
  newsletter: '/admin/diffusion',
  categories: '/admin/reglages',
  tags: '/admin/reglages/tags',
  admins: '/admin/reglages/admins',
};

function LegacyAdminEvent() {
  const { id = '' } = useParams();
  return <Navigate to={`/admin/rendez-vous/${id}`} replace />;
}

/** /ressources/videos, /ressources/ebooks and /ressources/articles were listings; anything else was an article. */
function LegacyArticle() {
  const { slug = '' } = useParams();
  const listing = ['ebooks', 'videos', 'articles'].includes(slug);
  return <Navigate to={listing ? '/blog' : `/blog/${slug}`} replace />;
}

function LegacyRendezVous() {
  const { id = '' } = useParams();
  return <Navigate to={`/rendez-vous/${id}`} replace />;
}

export default function App() {
  return (
    /*
      reducedMotion="user" makes every framer-motion animation honour the OS setting. The
      CSS media query alone cannot: framer animates through inline styles it sets itself.
    */
    <MotionConfig reducedMotion="user">
      <ThemeSync />
      <div className="min-h-screen bg-background text-foreground">
        <AppRoutes />
      </div>
    </MotionConfig>
  );
}
