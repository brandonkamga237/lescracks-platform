package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseSearch;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonSize;
import com.brandonkamga.lescracks.course.domain.model.PublishedLesson;
import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;
import com.brandonkamga.lescracks.course.domain.model.DueRef;
import com.brandonkamga.lescracks.course.domain.model.ReviewSchedule;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.ArrayList;
import java.util.concurrent.atomic.AtomicLong;

/** Copying fakes: a change that is not saved through the store is not seen by the next read, as with a database. */
final class InMemoryCourses {

    private InMemoryCourses() {
    }

    static final class Courses implements CourseStore {
        private final Map<Long, Course> rows = new LinkedHashMap<>();
        private final AtomicLong ids = new AtomicLong(1);

        @Override
        public Paged<Course> listAll(PageQuery page) {
            List<Course> sorted = rows.values().stream()
                    .sorted(Comparator.comparing(Course::getUpdatedAt).reversed().thenComparing(Course::getId, Comparator.reverseOrder()))
                    .map(Courses::copy).toList();
            int from = Math.min(page.page() * page.size(), sorted.size());
            return new Paged<>(sorted.subList(from, Math.min(from + page.size(), sorted.size())), page.page(), page.size(), sorted.size());
        }

        @Override
        public Paged<Course> searchPublished(CourseSearch search, PageQuery page) {
            List<Course> sorted = rows.values().stream().filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                    .filter(course -> search.categoryId() == null || search.categoryId().equals(course.getCategoryId()))
                    .filter(course -> search.tagId() == null || course.getTagIds().contains(search.tagId()))
                    .sorted(Comparator.comparing(Course::getPublishedAt).reversed().thenComparing(Course::getId, Comparator.reverseOrder()))
                    .map(Courses::copy).toList();
            int from = Math.min(page.page() * page.size(), sorted.size());
            return new Paged<>(sorted.subList(from, Math.min(from + page.size(), sorted.size())), page.page(), page.size(), sorted.size());
        }

        @Override
        public Optional<Course> findPublishedBySlug(String slug) {
            return rows.values().stream().filter(course -> course.getStatus() == CourseStatus.PUBLISHED && course.getSlug().equals(slug)).findFirst().map(Courses::copy);
        }

        @Override
        public Map<Long, Long> countPublishedByCategory() {
            Map<Long, Long> counts = new HashMap<>();
            rows.values().stream().filter(course -> course.getStatus() == CourseStatus.PUBLISHED && course.getCategoryId() != null)
                    .forEach(course -> counts.merge(course.getCategoryId(), 1L, Long::sum));
            return counts;
        }

        @Override
        public Map<Long, Long> countPublishedByTag() {
            Map<Long, Long> counts = new HashMap<>();
            rows.values().stream().filter(course -> course.getStatus() == CourseStatus.PUBLISHED)
                    .forEach(course -> course.getTagIds().forEach(tag -> counts.merge(tag, 1L, Long::sum)));
            return counts;
        }

        @Override
        public Optional<Course> findById(Long id) {
            return Optional.ofNullable(rows.get(id)).map(Courses::copy);
        }

        @Override
        public Map<Long, String> titles(Collection<Long> ids) {
            Map<Long, String> found = new HashMap<>();
            ids.stream().filter(rows::containsKey).forEach(id -> found.put(id, rows.get(id).getTitle()));
            return found;
        }

        @Override
        public boolean slugTaken(String slug) {
            return rows.values().stream().anyMatch(course -> course.getSlug().equals(slug));
        }

        @Override
        public Course save(Course course) {
            Course stored = copy(course);
            if (stored.getId() == null) stored.setId(ids.getAndIncrement());
            rows.put(stored.getId(), stored);
            return copy(stored);
        }

        @Override
        public void delete(Long id) {
            rows.remove(id);
            rows.values().forEach(course -> {
                if (id.equals(course.getNextCourseId())) course.setNextCourseId(null);
            });
        }

        private static Course copy(Course course) {
            Course copy = course.toBuilder().build();
            copy.setTagIds(new HashSet<>(course.getTagIds()));
            return copy;
        }
    }

