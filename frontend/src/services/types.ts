export type ResourceStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type EventType = 'BOOTCAMP' | 'WORKSHOP' | 'WEBINAR' | 'CONFERENCE' | 'HACKATHON';
export type EventFormat = 'ONLINE' | 'OFFLINE' | 'HYBRID';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** A theme: what the blog filters on and what members pick as interests. */
export interface Category { id: number; name: string; slug?: string; description?: string; }
/** A blog theme that holds published articles, with how many. */
export interface BlogTheme { id: number; name: string; slug: string; description?: string; articleCount: number; }
/** A word on an article, unique by name. */
export interface Tag { id: number; name: string; }


/** An article as the back office sees it: drafts and scheduled ones included. */
export interface AdminArticle extends ArticleSummary {
  status: ResourceStatus;
  /** Set on a draft that goes public automatically at that time. */
  scheduledAt?: string;
}

/** A blog article as the public API returns it. */
export interface ArticleSummary {
  id: number;
  slug?: string;
  title: string;
  description: string;
  coverImage: string;
  categoryId: number;
  categoryName: string;
  body?: unknown;
  readingMinutes?: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  likeCount: number;
  /** Different people who opened it. */
  viewCount?: number;
  publishedAt?: string;
}

export interface ResourceLikeStatus {
  count: number;
  liked: boolean;
}

export interface EventSummary {
  id: number;
  slug?: string;
  title: string;
  description: string;
  type: EventType;
  format: EventFormat;
  startDate: string;
  endDate?: string;
  location?: string;
  coverImage?: string;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  /** Set on a draft that goes public automatically at that time. */
  scheduledAt?: string;
  /** Different people who opened the event page, members and anonymous visitors alike. */
  viewCount: number;
  /** Members signed up and not cancelled. */
  registrationCount: number;
  /** The event collects projects on the platform (a hackathon does). */
  acceptsSubmissions: boolean;
  /** How many people one project may name, the submitter included: 1 to 4. */
  maxTeamSize: number;
  /** When submissions close: the deadline, or the end of the event. */
  submissionsCloseAt?: string;
}

export type RegistrationStatus = 'REGISTERED' | 'CANCELLED' | 'ATTENDED' | 'ABSENT';

/** The signed-in member's place on an event. */
export interface EventRegistration {
  registered: boolean;
  status?: RegistrationStatus;
  registeredAt?: string;
}

export interface MyEvent {
  id: number;
  slug?: string;
  title: string;
  type: EventType;
  startDate: string;
  endDate?: string;
  status: RegistrationStatus;
}

export type CertificateKind = 'PARTICIPATION' | 'WINNER' | 'PODIUM' | 'AMBASSADOR' | 'EXAM';

/** The exam side of a certificate; the fields after `expired` come only with the public page of a live one. */
export interface CertificateExam {
  distinction: boolean;
  expiresAt?: string;
  expired: boolean;
  examSlug?: string;
  skills?: string[];
  durationMinutes?: number;
  individualSubject?: boolean;
  steps?: { title: string; acquired: boolean }[];
  aiUsed?: boolean;
  aiNote?: string;
  remarks?: string[];
}

/** An attestation as anyone checking it sees it. */
export interface Certificate {
  code: string;
  kind: CertificateKind;
  holderName: string;
  /** Read after the name: « a participé au hackathon « … » ». */
  title: string;
  detail?: string;
  eventId?: number;
  eventDate?: string;
  issuedAt?: string;
  revoked: boolean;
  exam?: CertificateExam;
}

export interface AdminCertificate extends Omit<Certificate, 'revoked' | 'eventId'> {
  id: number;
  status: 'DRAFT' | 'ISSUED' | 'REVOKED';
  email?: string;
}

/** A badge on a profile. icon is a key from lib/badgeIcons. */
export interface MemberBadge {
  code: string;
  name: string;
  description: string;
  icon: string;
  awardedAt: string;
  reason?: string;
}

export interface Conversions {
  days: number;
  signupsBySource: { name: string; count: number }[];
  signupsByLandingPage: { name: string; count: number }[];
  events: { id: number; slug?: string; title: string; startDate: string; acceptsSubmissions: boolean;
    views: number; registrations: number; attended: number; projects: number }[];
}

