package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class CourseAuthoringServiceTest {

    private final InMemoryCourses.Courses courses = new InMemoryCourses.Courses();
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final EngagementCounts engagement = mock(EngagementCounts.class);
    private final CourseAuthoringService service = new CourseAuthoringServiceImpl(courses, lessons, taxonomy.service, engagement,
            Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"), ZoneOffset.UTC));
    private Category tools;
    private Tag git;

    @BeforeEach
    void setUp() {
        tools = taxonomy.theme("Outils");
        git = taxonomy.tag("Git");
    }

    private CourseDraft draft(String title, Long nextCourseId) {
        return new CourseDraft(title, "Sauvegarder son travail", "Un terminal", null, tools.getId(), List.of(git.getId()), nextCourseId);
    }

    private Long publishable() {
        Long id = service.create("Git").course().getId();
        service.update(id, draft("Git", null));
        service.addLesson(id, "Premier pas", LessonKind.READING);
        return id;
    }

    @Test
    @DisplayName("a course starts as a draft with an address made from its title, and a title with no letter still gets one")
    void create() {
        Course first = service.create("  Git, les bases ").course();
        Course second = service.create("Git, les bases").course();
        Course odd = service.create("???").course();

        assertThat(first.getStatus()).isEqualTo(CourseStatus.DRAFT);
        assertThat(first.getTitle()).isEqualTo("Git, les bases");
        assertThat(first.path()).isEqualTo("/cours/git-les-bases");
        assertThat(second.getSlug()).isEqualTo("git-les-bases-2");
        assertThat(odd.getSlug()).isEqualTo("cours");
        assertThatThrownBy(() -> service.create(" ")).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("updating files the course under its theme and tags, keeps its address, and only stored data is read back")
    void update() {
        Long id = service.create("Git").course().getId();

        CourseDetail updated = service.update(id, draft("Git, les bases", null));

        Course stored = courses.findById(id).orElseThrow();
        assertThat(stored.getTitle()).isEqualTo("Git, les bases");
        assertThat(stored.getSlug()).isEqualTo("git");
        assertThat(stored.getCategoryId()).isEqualTo(tools.getId());
        assertThat(stored.getTagIds()).containsExactly(git.getId());
        assertThat(stored.getPrerequisites()).isEqualTo("Un terminal");
        assertThat(updated.course().getSummary()).isEqualTo("Sauvegarder son travail");
    }

    @Test
    @DisplayName("an unknown theme, tag or next course is refused rather than dropped")
    void unknownReferences() {
        Long id = service.create("Git").course().getId();

        assertThatThrownBy(() -> service.update(id, new CourseDraft("Git", "", "", null, 999L, List.of(), null))).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.update(id, new CourseDraft("Git", "", "", null, null, List.of(999L), null))).isInstanceOf(RuntimeException.class);
        assertThatThrownBy(() -> service.update(id, draft("Git", 999L))).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.update(id, draft("Git", id))).hasMessage("Un cours ne peut pas être sa propre suite.");
    }

    @Test
    @DisplayName("publishing needs a summary, a theme and a lesson, and names what is missing")
    void publish() {
        Long id = service.create("Git").course().getId();
        assertThatThrownBy(() -> service.publish(id)).hasMessage("Pour publier ce cours, il faut un résumé, un thème, au moins une leçon.");

        Long ready = publishable();
        CourseDetail published = service.publish(ready);

        assertThat(published.course().getStatus()).isEqualTo(CourseStatus.PUBLISHED);
        assertThat(courses.findById(ready).orElseThrow().getPublishedAt()).isEqualTo(Instant.parse("2026-12-21T10:00:00Z"));
        assertThat(service.unpublish(ready).course().getStatus()).isEqualTo(CourseStatus.DRAFT);
    }

    @Test
    @DisplayName("a published course cannot lose its theme, its summary or its last lesson")
    void publishedStaysComplete() {
        Long id = publishable();
        service.publish(id);

        assertThatThrownBy(() -> service.update(id, new CourseDraft("Git", "Sauvegarder", "", null, null, List.of(), null)))
                .hasMessage("Pour publier ce cours, il faut un thème.");
        Long only = lessons.list(id).get(0).id();
        assertThatThrownBy(() -> service.removeLesson(id, only)).hasMessageContaining("garde au moins une leçon");
        assertThat(lessons.list(id)).hasSize(1);
        assertThat(courses.findById(id).orElseThrow().getCategoryId()).isEqualTo(tools.getId());
    }

    @Test
    @DisplayName("lessons are added at the end, each with an address of its own within the course")
    void addLessons() {
        Long id = service.create("Git").course().getId();

        Lesson first = service.addLesson(id, "Mettre de côté", LessonKind.READING);
        Lesson second = service.addLesson(id, "Mettre de côté", LessonKind.VIDEO);

        assertThat(first.position()).isEqualTo(0);
        assertThat(second.position()).isEqualTo(1);
        assertThat(first.slug()).isEqualTo("mettre-de-cote");
        assertThat(second.slug()).isEqualTo("mettre-de-cote-2");
        assertThat(lessons.list(id)).extracting(Lesson::kind).containsExactly(LessonKind.READING, LessonKind.VIDEO);
        assertThatThrownBy(() -> service.addLesson(999L, "x", LessonKind.READING)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a course holds 30 lessons at most, and the refusal points to the next-course link")
    void lessonLimit() {
        Long id = service.create("Git").course().getId();
        for (int number = 1; number <= Lesson.MAX_PER_COURSE; number++) service.addLesson(id, "Leçon " + number, LessonKind.READING);

        assertThatThrownBy(() -> service.addLesson(id, "Une de trop", LessonKind.READING))
                .hasMessageContaining("30 leçons au plus").hasMessageContaining("plusieurs cours");
    }

    @Test
    @DisplayName("renaming or retyping a lesson keeps its address and its place")
    void updateLesson() {
        Long id = service.create("Git").course().getId();
        Lesson lesson = service.addLesson(id, "Premier pas", LessonKind.READING);

        Lesson updated = service.updateLesson(id, lesson.id(), "Se lancer", LessonKind.EXERCISE);

        assertThat(lessons.find(id, lesson.id()).orElseThrow()).isEqualTo(updated);
        assertThat(updated.slug()).isEqualTo("premier-pas");
        assertThat(updated.title()).isEqualTo("Se lancer");
        assertThat(updated.kind()).isEqualTo(LessonKind.EXERCISE);
        assertThatThrownBy(() -> service.updateLesson(id, 999L, "x", LessonKind.READING)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("reordering takes every lesson exactly once, and anything else is refused untouched")
    void reorder() {
        Long id = service.create("Git").course().getId();
        Long a = service.addLesson(id, "A", LessonKind.READING).id();
        Long b = service.addLesson(id, "B", LessonKind.READING).id();
        Long c = service.addLesson(id, "C", LessonKind.READING).id();

        List<Lesson> reordered = service.reorderLessons(id, List.of(c, a, b));

        assertThat(reordered).extracting(Lesson::title).containsExactly("C", "A", "B");
        assertThatThrownBy(() -> service.reorderLessons(id, List.of(a, b))).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.reorderLessons(id, List.of(a, a, b))).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.reorderLessons(id, List.of(a, b, 999L))).isInstanceOf(BadRequestException.class);
        assertThat(lessons.list(id)).extracting(Lesson::title).containsExactly("C", "A", "B");
    }

    @Test
    @DisplayName("removing a lesson closes the gap in the positions")
    void removeLesson() {
        Long id = service.create("Git").course().getId();
        Long a = service.addLesson(id, "A", LessonKind.READING).id();
        Long b = service.addLesson(id, "B", LessonKind.READING).id();
        service.addLesson(id, "C", LessonKind.READING);

        service.removeLesson(id, b);

        assertThat(lessons.list(id)).extracting(Lesson::title).containsExactly("A", "C");
        assertThat(lessons.list(id)).extracting(Lesson::position).containsExactly(0, 1);
        assertThat(lessons.find(id, a)).isPresent();
        assertThat(service.addLesson(id, "D", LessonKind.READING).position()).isEqualTo(2);
        verify(engagement).forget(Target.lesson(b));
    }

    @Test
    @DisplayName("the list names each course's theme and counts its lessons")
    void list() {
        Long id = publishable();
        service.create("Linux");

        List<CourseRow> rows = service.listCourses(new PageQuery(0, 10)).items();

        CourseRow git = rows.stream().filter(row -> row.course().getId().equals(id)).findFirst().orElseThrow();
        CourseRow linux = rows.stream().filter(row -> !row.course().getId().equals(id)).findFirst().orElseThrow();
        assertThat(git.theme()).isEqualTo("Outils");
        assertThat(git.lessons()).isEqualTo(1);
        assertThat(linux.theme()).isNull();
        assertThat(linux.lessons()).isZero();
    }

    @Test
    @DisplayName("deleting a course removes it, and an unknown one is not found")
    void delete() {
        Long id = service.create("Git").course().getId();

        service.delete(id);

        assertThat(courses.findById(id)).isEmpty();
        assertThatThrownBy(() -> service.delete(id)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.requireCourse(id)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("deleting a course drops what readers said about each of its lessons")
    void deleteForgetsLessons() {
        Long id = service.create("Git").course().getId();
        Long a = service.addLesson(id, "A", LessonKind.READING).id();
        Long b = service.addLesson(id, "B", LessonKind.READING).id();

        service.delete(id);

        verify(engagement).forget(Target.lesson(a));
        verify(engagement).forget(Target.lesson(b));
    }
}
