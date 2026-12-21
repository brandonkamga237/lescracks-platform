package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.application.CourseListing.Facet;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseSearch;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import java.time.Clock;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

public class CourseReadingServiceImpl implements CourseReadingService {

    /** From this try on, a reader who still misses is shown the right answer. */
    static final int REVEAL_AT = 2;

    private final CourseStore courses;
    private final LessonStore lessons;
    private final QuestionStore questions;
    private final ProgressStore progress;
    private final TaxonomyService taxonomy;
    private final AccountDirectory accounts;
    private final Clock clock;

    public CourseReadingServiceImpl(CourseStore courses, LessonStore lessons, QuestionStore questions, ProgressStore progress,
                                    TaxonomyService taxonomy, AccountDirectory accounts, Clock clock) {
        this.courses = courses;
        this.lessons = lessons;
        this.questions = questions;
        this.progress = progress;
        this.taxonomy = taxonomy;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public CourseListing searchCourses(Long categoryId, Long tagId, PageQuery page, String email) {
        Paged<Course> found = courses.searchPublished(new CourseSearch(categoryId, tagId), page);
        List<Long> ids = found.items().stream().map(Course::getId).toList();
        Map<Long, Integer> counts = lessons.countByCourse(ids);
        Map<Long, Category> themes = taxonomy.findCategories(found.items().stream().map(Course::getCategoryId).filter(id -> id != null).collect(Collectors.toSet()));
        Map<Long, Tag> tags = taxonomy.findTags(found.items().stream().flatMap(course -> course.getTagIds().stream()).collect(Collectors.toSet()));
        Long account = accountId(email);
        Map<Long, Integer> done = new HashMap<>();
        if (account != null) progress.lessonProgress(account, ids).stream().filter(LessonProgress::done).forEach(lesson -> done.merge(lesson.courseId(), 1, Integer::sum));
        Paged<CourseCard> cards = found.map(course -> new CourseCard(course, themeName(themes, course), tagNames(tags, course), counts.getOrDefault(course.getId(), 0),
                account == null ? null : done.getOrDefault(course.getId(), 0)));
        return new CourseListing(cards, facets(courses.countPublishedByCategory(), taxonomy.findCategories(courses.countPublishedByCategory().keySet()), Category::getName, Category::getSlug),
                facets(courses.countPublishedByTag(), taxonomy.findTags(courses.countPublishedByTag().keySet()), Tag::getName, tag -> null));
    }

    @Override
    public CourseOverview requireCourse(String slug, String email) {
        Course course = requirePublished(slug);
        List<Lesson> held = lessons.list(course.getId());
        Long account = accountId(email);
        Map<Long, LessonProgress> byLesson = progressOf(account, course.getId());
        List<CourseOverview.Line> lines = held.stream().map(lesson -> new CourseOverview.Line(lesson, byLesson.containsKey(lesson.id()) && byLesson.get(lesson.id()).done())).toList();
        boolean started = byLesson.values().stream().anyMatch(LessonProgress::started);
        String resume = !started ? null : lines.stream().filter(line -> !line.done()).map(line -> line.lesson().slug()).findFirst().orElse(null);
        Course next = course.getNextCourseId() == null ? null : courses.findById(course.getNextCourseId()).filter(Course::isPublished).orElse(null);
        return new CourseOverview(course, themeName(taxonomy.findCategories(course.getCategoryId() == null ? Set.of() : Set.of(course.getCategoryId())), course),
                tagNames(taxonomy.findTags(course.getTagIds()), course), lines, next == null ? null : new CourseOverview.Next(next.getSlug(), next.getTitle()), resume);
    }

    @Override
    public LessonReading requireLesson(String courseSlug, String lessonSlug, String email) {
        Course course = requirePublished(courseSlug);
        List<Lesson> held = lessons.list(course.getId());
        int at = indexOf(held, lessonSlug);
        Lesson lesson = held.get(at);
        Long account = accountId(email);
        LessonContent content = lessons.findContent(lesson.id()).orElseThrow(() -> new NotFoundException("Leçon", "slug", lessonSlug));
        Set<Long> solved = account == null ? Set.of() : progress.solvedQuestions(account, lesson.id());
        LessonProgress mine = progressOf(account, course.getId()).get(lesson.id());
        return new LessonReading(course, lesson, content, questions.list(lesson.id()), solved, mine != null && mine.done(),
                at > 0 ? held.get(at - 1) : null, at + 1 < held.size() ? held.get(at + 1) : null);
    }

    @Override
    public AnswerResult answer(Long questionId, List<Integer> choices, int attempt, String email) {
        LessonQuestion question = questions.findPublished(questionId).orElseThrow(() -> new NotFoundException("Question", "id", questionId));
        Set<Integer> ticked = question.requireChoices(choices);
        Set<Integer> right = question.rightChoices();
        boolean correct = ticked.equals(right);
        Long account = accountId(email);
        if (account != null) progress.recordAttempt(new QuestionAttempt(account, questionId, ticked.stream().sorted().toList(), correct, clock.instant()));
        boolean revealed = correct || attempt >= REVEAL_AT;
        return new AnswerResult(correct, revealed, revealed ? right : null, revealed ? question.explanation() : null);
    }

    @Override
    public LessonReading finish(String courseSlug, String lessonSlug, String email) {
        LessonReading reading = requireLesson(courseSlug, lessonSlug, email);
        Long account = accountId(email);
        if (account == null) throw new BadRequestException("Connecte-toi avec ton compte pour suivre ta progression.");
        if (!reading.questions().isEmpty()) throw new BadRequestException("Cette leçon se termine par ses questions : réponds-y d’abord.");
        progress.complete(account, reading.lesson().id(), clock.instant());
        return requireLesson(courseSlug, lessonSlug, email);
    }

    private Course requirePublished(String slug) {
        return courses.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Cours", "slug", slug));
    }

    private static int indexOf(List<Lesson> held, String slug) {
        for (int at = 0; at < held.size(); at++) if (held.get(at).slug().equals(slug)) return at;
        throw new NotFoundException("Leçon", "slug", slug);
    }

    private Map<Long, LessonProgress> progressOf(Long account, Long courseId) {
        if (account == null) return Map.of();
        return progress.lessonProgress(account, List.of(courseId)).stream().collect(Collectors.toMap(LessonProgress::lessonId, Function.identity()));
    }

    /** A member known by email; an administrator or a stranger to the accounts is read like a visitor. */
    private Long accountId(String email) {
        return email == null ? null : accounts.find(email).map(AccountSummary::getId).orElse(null);
    }

    private static String themeName(Map<Long, Category> themes, Course course) {
        Category theme = course.getCategoryId() == null ? null : themes.get(course.getCategoryId());
        return theme == null ? null : theme.getName();
    }

    private static List<String> tagNames(Map<Long, Tag> tags, Course course) {
        return course.getTagIds().stream().map(tags::get).filter(tag -> tag != null).map(Tag::getName).sorted(String.CASE_INSENSITIVE_ORDER).toList();
    }

    private static <T> List<Facet> facets(Map<Long, Long> counts, Map<Long, T> named, Function<T, String> name, Function<T, String> slug) {
        return counts.entrySet().stream().filter(entry -> named.containsKey(entry.getKey()))
                .map(entry -> new Facet(entry.getKey(), name.apply(named.get(entry.getKey())), slug.apply(named.get(entry.getKey())), entry.getValue()))
                .sorted(Comparator.comparingLong(Facet::courses).reversed().thenComparing(Facet::name)).toList();
    }
}