    static final class Lessons implements LessonStore {
        final Map<Long, Lesson> rows = new LinkedHashMap<>();
        private final Map<Long, LessonContent> contents = new HashMap<>();
        /** Slugs of the courses a test published, by course id. */
        final Map<Long, String> publishedCourses = new HashMap<>();
        private final AtomicLong ids = new AtomicLong(1);

        @Override
        public List<Lesson> list(Long courseId) {
            return rows.values().stream().filter(lesson -> lesson.courseId().equals(courseId))
                    .sorted(Comparator.comparingInt(Lesson::position).thenComparing(Lesson::id)).toList();
        }

        @Override
        public Optional<Lesson> find(Long courseId, Long id) {
            return Optional.ofNullable(rows.get(id)).filter(lesson -> lesson.courseId().equals(courseId));
        }

        @Override
        public boolean slugTaken(Long courseId, String slug) {
            return list(courseId).stream().anyMatch(lesson -> lesson.slug().equals(slug));
        }

        @Override
        public Map<Long, Long> courseByLesson() {
            Map<Long, Long> found = new HashMap<>();
            rows.values().forEach(lesson -> found.put(lesson.id(), lesson.courseId()));
            return found;
        }

        @Override
        public List<PublishedLesson> findPublished(Collection<Long> ids) {
            return rows.values().stream().filter(lesson -> ids.contains(lesson.id()) && publishedCourses.containsKey(lesson.courseId()))
                    .map(lesson -> new PublishedLesson(lesson.id(), lesson.title(), lesson.slug(), publishedCourses.get(lesson.courseId()), lesson.updatedAt(), lesson.courseId())).toList();
        }

        @Override
        public List<PublishedLesson> listPublished() {
            return findPublished(rows.keySet());
        }

        @Override
        public Map<Long, Integer> countByCourse(Collection<Long> courseIds) {
            Map<Long, Integer> counts = new HashMap<>();
            rows.values().stream().filter(lesson -> courseIds.contains(lesson.courseId()))
                    .forEach(lesson -> counts.merge(lesson.courseId(), 1, Integer::sum));
            return counts;
        }

        @Override
        public Lesson save(Lesson lesson) {
            Lesson stored = lesson.id() == null
                    ? new Lesson(ids.getAndIncrement(), lesson.courseId(), lesson.slug(), lesson.position(), lesson.title(), lesson.createdAt(), lesson.updatedAt())
                    : lesson;
            rows.put(stored.id(), stored);
            return stored;
        }

        @Override
        public void arrange(Long courseId, List<Long> orderedIds) {
            for (int position = 0; position < orderedIds.size(); position++) {
                Lesson lesson = rows.get(orderedIds.get(position));
                if (lesson != null && lesson.courseId().equals(courseId)) rows.put(lesson.id(), lesson.at(position));
            }
        }

        @Override
        public Optional<LessonContent> findContent(Long lessonId) {
            if (!rows.containsKey(lessonId)) return Optional.empty();
            return Optional.of(contents.getOrDefault(lessonId, new LessonContent(lessonId, "", "")));
        }

        @Override
        public Map<Long, LessonSize> sizes(Long courseId) {
            Map<Long, LessonSize> sizes = new HashMap<>();
            rows.values().stream().filter(lesson -> lesson.courseId().equals(courseId)).forEach(lesson -> {
                String body = findContent(lesson.id()).orElseThrow().body();
                sizes.put(lesson.id(), new LessonSize(lesson.id(), body.length(), body.split("::question\\[", -1).length - 1));
            });
            return sizes;
        }

        @Override
        public Map<Long, LessonContent> findContents(Collection<Long> lessonIds) {
            Map<Long, LessonContent> found = new HashMap<>();
            lessonIds.forEach(id -> findContent(id).ifPresent(content -> found.put(id, content)));
            return found;
        }

        @Override
        public void saveContent(LessonContent content, Instant now) {
            contents.put(content.lessonId(), content);
        }

        @Override
        public void delete(Long id) {
            rows.remove(id);
            contents.remove(id);
        }
    }