/** What a grant did: new holders, members who already had it, and addresses nobody uses. */
export interface BulkAwardResult {
  awarded: number;
  alreadyHeld: number;
  unknownEmails: string[];
}

export interface MemberActivity {
  events: {
    id: number; slug?: string; title: string; type: EventType; startDate: string; status: RegistrationStatus;
    project?: { id: number; title: string; status: ProjectStatus; rank?: number } | null;
  }[];
  badges: { badgeId: number; code: string; name: string; icon: string; system: boolean; awardedAt: string; reason?: string }[];
  certificates: { code: string; kind: CertificateKind; title: string; issuedAt: string }[];
  comments: number;
}

export interface AdminBadge {
  id: number;
  code: string;
  name: string;
  description: string;
  icon: string;
  /** Awarded by rules; neither edited nor deleted. */
  system: boolean;
  holders: number;
}

export interface BadgeHolder {
  userId: number;
  name: string;
  email: string;
  awardedAt: string;
  reason?: string;
}

export type ProjectStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REJECTED';

export interface TeamMember {
  id: number;
  name: string;
  email: string;
  owner: boolean;
}

/** A project as its team sees it; editable is true for the owner until review or the deadline. */
export interface Project {
  id: number;
  title: string;
  repositoryUrl: string;
  demoUrl?: string;
  description: string;
  status: ProjectStatus;
  rank?: number;
  team: TeamMember[];
  editable: boolean;
  submittedAt: string;
  updatedAt: string;
  closesAt?: string;
}

export interface ProjectDraft {
  title: string;
  repositoryUrl: string;
  demoUrl?: string;
  description: string;
  teammateEmails: string[];
}

export interface AdminRegistration {
  id: number;
  userId: number;
  name: string;
  email: string;
  status: RegistrationStatus;
  registeredAt: string;
}

export interface AdminProject extends Omit<Project, 'editable' | 'closesAt'> {
  score?: number;
  reviewNote?: string;
}

export type EventDetail = EventSummary;

export interface AdminUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  status: 'ACTIVE' | 'INACTIVE' | 'BANNED';
  verified: boolean;
  provider: AuthProvider;
  createdAt: string;
  phone?: string;
  country?: string;
  situation?: MemberSituation;
  goal?: MemberGoal;
  location?: string;
  marketingConsent: boolean;
  completion: number;
  onboarded: boolean;
  lastSeenAt?: string;
  /** The page the member first arrived on. */
  signupPath?: string;
}

export interface AdminSummary {
  id: number;
  username: string;
  role: string;
}

/** PENDING: signed up from the public form, address not confirmed yet. */
export type NewsletterState = 'PENDING' | 'SUBSCRIBED' | 'UNSUBSCRIBED';

/** `accountId` is null for a visitor who only left an address. */
export interface AdminSubscriber {
  id: number;
  accountId: number | null;
  email: string;
  firstName: string;
  lastName: string;
  status: NewsletterState;
  subscribedAt: string | null;
  unsubscribedAt: string | null;
}

export interface NewsletterStats {
  subscribed: number;
  unsubscribed: number;
  pending: number;
}

export interface UserGrowthPoint {
  date: string;
  count: number;
}

/** One day of the newsletter list: who joined and who left. */
export interface SubscriberFlowPoint {
  date: string;
  joined: number;
  left: number;
}

export interface TopResource {
  id: number;
  title: string;
  likes: number;
}

export interface AudienceStats {
  available: boolean;
  days: number;
  visitors: number | null;
  previousVisitors: number | null;
  visits: number | null;
  previousVisits: number | null;
  pageviews: number | null;
  previousPageviews: number | null;
  bounceRate: number | null;
  avgVisitSeconds: number | null;
  series: { date: string; pageviews: number; visits: number }[];
  sources: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  topPages: { name: string; count: number }[];
  /** Custom events the site sends: sign-up clicks, newsletter, WhatsApp, articles read to the end. */
  events: { name: string; count: number }[];
}

export interface ViewedResource {
  id: number;
  slug: string;
  title: string;
  coverImage: string | null;
  category: string | null;
  views: number;
}

