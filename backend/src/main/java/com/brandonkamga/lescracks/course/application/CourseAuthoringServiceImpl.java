package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.shared.util.Slugs;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

public class CourseAuthoringServiceImpl implements CourseAuthoringService {

    private final CourseStore courses;
    private final LessonStore lessons;
    private final TaxonomyService taxonomy;
    private final EngagementCounts engagement;
    private final Clock clock;

    public CourseAuthoringServiceImpl(CourseStore courses, LessonStore lessons, TaxonomyService taxonomy, EngagementCounts engagement, Clock clock) {
        this.courses = courses;
        this.lessons = lessons;
        this.taxonomy = taxonomy;
        this.engagement = engagement;
        this.clock = clock;
    }

    @Override
    public Paged<CourseRow> listCourses(PageQuery page) {
        Paged<Course> found = courses.listAll(page);
        if (found.items().isEmpty()) return new Paged<>(List.of(), found.page(), found.size(), found.total());
        Map<Long, Integer> counts = lessons.countByCourse(found.items().stream().map(Course::getId).toList());
        Map<Long, Category> themes = taxonomy.findCategories(found.items().stream().map(Course::getCategoryId)
                .filter(id -> id != null).collect(Collectors.toSet()));
        List<CourseRow> rows = found.items().stream().map(course -> new CourseRow(course,
                course.getCategoryId() == null || !themes.containsKey(course.getCategoryId()) ? null : themes.get(course.getCategoryId()).getName(),
                counts.getOrDefault(course.getId(), 0))).toList();
        return new Paged<>(rows, found.page(), found.size(), found.total());
    }

    @Override
    public CourseDetail requireCourse(Long id) {
        return new CourseDetail(require(id), lessons.list(id));
    }

    @Override
    public CourseDetail create(String title) {
        Instant now = clock.instant();
        String cleaned = Course.requireTitle(title);
        Course course = Course.builder().title(cleaned).slug(Slugs.uniqueFrom(slugBasis(cleaned, "cours"), courses::slugTaken))
                .createdAt(now).updatedAt(now).build();
        return new CourseDetail(courses.save(course), List.of());
    }

    @Override
    public CourseDetail update(Long id, CourseDraft draft) {
        Course course = require(id);
        course.edit(draft.title(), draft.summary(), draft.prerequisites(), draft.coverImage(), clock.instant());
        Long categoryId = draft.categoryId() == null ? null : taxonomy.requireCategory(draft.categoryId()).getId();
        Set<Long> tagIds = taxonomy.requireTags(draft.tagIds() == null ? List.of() : draft.tagIds()).stream().map(Tag::getId)
                .collect(Collectors.toCollection(HashSet::new));
        course.file(categoryId, tagIds);
        course.follow(requireNext(draft.nextCourseId()));
        List<Lesson> held = lessons.list(id);
        if (course.isPublished()) course.requireComplete(held.size());
        return new CourseDetail(courses.save(course), held);
    }

    @Override
    public CourseDetail publish(Long id) {
        Course course = require(id);
        List<Lesson> held = lessons.list(id);
        course.publish(held.size(), clock.instant());
        return new CourseDetail(courses.save(course), held);
    }

    @Override
    public CourseDetail unpublish(Long id) {
        Course course = require(id);
        course.unpublish(clock.instant());
        return new CourseDetail(courses.save(course), lessons.list(id));
    }

    @Override
    public void delete(Long id) {
        require(id);
        // The lessons go with their course, so what readers said about them is dropped first.
        lessons.list(id).forEach(lesson -> engagement.forget(Target.lesson(lesson.id())));
        courses.delete(id);
    }

    @Override
    public Lesson addLesson(Long courseId, String title, LessonKind kind) {
        require(courseId);
        List<Lesson> held = lessons.list(courseId);
        if (held.size() >= Lesson.MAX_PER_COURSE) {
            throw new BadRequestException("Un cours compte " + Lesson.MAX_PER_COURSE + " leçons au plus : un grand sujet se découpe en plusieurs cours, chacun renvoyant au suivant.");
        }
        String cleaned = Lesson.requireTitle(title);
        String slug = Slugs.uniqueFrom(slugBasis(cleaned, "lecon"), taken -> lessons.slugTaken(courseId, taken));
        return lessons.save(Lesson.create(courseId, slug, cleaned, kind, held.size(), clock.instant()));
    }

    @Override
    public Lesson updateLesson(Long courseId, Long lessonId, String title, LessonKind kind) {
        Lesson lesson = requireLesson(courseId, lessonId);
        return lessons.save(lesson.edited(title, kind, clock.instant()));
    }

    @Override
    public List<Lesson> reorderLessons(Long courseId, List<Long> orderedIds) {
        require(courseId);
        List<Lesson> held = lessons.list(courseId);
        Set<Long> heldIds = held.stream().map(Lesson::id).collect(Collectors.toSet());
        if (orderedIds == null || orderedIds.size() != heldIds.size() || !heldIds.equals(new HashSet<>(orderedIds))) {
            throw new BadRequestException("L’ordre doit reprendre une fois chaque leçon du cours.");
        }
        lessons.arrange(courseId, orderedIds);
        return lessons.list(courseId);
    }

    @Override
    public void removeLesson(Long courseId, Long lessonId) {
        Course course = require(courseId);
        requireLesson(courseId, lessonId);
        List<Lesson> held = lessons.list(courseId);
        if (course.isPublished() && held.size() == 1) {
            throw new BadRequestException("Un cours publié garde au moins une leçon : retire-le de la publication d’abord.");
        }
        lessons.delete(lessonId);
        engagement.forget(Target.lesson(lessonId));
        lessons.arrange(courseId, held.stream().map(Lesson::id).filter(id -> !id.equals(lessonId)).toList());
    }

    private Course require(Long id) {
        return courses.findById(id).orElseThrow(() -> new NotFoundException("Cours", "id", id));
    }

    private Lesson requireLesson(Long courseId, Long lessonId) {
        require(courseId);
        return lessons.find(courseId, lessonId).orElseThrow(() -> new NotFoundException("Leçon", "id", lessonId));
    }

    private Long requireNext(Long nextCourseId) {
        if (nextCourseId == null) return null;
        return require(nextCourseId).getId();
    }

    /** A title with no letter or digit (« ??? ») would give an empty address. */
    private static String slugBasis(String title, String fallback) {
        return Slugs.from(title).isEmpty() ? fallback : title;
    }
}
