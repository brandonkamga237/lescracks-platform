package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.PublishedLesson;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class JdbcLessonStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;

    private Long course(String slug) {
        return courses.save(Course.builder().slug(slug).title(slug).createdAt(NOW).updatedAt(NOW).build()).getId();
    }

    private Lesson lesson(Long courseId, String slug, int position) {
        return lessons.save(Lesson.create(courseId, slug, "Leçon " + slug, LessonKind.READING, position, NOW));
    }

    @Test
    @DisplayName("a lesson round-trips, and an edit keeps its address and creation date")
    void roundTrip() {
        Long git = course("git");
        Lesson saved = lesson(git, "stash", 0);

        lessons.save(saved.edited("Mettre de côté", LessonKind.EXERCISE, NOW.plusSeconds(60)));

        Lesson read = lessons.find(git, saved.id()).orElseThrow();
        assertThat(read.slug()).isEqualTo("stash");
        assertThat(read.title()).isEqualTo("Mettre de côté");
        assertThat(read.kind()).isEqualTo(LessonKind.EXERCISE);
        assertThat(read.createdAt()).isEqualTo(NOW);
        assertThat(read.updatedAt()).isEqualTo(NOW.plusSeconds(60));
    }

    @Test
    @DisplayName("lessons come back in reading order, for their own course only")
    void listInOrder() {
        Long git = course("git");
        Long linux = course("linux");
        lesson(git, "b", 1);
        lesson(git, "a", 0);
        Lesson other = lesson(linux, "x", 0);

        assertThat(lessons.list(git)).extracting(Lesson::slug).containsExactly("a", "b");
        assertThat(lessons.find(git, other.id())).isEmpty();
    }

    @Test
    @DisplayName("arranging gives positions 0, 1, 2 in the order of the ids and touches no other course")
    void arrange() {
        Long git = course("git");
        Long linux = course("linux");
        Lesson a = lesson(git, "a", 0);
        Lesson b = lesson(git, "b", 1);
        Lesson c = lesson(git, "c", 2);
        Lesson untouched = lesson(linux, "x", 7);

        lessons.arrange(git, List.of(c.id(), a.id(), b.id()));
        lessons.arrange(git, List.of(untouched.id()));

        assertThat(lessons.list(git)).extracting(Lesson::slug).containsExactly("c", "a", "b");
        assertThat(lessons.list(git)).extracting(Lesson::position).containsExactly(0, 1, 2);
        assertThat(lessons.find(linux, untouched.id()).orElseThrow().position()).isEqualTo(7);
    }

    @Test
    @DisplayName("an address is unique within a course, and free in another")
    void slugs() {
        Long git = course("git");
        Long linux = course("linux");
        lesson(git, "intro", 0);

        assertThat(lessons.slugTaken(git, "intro")).isTrue();
        assertThat(lessons.slugTaken(linux, "intro")).isFalse();
        lesson(linux, "intro", 0);
        // Last: the failed statement aborts the test's transaction.
        assertThatThrownBy(() -> lesson(git, "intro", 1)).isInstanceOf(DuplicateKeyException.class);
    }

    @Test
    @DisplayName("lessons are counted per course in one query, and a course without any is absent")
    void counts() {
        Long git = course("git");
        Long linux = course("linux");
        Long empty = course("vide");
        lesson(git, "a", 0);
        lesson(git, "b", 1);
        lesson(linux, "a", 0);

        assertThat(lessons.countByCourse(List.of(git, linux, empty))).isEqualTo(Map.of(git, 2, linux, 1));
        assertThat(lessons.countByCourse(List.of())).isEmpty();
    }

    @Test
    @DisplayName("only the lessons of a published course are found, with the address of their page")
    void findPublished() {
        Long open = courses.save(Course.builder().slug("git").title("git").status(CourseStatus.PUBLISHED).publishedAt(NOW).createdAt(NOW).updatedAt(NOW).build()).getId();
        Long hidden = course("brouillon");
        Lesson shown = lesson(open, "stash", 0);
        Lesson draft = lesson(hidden, "secret", 0);

        assertThat(lessons.findPublished(List.of(shown.id(), draft.id()))).singleElement().satisfies(found -> {
            assertThat(found.id()).isEqualTo(shown.id());
            assertThat(found.path()).isEqualTo("/cours/git/stash");
        });
        assertThat(lessons.findPublished(List.of())).isEmpty();
        assertThat(lessons.listPublished()).extracting(PublishedLesson::id).contains(shown.id()).doesNotContain(draft.id());
        assertThat(lessons.findPublished(List.of(shown.id())).get(0).updatedAt()).isEqualTo(NOW);
    }

    @Test
    @DisplayName("deleting a lesson removes it, and deleting a course removes its lessons")
    void delete() {
        Long git = course("git");
        Lesson a = lesson(git, "a", 0);
        lesson(git, "b", 1);

        lessons.delete(a.id());
        assertThat(lessons.list(git)).extracting(Lesson::slug).containsExactly("b");

        courses.delete(git);
        assertThat(lessons.list(git)).isEmpty();
    }

    @Test
    @DisplayName("a new lesson has an empty page; saving its content keeps the text and touches nothing else of the lesson")
    void content() {
        Long git = course("git");
        Lesson saved = lesson(git, "stash", 0);
        assertThat(lessons.findContent(saved.id()).orElseThrow()).isEqualTo(new LessonContent(saved.id(), null, "", ""));

        lessons.saveContent(LessonContent.of(saved.id(), "https://youtu.be/dQw4w9WgXcQ", "Ranger son travail", "Du texte\n\n::question[a]"), NOW.plusSeconds(30));

        LessonContent read = lessons.findContent(saved.id()).orElseThrow();
        assertThat(read.videoUrl()).isEqualTo("https://youtu.be/dQw4w9WgXcQ");
        assertThat(read.objective()).isEqualTo("Ranger son travail");
        assertThat(read.body()).isEqualTo("Du texte\n\n::question[a]");
        Lesson after = lessons.find(git, saved.id()).orElseThrow();
        assertThat(after.title()).isEqualTo(saved.title());
        assertThat(after.updatedAt()).isEqualTo(NOW.plusSeconds(30));
        assertThat(lessons.findContent(999_999L)).isEmpty();

        lessons.saveContent(LessonContent.of(saved.id(), "", "", ""), NOW.plusSeconds(60));
        assertThat(lessons.findContent(saved.id()).orElseThrow().videoUrl()).isNull();
    }

    @Test
    @DisplayName("the pages of several lessons come back in one read, keyed by lesson")
    void contents() {
        Long git = course("git");
        Lesson first = lesson(git, "stash", 0);
        Lesson second = lesson(git, "revert", 1);
        lessons.saveContent(LessonContent.of(first.id(), null, "", "Un"), NOW);
        lessons.saveContent(LessonContent.of(second.id(), null, "", "Deux"), NOW);

        assertThat(lessons.findContents(List.of(first.id(), second.id(), 999_999L))).containsOnlyKeys(first.id(), second.id())
                .extractingByKey(second.id()).extracting(LessonContent::body).isEqualTo("Deux");
        assertThat(lessons.findContents(List.of())).isEmpty();
    }
}