export interface ViewedEvent {
  id: number;
  slug: string;
  title: string;
  startDate: string;
  status: string;
  views: number;
}

/** Who the members are; every list counts members, fullest first, keyed by enum name or theme name. */
export interface MemberPortrait {
  members: number;
  situations: { name: string; count: number }[];
  goals: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  interests: { name: string; count: number }[];
  providers: { name: string; count: number }[];
}

export interface ContentViews {
  available: boolean;
  days: number;
  resources: ViewedResource[];
  events: ViewedEvent[];
}

export interface WatchSignal {
  key: string;
  severity: 'info' | 'warning';
  title: string;
  detail: string;
  actionLabel: string;
  actionTo: string;
}

// Inline marks inside a text field: **bold**, *italic*, `code`, [label](url).
export type CalloutTone = 'tip' | 'note' | 'warning' | 'example' | 'context' | 'reminder' | 'deliverable';

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: { text: string }[]; ordered?: boolean }
  | { type: 'code'; text: string; language?: string }
  | { type: 'callout'; tone: CalloutTone; text: string }
  | { type: 'table'; rows: { cells: { text: string }[] }[] }
  | { type: 'image'; url: string; alt?: string; caption?: string }
  | { type: 'link'; url: string; text: string }
  | { type: 'divider' };

export interface NewsletterCampaign {
  id: number;
  subject: string;
  message: string;
  recipientCount: number;
  sentAt: string;
}

export interface NewsletterStatus {
  status: NewsletterState;
  subscribedAt: string | null;
  unsubscribedAt: string | null;
}

export type AuthProvider = 'LOCAL' | 'GOOGLE' | 'GITHUB';

export interface UserIdentity {
  provider: AuthProvider;
  linkedAt: string;
}

export interface UserProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  status: 'ACTIVE' | 'INACTIVE' | 'BANNED';
  verified: boolean;
  provider: AuthProvider;
  createdAt: string;
  identities: UserIdentity[];
  username?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  socialLinks?: Record<string, string>;
  /** E.164, e.g. +237677123456. */
  phone?: string;
  /** ISO 3166 alpha-2, derived from the phone number. */
  country?: string;
  situation?: MemberSituation;
  goal?: MemberGoal;
  interestIds: number[];
  marketingConsent: boolean;
  /** The welcome questions are still to be shown (neither answered nor put off). */
  onboardingRequired: boolean;
  /** 0 to 100. */
  completion: number;
  missing: ProfileField[];
  /** Public profile choices: shown to anyone only when true. */
  publicBio: boolean;
  publicLocation: boolean;
  publicLinks: boolean;
}

export type MemberSituation = 'STUDENT' | 'EMPLOYED' | 'CAREER_CHANGE' | 'JOB_SEEKING' | 'FREELANCE';
export type MemberGoal = 'FIND_JOB' | 'LEVEL_UP' | 'FREELANCE' | 'BUILD_PROJECT';
export type ProfileField = 'PHONE' | 'SITUATION' | 'INTERESTS' | 'GOAL' | 'CITY' | 'AVATAR' | 'BIO';

export interface SignupContext { path?: string; language?: string; timezone?: string; source?: string; }

export interface OnboardingAnswers {
  phone?: string;
  situation?: MemberSituation;
  goal?: MemberGoal;
  interestIds?: number[];
  location?: string;
  marketingConsent?: boolean;
  context?: SignupContext;
}

/** A partial change: an omitted field stays as it is, an empty string clears an optional one. */
export interface UserProfileUpdate {
  firstName?: string;
  lastName?: string;
  username?: string;
  bio?: string;
  location?: string;
  socialLinks?: Record<string, string>;
  phone?: string;
  situation?: MemberSituation;
  goal?: MemberGoal;
  interestIds?: number[];
  marketingConsent?: boolean;
  publicBio?: boolean;
  publicLocation?: boolean;
  publicLinks?: boolean;
}

/** A member as anyone sees them: never an email or a phone. */
export interface PublicProfile {
  id: number;
  name: string;
  avatarUrl?: string;
  memberSince: string;
  bio?: string;
  location?: string;
  links?: Record<string, string>;
  badges: MemberBadge[];
  certificates: { code: string; title: string; issuedAt: string }[];
}