    static final class Questions implements QuestionStore {
        private final Map<Long, List<LessonQuestion>> byLesson = new HashMap<>();
        private final AtomicLong ids = new AtomicLong(1);

        /** Tests that read a question as a reader do register which courses are published. */
        final java.util.Set<Long> publishedLessons = new HashSet<>();

        @Override
        public Map<Long, LessonQuestion> findPublishedByIds(Collection<Long> ids) {
            Map<Long, LessonQuestion> found = new HashMap<>();
            ids.forEach(id -> findPublished(id).ifPresent(question -> found.put(id, question)));
            return found;
        }

        @Override
        public Optional<LessonQuestion> findPublished(Long id) {
            return byLesson.values().stream().flatMap(List::stream).filter(question -> question.id().equals(id))
                    .filter(question -> publishedLessons.contains(question.lessonId())).findFirst();
        }

        @Override
        public List<LessonQuestion> list(Long lessonId) {
            return byLesson.getOrDefault(lessonId, List.of()).stream().sorted(Comparator.comparingInt(LessonQuestion::position)).toList();
        }

        @Override
        public Map<Long, List<LessonQuestion>> listByLessons(Collection<Long> lessonIds) {
            Map<Long, List<LessonQuestion>> found = new HashMap<>();
            lessonIds.forEach(id -> {
                List<LessonQuestion> held = list(id);
                if (!held.isEmpty()) found.put(id, held);
            });
            return found;
        }

        @Override
        public void replace(Long lessonId, List<LessonQuestion> questions, Instant now) {
            Map<String, Long> known = new HashMap<>();
            byLesson.getOrDefault(lessonId, List.of()).forEach(question -> known.put(question.key(), question.id()));
            byLesson.put(lessonId, questions.stream().map(question -> new LessonQuestion(known.getOrDefault(question.key(), ids.getAndIncrement()), lessonId,
                    question.key(), question.position(), question.form(), question.stem(), question.options(), question.explanation())).toList());
        }
    }

    /** Needs the lessons and questions it counts over; attempts and finished lessons are kept like rows. */
    static final class Progress implements ProgressStore {
        private final Lessons lessons;
        private final Questions questions;
        final List<QuestionAttempt> attempts = new ArrayList<>();
        private final Set<String> completions = new HashSet<>();

        Progress(Lessons lessons, Questions questions) {
            this.lessons = lessons;
            this.questions = questions;
        }

        @Override
        public List<LessonProgress> lessonProgress(Long accountId, Collection<Long> courseIds) {
            List<LessonProgress> found = new ArrayList<>();
            courseIds.forEach(courseId -> lessons.list(courseId).forEach(lesson -> found.add(new LessonProgress(lesson.id(), courseId,
                    questions.list(lesson.id()).size(), solvedQuestions(accountId, lesson.id()).size(), completions.contains(accountId + ":" + lesson.id())))));
            return found;
        }

        @Override
        public Set<Long> solvedQuestions(Long accountId, Long lessonId) {
            Set<Long> inLesson = new HashSet<>();
            questions.list(lessonId).forEach(question -> inLesson.add(question.id()));
            Set<Long> solved = new HashSet<>();
            attempts.stream().filter(attempt -> attempt.accountId().equals(accountId) && attempt.correct() && inLesson.contains(attempt.questionId()))
                    .forEach(attempt -> solved.add(attempt.questionId()));
            return solved;
        }

        @Override
        public void recordAttempt(QuestionAttempt attempt) {
            attempts.add(attempt);
        }

        @Override
        public void complete(Long accountId, Long lessonId, Instant now) {
            completions.add(accountId + ":" + lessonId);
        }
    }

    /** Boxes and due dates kept like rows; where a question was met comes from the lessons and the published set of the questions fake. */
    static final class Review implements ReviewStore {
        private record Row(int box, Instant due) {
        }

        private final Lessons lessons;
        private final Questions questions;
        private final Map<String, Row> rows = new LinkedHashMap<>();

