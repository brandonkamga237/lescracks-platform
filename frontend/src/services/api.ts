import { http } from '@/services/http';
import type {
  ArticleComment, ArticleSummary, AuthProvider, BlogTheme, CommentThread, Category, Certificate, MemberBadge, PublicProfile, EventRegistration, MyEvent, Project, ProjectDraft, EventFormat, EventSummary, EventType, PageResponse,
  NewsletterStatus, ResourceLikeStatus, Tag, UserIdentity, UserProfile,
  UserProfileUpdate, OnboardingAnswers, SignupContext, CourseListing, CourseOverview, ExamListing, ExamPage, ExamRegistration, ExamSitting, LessonReading, MyCourseRating, PublicFigures, QuestionAnswer, ReviewSession,
  SurpriseItem,
  SurpriseStatus,
} from '@/services/types';

export interface SessionOwner {
  name: string;
  role: 'ADMIN' | 'MEMBER';
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  marketingConsent?: boolean;
  newsletter?: boolean;
  context?: SignupContext;
}

export const api = {
  login: (email: string, password: string) => http.post<SessionOwner>('/auth/login', { email, password }),
  /** Who the session belongs to; a 401 when nobody is signed in. */
  session: () => http.get<SessionOwner>('/auth/session'),
  register: (body: RegisterRequest) => http.post('/auth/register', body),
  forgotPassword: (email: string) => http.post<void>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => http.post<void>('/auth/reset-password', { token, password }),
  logout: () => http.post<void>('/auth/logout'),
  articles: (page = 0, size = 12, signal?: AbortSignal, categoryId?: number) =>
    http.get<PageResponse<ArticleSummary>>('/resources', { page, size, categoryId }, signal),
  /** The blog's catalogue, narrowed by words, a theme and a tag. */
  searchArticles: (filters: { search?: string; categoryId?: number; tagId?: number; page?: number; size?: number }, signal?: AbortSignal) =>
    http.get<PageResponse<ArticleSummary>>('/resources', { page: 0, size: 12, ...filters }, signal),
  article: (slugOrId: string, signal?: AbortSignal) =>
    http.get<ArticleSummary>(`/resources/${slugOrId}`, undefined, signal),
  events: (filters: { type?: EventType; format?: EventFormat; page?: number; size?: number } = {}, signal?: AbortSignal) =>
    http.get<PageResponse<EventSummary>>('/events', filters, signal),
  upcomingEvents: (page = 0, size = 12, signal?: AbortSignal) =>
    http.get<PageResponse<EventSummary>>('/events/upcoming', { page, size }, signal),
  pastEvents: (page = 0, size = 12, signal?: AbortSignal) =>
    http.get<PageResponse<EventSummary>>('/events/past', { page, size }, signal),
  event: (slugOrId: string | number, signal?: AbortSignal) =>
    http.get<EventSummary>(`/events/${slugOrId}`, undefined, signal),
  eventRegistration: (id: number, signal?: AbortSignal) => http.get<EventRegistration>(`/events/${id}/registration`, undefined, signal),
  registerForEvent: (id: number) => http.post<EventRegistration>(`/events/${id}/registration`),
  cancelEventRegistration: (id: number) => http.delete<void>(`/events/${id}/registration`),
  verifyCertificate: (code: string, signal?: AbortSignal) => http.get<Certificate>(`/certificates/verify/${encodeURIComponent(code)}`, undefined, signal),
  publicProfile: (id: number, signal?: AbortSignal) => http.get<PublicProfile>(`/members/${id}`, undefined, signal),
  myBadges: (signal?: AbortSignal) => http.get<MemberBadge[]>('/badges/mine', undefined, signal),
  myCertificates: (signal?: AbortSignal) => http.get<Certificate[]>('/certificates/mine', undefined, signal),
  /** The published articles the member opened, the latest first. */
  myReading: (limit = 6, signal?: AbortSignal) => http.get<ArticleSummary[]>('/me/reading', { limit }, signal),
  myEvents: (signal?: AbortSignal) => http.get<MyEvent[]>('/events/registrations/mine', undefined, signal),
  /** Undefined when the member is on no project for this event (204). */
  myProject: (id: number, signal?: AbortSignal) => http.get<Project | undefined>(`/events/${id}/submission`, undefined, signal),
  submitProject: (id: number, draft: ProjectDraft) => http.put<Project>(`/events/${id}/submission`, draft),
  recordEventView: (id: number, visitorId: string) =>
    http.post<{ viewCount: number }>(`/events/${id}/views`, { visitorId }),
  /** The size of the school: members rounded down to the ten, and what is published. */
  figures: (signal?: AbortSignal) => http.get<PublicFigures>('/figures', undefined, signal),
  courses: (filters: { categoryId?: number; tagId?: number; stars?: number; page?: number; size?: number }, signal?: AbortSignal) =>
    http.get<CourseListing>('/courses', filters, signal),
  exams: (filters: { categoryId?: number; tagId?: number; page?: number; size?: number }, signal?: AbortSignal) =>
    http.get<ExamListing>('/exams', filters, signal),
  examPage: (slug: string, signal?: AbortSignal) => http.get<ExamPage>(`/exams/${encodeURIComponent(slug)}`, undefined, signal),
  /** Undefined while the member never signed up (the server answers 204). */
  examRegistration: (slug: string, signal?: AbortSignal) => http.get<ExamRegistration | undefined>(`/exams/${encodeURIComponent(slug)}/registration`, undefined, signal),
  registerForExam: (slug: string) => http.post<ExamRegistration>(`/exams/${encodeURIComponent(slug)}/registration`, {}),
  withdrawFromExam: (slug: string) => http.delete<ExamRegistration>(`/exams/${encodeURIComponent(slug)}/registration`),
  /** Undefined while the member has not started the exam (the server answers 204). */
  examSitting: (slug: string, signal?: AbortSignal) => http.get<ExamSitting | undefined>(`/exams/${encodeURIComponent(slug)}/sitting`, undefined, signal),
  startExamSitting: (slug: string) => http.post<ExamSitting>(`/exams/${encodeURIComponent(slug)}/sitting`, {}),
  /** A null answer clears the question. */
  saveExamAnswer: (slug: string, blockId: string, answer: unknown) =>
    http.put<void>(`/exams/${encodeURIComponent(slug)}/sitting/answers/${encodeURIComponent(blockId)}`, { answer }),
  depositExamFile: (slug: string, blockId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return http.postForm<void>(`/exams/${encodeURIComponent(slug)}/sitting/deposits/${encodeURIComponent(blockId)}`, form);
  },
  signalExam: (slug: string, kind: 'TAB_LEFT' | 'PASTE_REFUSED') => http.post<void>(`/exams/${encodeURIComponent(slug)}/sitting/signals`, { kind }),
  submitExam: (slug: string, declaration: { aiUsed: boolean; aiNote: string }) =>
    http.post<ExamSitting>(`/exams/${encodeURIComponent(slug)}/sitting/submission`, declaration),
  examSittingImage: (slug: string, key: string) => http.blob(`/exams/${encodeURIComponent(slug)}/sitting/images/${encodeURIComponent(key)}`),
  requestExamReview: (slug: string) => http.post<ExamSitting>(`/exams/${encodeURIComponent(slug)}/sitting/review`, {}),
  downloadExamWorkFile: (slug: string, name: string) => http.download(`/exams/${encodeURIComponent(slug)}/sitting/file`, name),
  myExamRegistrations: (signal?: AbortSignal) => http.get<ExamRegistration[]>('/exams/me/registrations', undefined, signal),
  course: (slug: string, signal?: AbortSignal) => http.get<CourseOverview>(`/courses/${encodeURIComponent(slug)}`, undefined, signal),
  myCourseRating: (slug: string, signal?: AbortSignal) => http.get<MyCourseRating>(`/courses/${encodeURIComponent(slug)}/rating`, undefined, signal),
  rateCourse: (slug: string, stars: number, comment: string) => http.put<MyCourseRating>(`/courses/${encodeURIComponent(slug)}/rating`, { stars, comment }),
  recordLessonView: (id: number, visitorId: string) => http.post<{ viewCount: number }>(`/lessons/${id}/views`, { visitorId }),
  reportQuestion: (id: number, reason?: string) => http.post<void>(`/courses/questions/${id}/report`, reason ? { reason } : undefined),
  courseLesson: (slug: string, lessonSlug: string, signal?: AbortSignal) =>
    http.get<LessonReading>(`/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonSlug)}`, undefined, signal),
  finishCourseLesson: (slug: string, lessonSlug: string) =>
    http.post<LessonReading>(`/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonSlug)}/finish`, {}),
  answerQuestion: (id: number, choices: number[], attempt: number) => http.post<QuestionAnswer>(`/courses/questions/${id}/answer`, { choices, attempt }),
  review: (signal?: AbortSignal) => http.get<ReviewSession>('/me/review', undefined, signal),
  answerReview: (id: number, choices: number[], attempt: number) => http.post<QuestionAnswer>(`/me/review/questions/${id}/answer`, { choices, attempt }),
  categories: (signal?: AbortSignal) => http.get<Category[]>('/categories', undefined, signal),
  themes: (signal?: AbortSignal) => http.get<BlogTheme[]>('/resources/themes', undefined, signal),
  /** Only the tags a published article carries, so no filter of the blog leads to an empty list. */
  articleTags: (signal?: AbortSignal) => http.get<Tag[]>('/resources/tags', undefined, signal),
  tags: (signal?: AbortSignal) => http.get<Tag[]>('/tags', undefined, signal),
  me: (signal?: AbortSignal) => http.get<UserProfile>('/me', undefined, signal),
  syncOidc: (provider: 'google' | 'github') =>
    http.post<UserProfile>('/oidc/sync', { provider: provider.toUpperCase() }),
  identities: (signal?: AbortSignal) => http.get<UserIdentity[]>('/me/identities', undefined, signal),
  linkIdentity: (provider: AuthProvider, token: string) =>
    http.post<UserIdentity>('/me/identities', { provider, token }),
  unlinkIdentity: (provider: AuthProvider) => http.delete<void>(`/me/identities/${provider}`),
  updateProfile: (body: UserProfileUpdate) => http.patch<UserProfile>('/me', body),
  onboard: (answers: OnboardingAnswers) => http.put<UserProfile>('/me/onboarding', answers),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return http.postForm<UserProfile>('/me/avatar', form);
  },
  removeAvatar: () => http.delete<UserProfile>('/me/avatar'),
  changePassword: (body: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    http.post<void>('/me/password', body),
  newsletterStatus: (signal?: AbortSignal) => http.get<NewsletterStatus>('/newsletter', undefined, signal),
  newsletterSubscribe: () => http.post<NewsletterStatus>('/newsletter/subscribe'),
  newsletterPublicSubscribe: (body: { email: string }) => http.post<NewsletterStatus>('/newsletter/public/subscribe', body),
  newsletterConfirm: (token: string) => http.post<void>('/newsletter/public/confirm', undefined, { token }),
  newsletterUnsubscribeByToken: (token: string) => http.post<void>('/newsletter/public/unsubscribe', undefined, { token }),
  newsletterUnsubscribe: () => http.delete<NewsletterStatus>('/newsletter/unsubscribe'),
  verifyEmail: (token: string) => http.post<void>('/auth/verify-email', undefined, { token }),
  resendVerification: (email: string) => http.post<void>('/auth/resend-verification', { email }),
  resendMyVerification: () => http.post<void>('/me/verification-email'),
  resourceLikes: (id: number, signal?: AbortSignal) => http.get<ResourceLikeStatus>(`/resources/${id}/likes`, undefined, signal),
  likeResource: (id: number) => http.post<ResourceLikeStatus>(`/resources/${id}/likes`),
  unlikeResource: (id: number) => http.delete<ResourceLikeStatus>(`/resources/${id}/likes`),
  recordArticleView: (id: number, visitorId: string) =>
    http.post<{ viewCount: number }>(`/resources/${id}/views`, { visitorId }),
  comments: (resourceId: number, signal?: AbortSignal) => http.get<CommentThread[]>(`/resources/${resourceId}/comments`, undefined, signal),
  postComment: (resourceId: number, body: string, parentId?: number) => http.post<ArticleComment>(`/resources/${resourceId}/comments`, { body, parentId }),
  lessonComments: (lessonId: number, signal?: AbortSignal) => http.get<CommentThread[]>(`/lessons/${lessonId}/comments`, undefined, signal),
  postLessonComment: (lessonId: number, body: string, parentId?: number) => http.post<ArticleComment>(`/lessons/${lessonId}/comments`, { body, parentId }),
  editComment: (id: number, body: string) => http.put<ArticleComment>(`/comments/${id}`, { body }),
  deleteComment: (id: number) => http.delete<void>(`/comments/${id}`),
  reportComment: (id: number, reason?: string) => http.post<void>(`/comments/${id}/reports`, { reason }),
  surprise: (signal?: AbortSignal) => http.get<SurpriseStatus>('/surprise', undefined, signal),
  surpriseCollection: (signal?: AbortSignal) => http.get<{ items: SurpriseItem[] }>('/surprise/collection', undefined, signal),
  surpriseCover: (id: number) => http.address(`/surprise/items/${id}/cover`),
  /** Members only: what the address of a file must carry for a few minutes. */
  surprisePass: () => http.get<{ pass: string }>('/surprise/pass'),
  surpriseFile: (id: number, pass: string) => http.address(`/surprise/items/${id}/file?pass=${encodeURIComponent(pass)}`),
  surpriseArchive: (pass: string) => `/surprise/archive?pass=${encodeURIComponent(pass)}`,
};

export default api;