export interface CommentAuthor { id: number; name: string; avatarUrl?: string; }

/** A removed comment kept for its replies has no author and no body. */
export interface ArticleComment {
  id: number;
  parentId?: number;
  author?: CommentAuthor;
  body?: string;
  createdAt: string;
  editedAt?: string;
  removed: boolean;
  mine: boolean;
}

export interface CommentThread { comment: ArticleComment; replies: ArticleComment[]; }

export type CommentStatus = 'VISIBLE' | 'HIDDEN' | 'DELETED';

export interface AdminComment {
  id: number;
  parentId?: number;
  body: string;
  status: CommentStatus;
  reportCount: number;
  reasons: string[];
  createdAt: string;
  editedAt?: string;
  author?: { id: number; name: string; email: string };
  /** What the comment is under; absent once that content was deleted. */
  target?: { type: 'ARTICLE' | 'EVENT'; id: number; title: string; path: string };
}

/** ABOVE and BELOW are real changes; NORMAL is the usual noise. */
export type Verdict = 'ABOVE' | 'BELOW' | 'NORMAL' | 'TOO_EARLY';

/** The next weeks of a count, by the method that was least wrong about the past ones. */
export interface Forecast {
  method: 'LAST_WEEK' | 'AVERAGE' | 'TREND';
  /** Average miss per week over the {@code tested} past weeks. */
  error: number;
  tested: number;
  /** {@code low} and {@code high} hold the week eight times in ten. */
  weeks: Array<{ expected: number; low: number; high: number }>;
}

export interface WeeklyMetric {
  /** Oldest first, the last one being the seven days ending today; null where nothing was measured. */
  weeks: Array<number | null>;
  current: number | null;
  low: number | null;
  high: number | null;
  verdict: Verdict;
  forecast: Forecast | null;
}

export interface ThemeGap {
  theme: string;
  interested: number;
  articles: number;
}

export interface ArticlePerformance {
  slug: string;
  title: string;
  /** Visitors who opened the article; `completed` of them reached its end. */
  opened: number;
  completed: number;
  signups: number;
  /** Share expected to finish it, pulled towards the blog's while its readers are few. */
  estimate: number;
}

export interface ContentPerformance {
  audienceAvailable: boolean;
  share: number;
  articles: ArticlePerformance[];
}

export type MemberState = 'NEW' | 'REGULAR' | 'ACTIVE' | 'SLIPPING' | 'DORMANT' | 'NEVER_RETURNED' | 'UNKNOWN';

export interface SegmentMember {
  id: number;
  name: string;
  email: string;
  state: MemberState;
  lastActive: string | null;
  /** Days active among the last thirty. */
  activeDays: number;
  /** Chance they have not left for good; null when it cannot be estimated. */
  there: number | null;
}

export interface Segments {
  measuredSince: string | null;
  predicting: boolean;
  members: SegmentMember[];
}

export interface Returns {
  measuredSince: string | null;
  retention: {
    windows: Array<{ from: number; to: number; members: number; returned: number }>;
    cohorts: Array<{ week: string; members: number; returned: number[] }>;
  };
}

export interface Activation {
  days: number;
  signedUp: number;
  confirmed: number;
  /** Answered or put off the welcome questions. */
  onboarded: number;
  returned: number;
  opened: number;
}

export interface DataQuality {
  visitsSince: string | null;
  daysWithVisits: number;
  audienceAvailable: boolean;
  views: number | null;
  completions: number | null;
  signups: number;
  signupsWithSource: number;
  forecasts: Array<{
    measure: 'NEW_MEMBERS' | 'ACTIVE_MEMBERS';
    weeksKnown: number;
    check: { weeks: number; inside: number; miss: number } | null;
  }>;
}

export interface Opportunities {
  audienceAvailable: boolean;
  themes: Array<{ theme: string; interested: number; articles: number; opened: number; completed: number }>;
}

