import { ENV } from '@/config/env';
import { fitCoverImage, prepareImage } from '@/lib/image';
import { http } from '@/services/http';
import type { Query } from '@/services/http';
import type { AdminAttemptReview, AdminExamAttempt, ExamResult, AdminExamRegistration, Activation, DataQuality, Opportunities, AdminArticle, AdminBadge, AdminComment, AdminCertificate, BadgeHolder, AdminProject, AdminRegistration, ProjectStatus, AdminSubscriber, AdminSummary, AdminUser, ArticleBlock, AudienceStats, AuthProvider, Category, ContentViews, MemberPortrait, EventFormat, EventStatus, EventSummary, EventType, NewsletterCampaign, NewsletterStats, PageResponse, ResourceStatus, Tag, TopResource, SubscriberFlowPoint, UserGrowthPoint, WatchSignal, BulkAwardResult, MemberActivity, Conversions, ContentPerformance, Dashboard, Returns, Segments, Exam, ExamPresentation, ExamRules, ExamStep, ExamSummary, ExamVariant, ExamVariants, Course, CourseLesson, CourseRow, CourseFeedback, CourseFigures, CourseReception, LessonPage, CourseImport, CourseStatistics, PreparedSurpriseItem, SurpriseItem, SurpriseItemDetails } from '@/services/types';

export interface ArticleRequest {
  title: string;
  description: string;
  coverImage: string;
  categoryId: number;
  tagIds?: number[];
  status?: ResourceStatus;
  /** A date keeps it a draft until then; null or absent cancels any schedule. */
  scheduledAt?: string | null;
  body: unknown;
}
export interface EventRequest {
  title: string;
  description: string;
  type: EventType;
  format: EventFormat;
  startDate: string;
  endDate?: string;
  location?: string;
  status?: EventStatus;
  scheduledAt?: string | null;
  acceptsSubmissions?: boolean;
  maxTeamSize?: number;
  submissionDeadline?: string | null;
}

/** What the team writes about a course; its lessons and its publication have their own calls. */
export interface CourseRequest {
  title: string;
  summary: string;
  prerequisites: string;
  coverImage: string;
  categoryId: number | null;
  tagIds: number[];
  nextCourseId: number | null;
}

/** Everything the exam editor holds, saved in one go. */
export interface ExamRequest {
  title: string;
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamStep[];
}

export interface AdminArticleFilters extends Query {
  page?: number;
  size?: number;
  search?: string;
  status?: ResourceStatus;
}

export interface UserFilters {
  verified?: boolean;
}

export interface StatsOverview {
  users: number;
  usersByStatus: Partial<Record<'ACTIVE' | 'INACTIVE' | 'BANNED', number>>;
  usersByProvider: Partial<Record<AuthProvider, number>>;
  verifiedUsers: number;
  usersNewLast30d: number;
  usersActiveLast7d: number;
  usersActiveLast30d: number;
  /** Addresses known only from the public newsletter form; not counted in `users`. */
  newsletterContacts: number;
  /** What became of the last 30 days of sign-ups. */
  signupFunnel: { signedUp: number; verified: number; onboarded: number; returned: number };
  events: number;
  eventsByStatus: Partial<Record<EventStatus, number>>;
  eventsByType: Partial<Record<EventType, number>>;
  eventsUpcoming: number;
  eventsOngoing: number;
  eventsPast: number;
  resources: number;
  resourcesByStatus: Partial<Record<ResourceStatus, number>>;
  resourcesByCategory: Record<string, number>;
  newsletterSubscribers: number;
  newsletterUnsubscribed: number;
  newsletterNewLast30d: number;
}

/** Covers are shrunk before upload so shared links point to a light, preview-friendly image. */
const cover = (file?: File) => (file ? fitCoverImage(file) : Promise.resolve(undefined));

