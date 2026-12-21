package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.application.CourseMarkdownService.ImportResult;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.mockito.Mockito.mock;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CourseMarkdownServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"), ZoneOffset.UTC);
    private static final String FILE = """
            # Git

            ## Mettre de côté

            Le stash range le travail.

            ? Que fait `git stash` ?
            - Rien
            + Il range
            > Le travail n’est pas perdu.

            ## Revenir en arrière

            Avec `git revert`.
            """;

    private final InMemoryCourses.Courses courses = new InMemoryCourses.Courses();
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Questions questions = new InMemoryCourses.Questions();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final CourseAuthoringService authoring = new CourseAuthoringServiceImpl(courses, lessons, taxonomy.service, mock(EngagementCounts.class), CLOCK);
    private final CourseMarkdownService service = new CourseMarkdownServiceImpl(authoring, lessons, questions, CLOCK);
    private Long course;

    @BeforeEach
    void setUp() {
        course = authoring.create("Git").course().getId();
    }

    @Test
    @DisplayName("importing a file adds a lesson per « ## » with its text and questions apart, as reading lessons")
    void importsNewLessons() {
        ImportResult result = service.importMarkdown(course, FILE);

        assertThat(result).isEqualTo(new ImportResult(2, 0, 1));
        List<Lesson> held = lessons.list(course);
        assertThat(held).extracting(Lesson::title).containsExactly("Mettre de côté", "Revenir en arrière");
        assertThat(held).extracting(Lesson::kind).containsOnly(LessonKind.READING);
        String body = lessons.findContent(held.get(0).id()).orElseThrow().body();
        assertThat(body).startsWith("Le stash range le travail.").contains("::question[").doesNotContain("Il range");
        assertThat(questions.list(held.get(0).id())).extracting(LessonQuestion::stem).containsExactly("Que fait `git stash` ?");
    }

    @Test
    @DisplayName("importing again rewrites a lesson of the same title, keeps its questions' keys, and leaves unlisted lessons alone")
    void importsAgain() {
        service.importMarkdown(course, FILE);
        Lesson stash = lessons.list(course).get(0);
        String key = questions.list(stash.id()).get(0).key();
        lessons.saveContent(new LessonContent(stash.id(), "https://youtu.be/dQw4w9WgXcQ", "Ranger", lessons.findContent(stash.id()).orElseThrow().body()), CLOCK.instant());
        authoring.addLesson(course, "Hors du fichier", LessonKind.EXERCISE);

        ImportResult result = service.importMarkdown(course, "## mettre de côté\nNouveau texte.\n\n? Que fait `git stash` ?\n- Rien\n+ Il range, sans commit\n> Reformulé.\n\n## Une troisième\nTexte.");

        assertThat(result).isEqualTo(new ImportResult(1, 1, 1));
        assertThat(lessons.list(course)).extracting(Lesson::title).containsExactly("Mettre de côté", "Revenir en arrière", "Hors du fichier", "Une troisième");
        assertThat(questions.list(stash.id())).extracting(LessonQuestion::key).containsExactly(key);
        assertThat(questions.list(stash.id()).get(0).explanation()).isEqualTo("Reformulé.");
        LessonContent content = lessons.findContent(stash.id()).orElseThrow();
        assertThat(content.body()).startsWith("Nouveau texte.");
        assertThat(content.videoUrl()).isEqualTo("https://youtu.be/dQw4w9WgXcQ");
        assertThat(content.objective()).isEqualTo("Ranger");
    }

    @Test
    @DisplayName("one wrong lesson refuses the file and names it, and nothing is written")
    void refusesAtomically() {
        service.importMarkdown(course, FILE);

        assertThatThrownBy(() -> service.importMarkdown(course, "## Mettre de côté\nTexte changé.\n\n## Cassée\n? Sans bonne réponse ?\n- a\n- b\n> parce que"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Cassée").hasMessageContaining("bonne réponse");

        assertThat(lessons.list(course)).hasSize(2);
        assertThat(lessons.findContent(lessons.list(course).get(0).id()).orElseThrow().body()).startsWith("Le stash range");
    }

    @Test
    @DisplayName("a file that would take the course past its lesson limit is refused")
    void limit() {
        StringBuilder file = new StringBuilder();
        for (int number = 0; number <= Lesson.MAX_PER_COURSE; number++) file.append("## Leçon ").append(number).append("\nTexte\n\n");

        assertThatThrownBy(() -> service.importMarkdown(course, file.toString())).isInstanceOf(BadRequestException.class).hasMessageContaining("leçons au plus");
        assertThat(lessons.list(course)).isEmpty();
    }

    @Test
    @DisplayName("exporting writes each lesson with its questions in full, and the file imports back unchanged")
    void exportsAndRoundTrips() {
        service.importMarkdown(course, FILE);

        String exported = service.requireMarkdown(course);

        assertThat(exported).startsWith("# Git").contains("## Mettre de côté").contains(":::question ").contains("(x) Il range").contains("## Revenir en arrière");
        ImportResult again = service.importMarkdown(course, exported);
        assertThat(again).isEqualTo(new ImportResult(0, 2, 1));
        assertThat(service.requireMarkdown(course)).isEqualTo(exported);
    }

    @Test
    @DisplayName("an unknown course is not found")
    void unknownCourse() {
        assertThatThrownBy(() -> service.requireMarkdown(99L)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.importMarkdown(99L, FILE)).isInstanceOf(NotFoundException.class);
    }
}