export interface Dashboard {
  activeMembers: WeeklyMetric;
  newMembers: WeeklyMetric;
  completedReads: WeeklyMetric;
  articleViews: WeeklyMetric;
  newSubscribers: WeeklyMetric;
  audienceAvailable: boolean;
  upcomingEvents: number;
  unconfirmedAccounts: number;
  staleDrafts: number;
  writeNext: ThemeGap[];
}

export type ExamBlockType = 'TEXT' | 'RECALL' | 'FILE' | 'QUIZ' | 'SHORT' | 'WRITTEN' | 'CODE' | 'SPOT' | 'ORDER' | 'LINK' | 'DEPOSIT';

export interface ExamCodeFile {
  name: string;
  content: string;
}

/** `options` are a quiz's choices, the lines to inspect, or the stages in their right order. */
export interface ExamBlock {
  id: string;
  type: ExamBlockType;
  prompt: string;
  points: number;
  options: string[];
  correct: number[];
  answerKey: string;
  language: string;
  files: ExamCodeFile[];
  pasteBlocked: boolean;
  /** Sent in a sitting, where the right answers never are: whether a quiz takes several answers. */
  multiple?: boolean;
}

export interface ExamStep {
  title: string;
  minimumPoints: number;
  blocks: ExamBlock[];
}

export interface ExamPresentation {
  summary: string;
  skills: string[];
  prerequisites: string;
  references: string;
  environment: string;
  setupCheck: string;
  /** Public address of the announcing picture; empty for the drawn one. */
  cover: string;
}

export interface ExamRules {
  durationMinutes: number;
  passPercent: number;
  distinctionPercent: number;
  resultDelayDays: number;
}

export interface ExamSummary {
  id: number;
  slug: string;
  title: string;
  /** Absent while nothing was published. */
  publishedNumber: number | null;
  hasDraft: boolean;
  updatedAt: string;
  /** Offline: out of the public list, nobody signs up or starts. */
  retired: boolean;
  activity: ExamActivity;
}

/** What goes on around an exam, for the team that runs it. */
export interface ExamActivity {
  waiting: number;
  open: number;
  sitting: number;
  toGrade: number;
  passed: number;
  failed: number;
  variants: number;
  freeVariants: number;
}

export interface ExamVariant {
  id: number;
  label: string;
  fileName: string | null;
  fileSize: number | null;
  answers: Record<string, string>;
  missingKeys: string[];
  createdAt: string;
}

export interface ExamVariants {
  expectedKeys: string[];
  needsFile: boolean;
  variants: ExamVariant[];
}

export interface Exam {
  id: number;
  slug: string;
  title: string;
  /** The theme and tags are the exam's own: filing it never starts a version. */
  categoryId: number | null;
  tagIds: number[];
  versionNumber: number;
  status: 'DRAFT' | 'PUBLISHED';
  publishedNumber: number | null;
  retired: boolean;
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamStep[];
  updatedAt: string;
}

/** A line of the list of exams: what helps choose one, nothing of its content. */
export interface ExamCardItem {
  slug: string;
  title: string;
  summary: string;
  cover: string;
  theme: string | null;
  tags: string[];
  skills: string[];
  durationMinutes: number;
  passPercent: number;
  participants: number;
}

export interface ExamFacet { id: number; name: string; slug: string | null; exams: number; }

export interface ExamListing {
  exams: PageResponse<ExamCardItem>;
  themes: ExamFacet[];
  tags: ExamFacet[];
}

/** A step as anyone may read it: its name and its weight, never its questions. */
export interface ExamOutline {
  title: string;
  points: number;
  minimumPoints: number;
  questions: number;
  /** Pasting is blocked on some answer. */
  typed: boolean;
}

export interface ExamPage {
  slug: string;
  title: string;
  theme: string | null;
  tags: string[];
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamOutline[];
  /** Members who already sat this exam. */
  participants: number;
}

export type ExamRegistrationStatus = 'PENDING' | 'OPEN' | 'REFUSED' | 'WITHDRAWN' | 'SITTING';

/** A member's signup for an exam, as that member reads it. */
export interface ExamRegistration {
  examSlug: string;
  examTitle: string;
  status: ExamRegistrationStatus;
  createdAt: string;
  /** After a failed attempt, the day the next one opens. */
  opensAt: string | null;
}