function dataBlob(data: ArticleRequest) {
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

function eventForm(data: EventRequest, coverImageFile?: File) {
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (coverImageFile) form.append('coverImageFile', coverImageFile);
  return form;
}

function articleForm(data: ArticleRequest, coverImageFile?: File) {
  const form = new FormData();
  form.append('data', dataBlob(data));
  if (coverImageFile) form.append('coverImageFile', coverImageFile);
  return form;
}

async function downloadCsv(path: string, filename: string) {
  const response = await fetch(`${ENV.API_BASE_URL}${path}`, { credentials: 'include' });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Le téléchargement a échoué.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const adminApi = {
  dashboard: (signal?: AbortSignal) => http.get<Dashboard>('/admin/stats/dashboard', undefined, signal),
  contentPerformance: (signal?: AbortSignal) => http.get<ContentPerformance>('/admin/stats/content-performance', undefined, signal),
  segments: (signal?: AbortSignal) => http.get<Segments>('/admin/stats/segments', undefined, signal),
  retention: (signal?: AbortSignal) => http.get<Returns>('/admin/stats/retention', undefined, signal),
  activation: (days = 30, signal?: AbortSignal) => http.get<Activation>('/admin/stats/activation', { days }, signal),
  dataQuality: (signal?: AbortSignal) => http.get<DataQuality>('/admin/stats/data-quality', undefined, signal),
  opportunities: (signal?: AbortSignal) => http.get<Opportunities>('/admin/stats/opportunities', undefined, signal),
  overview: (signal?: AbortSignal) => http.get<StatsOverview>('/admin/stats/overview', undefined, signal),
  createArticle: async (data: ArticleRequest, coverImageFile: File) => http.postForm<AdminArticle>('/resources/admin/articles', articleForm(data, await cover(coverImageFile))),
  updateArticle: async (id: number, data: ArticleRequest, coverImageFile?: File) => http.putForm<AdminArticle>(`/resources/admin/articles/${id}`, articleForm(data, await cover(coverImageFile))),
  articles: (filters: AdminArticleFilters = {}, signal?: AbortSignal) =>
    http.get<PageResponse<AdminArticle>>('/resources/admin', { size: 12, sort: 'createdAt,desc', ...filters, kind: 'ARTICLE' }, signal),
  deleteArticle: (id: number) => http.delete<void>(`/resources/admin/${id}`),
  events: (page = 0, size = 12, signal?: AbortSignal) => http.get<PageResponse<EventSummary>>('/events/admin', { page, size, sort: 'startDate,desc' }, signal),
  createEvent: async (body: EventRequest, coverImageFile: File) => http.postForm<EventSummary>('/events/admin', eventForm(body, await cover(coverImageFile))),
  updateEvent: async (id: number, body: EventRequest, coverImageFile?: File) => http.putForm<EventSummary>(`/events/admin/${id}`, eventForm(body, await cover(coverImageFile))),
  deleteEvent: (id: number) => http.delete<void>(`/events/admin/${id}`),

  exams: (signal?: AbortSignal) => http.get<ExamSummary[]>('/exams/admin', undefined, signal),
  exam: (id: number, signal?: AbortSignal) => http.get<Exam>(`/exams/admin/${id}`, undefined, signal),
  createExam: (title: string) => http.post<Exam>('/exams/admin', { title }),
  saveExam: (id: number, body: ExamRequest) => http.put<Exam>(`/exams/admin/${id}`, body),
  classifyExam: (id: number, categoryId: number | null, tagIds: number[]) => http.put<Exam>(`/exams/admin/${id}/classification`, { categoryId, tagIds }),
  examRegistrations: (examId: number, signal?: AbortSignal) => http.get<AdminExamRegistration[]>(`/exams/admin/${examId}/registrations`, undefined, signal),
  examAttempts: (examId: number, signal?: AbortSignal) => http.get<AdminExamAttempt[]>(`/exams/admin/${examId}/attempts`, undefined, signal),
  examAttempt: (examId: number, id: number, signal?: AbortSignal) => http.get<AdminAttemptReview>(`/exams/admin/${examId}/attempts/${id}`, undefined, signal),
  gradeExamQuestion: (examId: number, id: number, blockId: string, grade: { points: number; comment: string }) =>
    http.put<AdminAttemptReview>(`/exams/admin/${examId}/attempts/${id}/grades/${encodeURIComponent(blockId)}`, grade),
  publishExamResult: (examId: number, id: number) => http.post<ExamResult>(`/exams/admin/${examId}/attempts/${id}/result`),
  cancelExamAttempt: (examId: number, id: number) => http.post<AdminAttemptReview>(`/exams/admin/${examId}/attempts/${id}/cancel`),
  withdrawExamQuestion: (examId: number, id: number, blockId: string) =>
    http.post<AdminAttemptReview>(`/exams/admin/${examId}/attempts/${id}/questions/${encodeURIComponent(blockId)}/withdraw`),
  downloadExamDeposit: (examId: number, id: number, blockId: string, name: string) =>
    downloadCsv(`/exams/admin/${examId}/attempts/${id}/deposits/${encodeURIComponent(blockId)}`, name),
  openExamAccess: (examId: number, id: number) => http.post<AdminExamRegistration>(`/exams/admin/${examId}/registrations/${id}/open`),
  refuseExamRegistration: (examId: number, id: number) => http.post<AdminExamRegistration>(`/exams/admin/${examId}/registrations/${id}/refuse`),
  publishExam: (id: number) => http.post<Exam>(`/exams/admin/${id}/publish`),
  retireExam: (id: number) => http.post<Exam>(`/exams/admin/${id}/retire`),
  reopenExam: (id: number) => http.post<Exam>(`/exams/admin/${id}/reopen`),
  deleteExam: (id: number) => http.delete<void>(`/exams/admin/${id}`),
  uploadExamImage: async (image: File) => {
    const form = new FormData();
    form.append('image', await prepareImage(image));
    return http.postForm<{ key: string }>('/exams/admin/images', form);
  },
  examVariants: (id: number, signal?: AbortSignal) => http.get<ExamVariants>(`/exams/admin/${id}/variants`, undefined, signal),
  addExamVariant: (id: number, variant: { label: string; answers: Record<string, string>; file: File | null }) => {
    const form = new FormData();
    form.append('label', variant.label);
    form.append('answers', JSON.stringify(variant.answers));
    if (variant.file) form.append('file', variant.file);
    return http.postForm<ExamVariant>(`/exams/admin/${id}/variants`, form);
  },
  removeExamVariant: (id: number, variantId: number) => http.delete<void>(`/exams/admin/${id}/variants/${variantId}`),
  downloadExamVariantFile: (id: number, variantId: number, name: string) => downloadCsv(`/exams/admin/${id}/variants/${variantId}/file`, name),
  courses: (signal?: AbortSignal) => http.get<PageResponse<CourseRow>>('/courses/admin', { size: 100 }, signal),
  course: (id: number, signal?: AbortSignal) => http.get<Course>(`/courses/admin/${id}`, undefined, signal),
  createCourse: (title: string) => http.post<Course>('/courses/admin', { title }),
  saveCourse: (id: number, body: CourseRequest) => http.put<Course>(`/courses/admin/${id}`, body),
  publishCourse: (id: number) => http.post<Course>(`/courses/admin/${id}/publish`),
  unpublishCourse: (id: number) => http.post<Course>(`/courses/admin/${id}/unpublish`),
  deleteCourse: (id: number) => http.delete<void>(`/courses/admin/${id}`),
  addCourseLesson: (id: number, lesson: { title: string }) => http.post<CourseLesson>(`/courses/admin/${id}/lessons`, lesson),
  updateCourseLesson: (id: number, lessonId: number, lesson: { title: string }) => http.put<CourseLesson>(`/courses/admin/${id}/lessons/${lessonId}`, lesson),
  reorderCourseLessons: (id: number, ids: number[]) => http.put<CourseLesson[]>(`/courses/admin/${id}/lessons/order`, { ids }),
  courseLessonPage: (id: number, lessonId: number, signal?: AbortSignal) => http.get<LessonPage>(`/courses/admin/${id}/lessons/${lessonId}/page`, undefined, signal),
  saveCourseLessonPage: (id: number, lessonId: number, page: { objective: string; body: string }) => http.put<LessonPage>(`/courses/admin/${id}/lessons/${lessonId}/page`, page),
  addCourseLessonQuestions: (id: number, lessonId: number, text: string) => http.post<LessonPage>(`/courses/admin/${id}/lessons/${lessonId}/page/questions`, { text }),
  exportCourse: async (id: number, filename: string) => downloadText((await http.get<{ markdown: string }>(`/courses/admin/${id}/markdown`)).markdown, filename),
  importCourse: (id: number, markdown: string) => http.post<CourseImport>(`/courses/admin/${id}/markdown`, { markdown }),
  courseStatistics: (id: number, signal?: AbortSignal) => http.get<CourseStatistics>(`/courses/admin/${id}/statistics`, undefined, signal),
  courseReception: (id: number, signal?: AbortSignal) => http.get<CourseReception>(`/courses/admin/${id}/reception`, undefined, signal),
  courseFigures: (signal?: AbortSignal) => http.get<CourseFigures[]>('/courses/admin/figures', undefined, signal),
  courseFeedback: (filters: { courseId?: number; stars?: number; commented?: boolean; page?: number }, signal?: AbortSignal) =>
    http.get<PageResponse<CourseFeedback>>('/courses/admin/feedback', { ...filters }, signal),
  removeCourseLesson: (id: number, lessonId: number) => http.delete<void>(`/courses/admin/${id}/lessons/${lessonId}`),
  createCategory: (name: string) => http.post<Category>('/admin/categories', { name }),
  renameCategory: (id: number, name: string) => http.put<Category>(`/admin/categories/${id}`, { name }),
  deleteCategory: (id: number) => http.delete<void>(`/admin/categories/${id}`),
  createTag: (name: string) => http.post<Tag>('/admin/tags', { name }),
  renameTag: (id: number, name: string) => http.put<Tag>(`/admin/tags/${id}`, { name }),
  deleteTag: (id: number) => http.delete<void>(`/admin/tags/${id}`),
  users: (page = 0, search = '', filters: UserFilters = {}, signal?: AbortSignal) =>
    http.get<PageResponse<AdminUser>>('/admin/users', { page, size: 12, search, ...filters, sort: 'createdAt,desc' }, signal),
  resendUserVerification: (id: number) => http.post<void>(`/admin/users/${id}/verification-email`),
  verifyUser: (id: number) => http.post<AdminUser>(`/admin/users/${id}/verify`),
  user: (id: number, signal?: AbortSignal) => http.get<AdminUser>(`/admin/users/${id}`, undefined, signal),
  userActivity: (id: number, signal?: AbortSignal) => http.get<MemberActivity>(`/admin/users/${id}/activity`, undefined, signal),
  updateUserStatus: (id: number, status: AdminUser['status']) =>
    http.patch<AdminUser>(`/admin/users/${id}/status`, { status }),
  deleteUser: (id: number) => http.delete<void>(`/admin/users/${id}`),
  uploadImage: async (image: File) => {
    const form = new FormData();
    form.append('image', await prepareImage(image));
    return http.postForm<{ url: string }>('/admin/upload/image', form);
  },
  newsletterStats: (signal?: AbortSignal) => http.get<NewsletterStats>('/newsletter/admin/stats', undefined, signal),
  newsletterSubscriptions: (status: string | '', signal?: AbortSignal) =>
    http.get<AdminSubscriber[]>('/newsletter/admin/subscriptions', status ? { status } : undefined, signal),
  newsletterBroadcast: (subject: string, body: ArticleBlock[]) =>
    http.post<number>('/newsletter/admin/broadcast', { subject, body }),
  newsletterTest: (subject: string, body: ArticleBlock[], email: string) =>
    http.post<void>('/newsletter/admin/test', { subject, body, email }),
  newsletterPreview: (subject: string, body: ArticleBlock[]) =>
    http.post<{ html: string }>('/newsletter/admin/preview', { subject, body }),
  newsletterUnsubscribe: (subscriberId: number) => http.post<AdminSubscriber>(`/newsletter/admin/subscriptions/${subscriberId}/unsubscribe`),
  newsletterSubscribe: (subscriberId: number) => http.post<AdminSubscriber>(`/newsletter/admin/subscriptions/${subscriberId}/subscribe`),
  newsletterCampaigns: (signal?: AbortSignal) => http.get<NewsletterCampaign[]>('/newsletter/admin/campaigns', undefined, signal),
  exportUsers: () => downloadCsv('/admin/users/export', 'lescracks-users.csv'),
  exportNewsletter: () => downloadCsv('/newsletter/admin/subscriptions/export', 'lescracks-newsletter.csv'),
  userGrowth: (from: string, to: string, signal?: AbortSignal) =>
    http.get<{ from: string; to: string; points: UserGrowthPoint[] }>('/admin/stats/user-growth', { from, to }, signal),
  newsletterGrowth: (from: string, to: string, signal?: AbortSignal) =>
    http.get<{ from: string; to: string; points: SubscriberFlowPoint[] }>('/admin/stats/newsletter-growth', { from, to }, signal),
  conversions: (days = 30, signal?: AbortSignal) => http.get<Conversions>('/admin/stats/conversions', { days }, signal),
  audience: (days = 30, signal?: AbortSignal) =>
    http.get<AudienceStats>('/admin/stats/audience', { days }, signal),
  eventRegistrations: (id: number, signal?: AbortSignal) => http.get<AdminRegistration[]>(`/events/admin/${id}/registrations`, undefined, signal),
  writeToRegistrants: (id: number, message: string) =>
    http.post<{ sent: number }>(`/events/admin/${id}/registrants/messages`, { message }),
  markAttendance: (registrationId: number, status: 'ATTENDED' | 'ABSENT' | 'REGISTERED') =>
    http.patch<unknown>(`/events/admin/registrations/${registrationId}`, { status }),
  eventProjects: (id: number, signal?: AbortSignal) => http.get<AdminProject[]>(`/events/admin/${id}/submissions`, undefined, signal),
  reviewProject: (id: number, review: { status?: ProjectStatus; score?: number | null; rank?: number | null; note?: string }) =>
    http.patch<AdminProject>(`/events/admin/submissions/${id}`, review),
  comments: (reported: boolean, page = 0, signal?: AbortSignal) =>
    http.get<PageResponse<AdminComment>>('/comments/admin', { reported, page, size: 20 }, signal),
  moderateComment: (id: number, status: 'VISIBLE' | 'HIDDEN') => http.put<AdminComment>(`/comments/admin/${id}`, { status }),
  eraseComment: (id: number) => http.delete<void>(`/comments/admin/${id}`),
  badges: (signal?: AbortSignal) => http.get<AdminBadge[]>('/badges/admin', undefined, signal),
  createBadge: (badge: { name: string; description: string; icon: string }) => http.post<AdminBadge>('/badges/admin', badge),
  updateBadge: (id: number, badge: { name: string; description: string; icon: string }) => http.put<AdminBadge>(`/badges/admin/${id}`, badge),
  deleteBadge: (id: number) => http.delete<void>(`/badges/admin/${id}`),
  badgeHolders: (id: number, signal?: AbortSignal) => http.get<BadgeHolder[]>(`/badges/admin/${id}/holders`, undefined, signal),
  awardBadge: (id: number, email: string, reason?: string) => http.post<void>(`/badges/admin/${id}/holders`, { email, reason }),
  awardBadgeToMany: (id: number, grant: { emails: string[]; eventId?: number; presentOnly: boolean; reason?: string }) =>
    http.post<BulkAwardResult>(`/badges/admin/${id}/holders/bulk`, grant),
  revokeBadge: (id: number, userId: number) => http.delete<void>(`/badges/admin/${id}/holders/${userId}`),
  eventCertificates: (eventId: number, signal?: AbortSignal) => http.get<AdminCertificate[]>(`/certificates/admin/events/${eventId}`, undefined, signal),
  prepareCertificates: (eventId: number) => http.post<AdminCertificate[]>(`/certificates/admin/events/${eventId}/drafts`),
  issueCertificates: (ids: number[]) => http.post<void>('/certificates/admin/issue', { ids }),
  attemptCertificate: (attemptId: number, signal?: AbortSignal) => http.get<AdminCertificate | undefined>(`/certificates/admin/attempts/${attemptId}`, undefined, signal),
  revokeCertificate: (id: number) => http.post<void>(`/certificates/admin/${id}/revoke`),
  discardCertificate: (id: number) => http.delete<void>(`/certificates/admin/${id}`),
  memberPortrait: (signal?: AbortSignal) => http.get<MemberPortrait>('/admin/stats/members', undefined, signal),
  contentViews: (days = 30, signal?: AbortSignal) =>
    http.get<ContentViews>('/admin/stats/content-views', { days }, signal),
  watch: (signal?: AbortSignal) =>
    http.get<{ signals: WatchSignal[] }>('/admin/stats/watch', undefined, signal),
  newsletterSubscribers: (signal?: AbortSignal) => http.get<AdminSubscriber[]>('/newsletter/admin/subscribers', undefined, signal),
  topResources: (limit = 5, signal?: AbortSignal) =>
    http.get<{ limit: number; resources: TopResource[] }>('/admin/stats/top-resources', { limit }, signal),
  admins: (signal?: AbortSignal) => http.get<AdminSummary[]>('/admin/admins', undefined, signal),
  createAdmin: (username: string, password: string) => http.post<AdminSummary>('/admin/admins', { username, password }),
  deleteAdmin: (id: number) => http.delete<void>(`/admin/admins/${id}`),
  surpriseItems: (signal?: AbortSignal) => http.get<PreparedSurpriseItem[]>('/surprise/admin/items', undefined, signal),
  surpriseBroken: (signal?: AbortSignal) => http.get<number[]>('/surprise/admin/broken', undefined, signal),
  surprisePreview: (signal?: AbortSignal) => http.get<{ items: SurpriseItem[] }>('/surprise/admin/collection', undefined, signal),
  surpriseCover: (id: number, version = '') => http.address(`/surprise/admin/items/${id}/cover${version && `?v=${encodeURIComponent(version)}`}`),
  surpriseFile: (id: number) => http.address(`/surprise/admin/items/${id}/file`),
  surpriseArchive: '/surprise/admin/archive',
  addSurpriseItem: (file: File, onProgress: (share: number) => void) => http.upload<PreparedSurpriseItem>('POST', '/surprise/admin/items', formOf('file', file), onProgress),
  replaceSurpriseFile: (id: number, file: File, onProgress: (share: number) => void) => http.upload<PreparedSurpriseItem>('PUT', `/surprise/admin/items/${id}/file`, formOf('file', file), onProgress),
  editSurpriseItem: (id: number, details: SurpriseItemDetails) => http.put<PreparedSurpriseItem>(`/surprise/admin/items/${id}`, details),
  changeSurpriseCover: async (id: number, image: File) => http.putForm<PreparedSurpriseItem>(`/surprise/admin/items/${id}/cover`, formOf('image', await prepareImage(image, { maxWidth: 900 }))),
  removeSurpriseCover: (id: number) => http.delete<PreparedSurpriseItem>(`/surprise/admin/items/${id}/cover`),
  publishSurpriseItem: (id: number, published: boolean) => http.put<PreparedSurpriseItem>(`/surprise/admin/items/${id}/publication`, { published }),
  orderSurpriseItems: (ids: number[]) => http.put<void>('/surprise/admin/order', { ids }),
  deleteSurpriseItem: (id: number) => http.delete<void>(`/surprise/admin/items/${id}`),
};

function formOf(part: string, file: File): FormData {
  const form = new FormData();
  form.append(part, file);
  return form;
}

export default adminApi;