        Review(Lessons lessons, Questions questions) {
            this.lessons = lessons;
            this.questions = questions;
        }

        private static String key(Long account, Long question) {
            return account + ":" + question;
        }

        int boxOf(Long account, Long question) {
            return rows.get(key(account, question)).box();
        }

        @Override
        public void noteLessonAnswer(Long accountId, Long questionId, boolean correct, Instant now) {
            Row known = rows.get(key(accountId, questionId));
            Instant tomorrow = now.plus(java.time.Duration.ofDays(ReviewSchedule.daysIn(1)));
            if (known == null || !correct) rows.put(key(accountId, questionId), new Row(1, tomorrow));
        }

        @Override
        public void noteReviewAnswer(Long accountId, Long questionId, boolean correct, Instant now) {
            Row known = rows.get(key(accountId, questionId));
            if (known == null) return;
            int box = ReviewSchedule.boxAfter(known.box(), correct);
            rows.put(key(accountId, questionId), new Row(box, now.plus(java.time.Duration.ofDays(ReviewSchedule.daysIn(box)))));
        }

        @Override
        public long countDue(Long accountId, Instant now) {
            return due(accountId, now, Integer.MAX_VALUE).size();
        }

        @Override
        public List<DueRef> due(Long accountId, Instant now, int limit) {
            return rows.entrySet().stream().filter(entry -> entry.getKey().startsWith(accountId + ":") && !entry.getValue().due().isAfter(now))
                    .sorted(Map.Entry.comparingByValue(Comparator.comparing(Row::due)))
                    .map(entry -> Long.valueOf(entry.getKey().substring(entry.getKey().indexOf(':') + 1)))
                    .filter(id -> questions.findPublished(id).isPresent())
                    .limit(limit)
                    .map(id -> {
                        LessonQuestion question = questions.findPublished(id).orElseThrow();
                        Lesson lesson = lessons.rows.get(question.lessonId());
                        return new DueRef(id, "course-" + lesson.courseId(), "Cours " + lesson.courseId(), lesson.slug(), lesson.title(), rows.get(key(accountId, id)).box());
                    }).toList();
        }
    }

    /** One rating per member and course, like the primary key. */
    static final class Ratings implements CourseRatings {
        private final Map<String, CourseRating> rows = new LinkedHashMap<>();

        @Override
        public void save(CourseRating rating) {
            rows.put(rating.courseId() + ":" + rating.accountId(), rating);
        }

        @Override
        public Optional<CourseRating> find(Long courseId, Long accountId) {
            return Optional.ofNullable(rows.get(courseId + ":" + accountId));
        }

        @Override
        public Map<Long, RatingFigures> figures(Collection<Long> courseIds) {
            Map<Long, RatingFigures> found = new HashMap<>();
            courseIds.forEach(id -> {
                List<CourseRating> held = rows.values().stream().filter(rating -> rating.courseId().equals(id)).toList();
                if (!held.isEmpty()) found.put(id, new RatingFigures(Math.round(held.stream().mapToInt(CourseRating::stars).average().orElseThrow() * 10) / 10.0, held.size()));
            });
            return found;
        }

        @Override
        public Map<Integer, Integer> spread(Long courseId) {
            Map<Integer, Integer> found = new HashMap<>();
            rows.values().stream().filter(rating -> rating.courseId().equals(courseId)).forEach(rating -> found.merge(rating.stars(), 1, Integer::sum));
            return found;
        }

        @Override
        public Paged<CourseRating> search(FeedbackSearch search, PageQuery page) {
            List<CourseRating> held = rows.values().stream()
                    .filter(rating -> search.courseId() == null || search.courseId().equals(rating.courseId()))
                    .filter(rating -> search.stars() == null || search.stars() == rating.stars())
                    .filter(rating -> !search.commented() || !rating.comment().isEmpty())
                    .sorted(Comparator.comparing(CourseRating::ratedAt).reversed()).toList();
            int from = Math.min(page.page() * page.size(), held.size());
            return new Paged<>(held.subList(from, Math.min(from + page.size(), held.size())), page.page(), page.size(), held.size());
        }
    }
}