export type ExamAttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'CANCELLED';

/** What a deposit question keeps: the file's name and size, never where it is stored. */
export interface ExamDeposit {
  name: string;
  size: number;
}

/** An exam as its candidate sits it; the clock is the server's. */
export interface ExamSitting {
  examSlug: string;
  examTitle: string;
  status: ExamAttemptStatus;
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  /** The server's time when this was sent, to correct a device clock that is off. */
  serverNow: string;
  graceSeconds: number;
  durationMinutes: number;
  cover: string;
  steps: Array<{ title: string; points: number; blocks: ExamBlock[] }>;
  /** Each answer in the shape of its question: ticked positions, a text, files of code, or a deposit. */
  answers: Record<string, unknown>;
  workFile: string | null;
  /** The first attempt is 1; a failure opens another. */
  number: number;
  /** Set once the team published the result. */
  result: ExamResult | null;
  /** After a failure, the day the next attempt opens. */
  nextAttemptAt: string | null;
}

export interface ExamStepResult {
  title: string;
  points: number;
  maxPoints: number;
  /** Acquired when the step reaches the pass mark and its own minimum. */
  acquired: boolean;
}

export interface ExamResult {
  points: number;
  maxPoints: number;
  percent: number;
  passed: boolean;
  distinction: boolean;
  steps: ExamStepResult[];
  publishedAt: string;
  reviewRequestedAt: string | null;
}

export interface AdminExamAttempt {
  id: number;
  number: number;
  name: string;
  email: string;
  status: ExamAttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  submittedOnTime: boolean | null;
  graded: number;
  toGrade: number;
  result: ExamResult | null;
}

export type ExamGradeSource = 'AUTO' | 'SUGGESTED' | 'MANUAL';

export interface AdminReviewQuestion extends ExamBlock {
  /** The candidate's answer in the shape of the question; a deposit is its name and size. */
  answer: unknown;
  grade: { points: number; source: ExamGradeSource; comment: string } | null;
  /** What the candidate's variant expects, for a short answer. */
  expected: string | null;
  /** Set aside for this version because it was wrong: it takes no points. */
  withdrawn: boolean;
}

export interface AdminAttemptReview {
  id: number;
  number: number;
  name: string;
  email: string;
  status: ExamAttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  submittedOnTime: boolean | null;
  aiUsed: boolean | null;
  aiNote: string | null;
  signals: Partial<Record<'TAB_LEFT' | 'PASTE_REFUSED', number>>;
  passPercent: number;
  steps: Array<{ title: string; minimumPoints: number; blocks: AdminReviewQuestion[] }>;
  /** The questions still without a confirmed grade. */
  pending: string[];
  result: ExamResult | null;
}

