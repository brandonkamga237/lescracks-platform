package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.support.PostgresIT;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.port.CategoryStore;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcQuestionStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private QuestionStore questions;
    @Autowired private CategoryStore categories;

    private Long lesson(String slug) {
        Long course = courses.save(Course.builder().slug("c-" + slug).title(slug).createdAt(NOW).updatedAt(NOW).build()).getId();
        return lessons.save(Lesson.create(course, slug, "Leçon " + slug, LessonKind.READING, 0, NOW)).id();
    }

    private static LessonQuestion question(String key, int position, String stem) {
        return LessonQuestion.written(key, position, QuestionForm.SINGLE, stem,
                List.of(new QuestionOption("Faux", false), new QuestionOption("Vrai", true)), "Parce que « " + stem + " ».");
    }

    @Test
    @DisplayName("questions come back as written, in lesson order, for their own lesson only")
    void roundTrip() {
        Long stash = lesson("stash");
        Long other = lesson("other");

        questions.replace(stash, List.of(question("b", 1, "Deuxième ?"), question("a", 0, "Première ?")), NOW);
        questions.replace(other, List.of(question("a", 0, "Ailleurs ?")), NOW);

        List<LessonQuestion> read = questions.list(stash);
        assertThat(read).extracting(LessonQuestion::key).containsExactly("a", "b");
        assertThat(read.get(0).lessonId()).isEqualTo(stash);
        assertThat(read.get(0).form()).isEqualTo(QuestionForm.SINGLE);
        assertThat(read.get(0).options()).containsExactly(new QuestionOption("Faux", false), new QuestionOption("Vrai", true));
        assertThat(read.get(0).explanation()).isEqualTo("Parce que « Première ? ».");
        assertThat(questions.list(other)).extracting(LessonQuestion::stem).containsExactly("Ailleurs ?");
    }

    @Test
    @DisplayName("saving again keeps a known question's id when it is reworded, adds a new key and removes a missing one")
    void reconciles() {
        Long stash = lesson("stash");
        questions.replace(stash, List.of(question("a", 0, "Avant ?"), question("b", 1, "À retirer ?")), NOW);
        Long idOfA = questions.list(stash).get(0).id();

        questions.replace(stash, List.of(question("c", 0, "Nouvelle ?"), question("a", 1, "Après ?")), NOW.plusSeconds(60));

        List<LessonQuestion> read = questions.list(stash);
        assertThat(read).extracting(LessonQuestion::key).containsExactly("c", "a");
        assertThat(read.get(1).id()).isEqualTo(idOfA);
        assertThat(read.get(1).stem()).isEqualTo("Après ?");
    }

    @Test
    @DisplayName("saving no question empties the lesson, and removing a lesson removes its questions")
    void emptiesAndCascades() {
        Long stash = lesson("stash");
        questions.replace(stash, List.of(question("a", 0, "Q ?")), NOW);

        questions.replace(stash, List.of(), NOW);
        assertThat(questions.list(stash)).isEmpty();

        questions.replace(stash, List.of(question("a", 0, "Q ?")), NOW);
        lessons.delete(stash);
        assertThat(questions.list(stash)).isEmpty();
    }

    @Test
    @DisplayName("the questions of several lessons come back in one read, each list in lesson order, a lesson without any absent")
    void byLessons() {
        Long stash = lesson("stash");
        Long other = lesson("other");
        Long empty = lesson("empty");
        questions.replace(stash, List.of(question("b", 1, "Deuxième ?"), question("a", 0, "Première ?")), NOW);
        questions.replace(other, List.of(question("a", 0, "Ailleurs ?")), NOW);

        var read = questions.listByLessons(List.of(stash, other, empty));

        assertThat(read).containsOnlyKeys(stash, other);
        assertThat(read.get(stash)).extracting(LessonQuestion::key).containsExactly("a", "b");
        assertThat(questions.listByLessons(List.of())).isEmpty();
    }

    @Test
    @DisplayName("a reader finds a question only when its course is published")
    void published() {
        Course course = courses.save(Course.builder().slug("c-pub").title("Cours").createdAt(NOW).updatedAt(NOW).build());
        Long stash = lessons.save(Lesson.create(course.getId(), "stash", "Leçon", LessonKind.READING, 0, NOW)).id();
        questions.replace(stash, List.of(question("a", 0, "Première ?")), NOW);
        Long id = questions.list(stash).get(0).id();

        assertThat(questions.findPublished(id)).isEmpty();
        assertThat(questions.findPublishedByIds(List.of(id))).isEmpty();

        course.edit("Cours", "Résumé", "", null, NOW);
        course.file(categories.save(Category.builder().name("IT Pub").slug("it-pub").build()).getId(), java.util.Set.of());
        course.publish(1, NOW);
        courses.save(course);

        assertThat(questions.findPublished(id)).map(LessonQuestion::stem).contains("Première ?");
        assertThat(questions.findPublishedByIds(List.of(id, -1L))).containsOnlyKeys(id);
        assertThat(questions.findPublishedByIds(List.of())).isEmpty();
        assertThat(questions.findPublished(-1L)).isEmpty();
    }
}