/** A signup as the team reads it. */
export interface AdminExamRegistration {
  id: number;
  name: string;
  email: string;
  status: ExamRegistrationStatus;
  /** The variant kept for the candidate once the access is open. */
  variant: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface CourseLesson {
  id: number;
  slug: string;
  position: number;
  title: string;
}

/** A lesson's page as the editor opens it: the body holds each question in full (`:::question`). */
export interface LessonPage {
  lesson: CourseLesson;
  objective: string;
  body: string;
}

export interface CourseImport {
  created: number;
  updated: number;
  questions: number;
}

export interface Course {
  id: number;
  slug: string;
  title: string;
  summary: string;
  prerequisites: string;
  coverImage: string | null;
  categoryId: number | null;
  tagIds: number[];
  nextCourseId: number | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  updatedAt: string;
  lessons: CourseLesson[];
}

/** A line of the back office list of courses. */
export interface CourseRow {
  id: number;
  slug: string;
  title: string;
  theme: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  lessons: number;
  updatedAt: string;
}

/** What members gave a course. average is null until one of them rated it. */
export interface CourseRating { average: number | null; count: number; }

/** The signed-in member's own rating. open says whether they may rate: only once the course is started. */
export interface MyCourseRating { open: boolean; stars: number | null; comment: string; }

export interface CourseFigures { courseId: number; readers: number; rating: CourseRating; }

/** newcomers holds the last thirty days, without the empty ones; stars counts the ratings from one to five. */
export interface CourseReception {
  readers: number;
  members: number;
  started: number;
  finished: number;
  newcomers: Array<{ date: string; people: number }>;
  rating: CourseRating;
  stars: number[];
}

export interface CourseFeedback {
  courseId: number;
  courseTitle: string;
  memberId: number;
  memberName: string | null;
  memberEmail: string | null;
  stars: number;
  comment: string;
  ratedAt: string;
}

/** A course as the catalogue lists it. done is the member's finished lessons, null for a visitor. */
export interface CourseCardItem {
  slug: string;
  title: string;
  summary: string;
  coverImage: string | null;
  theme: string | null;
  tags: string[];
  lessons: number;
  done: number | null;
  rating: CourseRating;
}

export interface CourseFacet { id: number; name: string; slug: string | null; courses: number; }

export interface CourseListing {
  courses: PageResponse<CourseCardItem>;
  themes: CourseFacet[];
  tags: CourseFacet[];
}

export interface CourseOverview {
  slug: string;
  title: string;
  summary: string;
  prerequisites: string;
  coverImage: string | null;
  categoryId: number | null;
  theme: string | null;
  tags: string[];
  publishedAt: string | null;
  lessons: Array<{ slug: string; title: string; done: boolean; minutes: number; questions: number }>;
  next: { slug: string; title: string } | null;
  resume: string | null;
  rating: CourseRating;
}

/** A question as a reader gets it: the texts of its options, never which one is right. */
export interface ReaderQuestion {
  id: number;
  key: string;
  form: 'SINGLE' | 'MULTIPLE';
  stem: string;
  options: string[];
  solved: boolean;
}

export interface LessonReading {
  id: number;
  courseSlug: string;
  courseTitle: string;
  categoryId: number | null;
  slug: string;
  title: string;
  objective: string;
  body: string;
  questions: ReaderQuestion[];
  done: boolean;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export interface QuestionAnswer {
  correct: boolean;
  revealed: boolean;
  rightChoices: number[] | null;
  explanation: string | null;
}

export interface ReviewQuestion {
  id: number;
  form: 'SINGLE' | 'MULTIPLE';
  stem: string;
  options: string[];
  courseSlug: string;
  courseTitle: string;
  lessonSlug: string;
  lessonTitle: string;
  box: number;
}

export interface ReviewSession {
  due: number;
  questions: ReviewQuestion[];
}

export interface CourseStatistics {
  lessons: Array<{ id: number; slug: string; title: string; started: number; finished: number; dropped: number }>;
  questions: Array<{
    id: number; key: string; lessonId: number; lessonTitle: string; stem: string; members: number;
    /** Null while too few members tried for a rate to mean anything. */
    successPercent: number | null; ambiguous: boolean; wrongOption: string | null; reports: number;
  }>;
}

export type SurprisePhase = 'BEFORE' | 'OPEN' | 'AFTER';

/** Where the seasonal event stands. `now` is the server's clock, the only one that counts. */
export interface SurpriseStatus {
  phase: SurprisePhase;
  now: string;
  opensAt: string;
  closesAt: string;
}

export type SurpriseKind = 'BOOK' | 'GUIDE' | 'DOCUMENT' | 'COURSE_MATERIAL' | 'OTHER';

export interface SurpriseItem {
  id: number;
  title: string;
  description: string;
  author: string;
  kind: SurpriseKind;
  /** The theme it is filed under; an item being prepared may have none yet. */
  domain?: string | null;
  pages?: number | null;
  language?: 'fr' | 'en' | null;
  format: string;
  size: number;
  cover: boolean;
}

export interface SurpriseItemDetails {
  title: string;
  description: string;
  author: string;
  kind: SurpriseKind;
  categoryId: number | null;
  pages: number | null;
  language: 'fr' | 'en' | null;
}

export interface PreparedSurpriseItem extends SurpriseItem {
  categoryId?: number | null;
  published: boolean;
  downloads: number;
  updatedAt: string;
}

export interface PublicFigures {
  members: number;
  articles: number;
  courses: number;
  exams: number;
}
