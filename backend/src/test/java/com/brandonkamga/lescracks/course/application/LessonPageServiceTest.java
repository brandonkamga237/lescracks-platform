package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.application.InMemoryCourses.Lessons;
import com.brandonkamga.lescracks.course.application.InMemoryCourses.Questions;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonPageServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final String QUESTION = """
            :::question stash1
            Que fait `git stash` ?

            ( ) Supprime les modifications
            (x) Les met de côté
            > Le travail n’est pas perdu.
            :::""";

    private final Lessons lessons = new Lessons();
    private final Questions questions = new Questions();
    private LessonPageService service;
    private Lesson lesson;

    @BeforeEach
    void setUp() {
        service = new LessonPageServiceImpl(lessons, questions, Clock.fixed(NOW, ZoneOffset.UTC));
        lesson = lessons.save(Lesson.create(1L, "stash", "Mettre de côté", LessonKind.VIDEO, 0, NOW));
    }

    @Test
    @DisplayName("saving a page stores its text with only a reference to each question, and the question apart")
    void splits() {
        service.savePage(1L, lesson.id(), new LessonPageDraft("https://youtu.be/dQw4w9WgXcQ", " Ranger ", "Avant\n\n" + QUESTION + "\n\nAprès"));

        LessonContent stored = lessons.findContent(lesson.id()).orElseThrow();
        assertThat(stored.body()).isEqualTo("Avant\n\n::question[stash1]\n\nAprès");
        assertThat(stored.videoUrl()).isEqualTo("https://youtu.be/dQw4w9WgXcQ");
        assertThat(stored.objective()).isEqualTo("Ranger");
        assertThat(questions.list(lesson.id())).extracting(LessonQuestion::key).containsExactly("stash1");
    }

    @Test
    @DisplayName("opening the page gives the questions back in place, as they were written")
    void joins() {
        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", "Avant\n\n" + QUESTION + "\n\nAprès"));

        LessonPage page = service.requirePage(1L, lesson.id());

        assertThat(page.content().body()).isEqualTo("Avant\n\n" + QUESTION + "\n\nAprès");
        assertThat(page.lesson().title()).isEqualTo("Mettre de côté");
    }

    @Test
    @DisplayName("rewording a question keeps it, and taking its block out removes it")
    void keepsAndRemoves() {
        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", QUESTION));
        Long id = questions.list(lesson.id()).get(0).id();

        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", QUESTION.replace("Que fait `git stash` ?", "À quoi sert `git stash` ?")));
        assertThat(questions.list(lesson.id())).extracting(LessonQuestion::id).containsExactly(id);
        assertThat(questions.list(lesson.id()).get(0).stem()).isEqualTo("À quoi sert `git stash` ?");

        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", "Plus de question."));
        assertThat(questions.list(lesson.id())).isEmpty();
    }

    @Test
    @DisplayName("a page with a bad question or video address changes nothing")
    void refuses() {
        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", "Texte d’origine"));

        assertThatThrownBy(() -> service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", ":::question a\nQ ?\n(x) a\n( ) b\n:::")))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Explique");
        assertThatThrownBy(() -> service.savePage(1L, lesson.id(), new LessonPageDraft("javascript:alert(1)", "", "x"))).isInstanceOf(BadRequestException.class);

        assertThat(lessons.findContent(lesson.id()).orElseThrow().body()).isEqualTo("Texte d’origine");
    }

    @Test
    @DisplayName("a lesson of another course is not found")
    void otherCourse() {
        assertThatThrownBy(() -> service.requirePage(2L, lesson.id())).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.savePage(2L, lesson.id(), new LessonPageDraft(null, "", ""))).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("pasted questions are added after the text; one already known by its statement is rewritten in place")
    void addsPastedQuestions() {
        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", "Avant\n\n" + QUESTION));
        Long known = questions.list(lesson.id()).get(0).id();

        LessonPage page = service.addToPage(1L, lesson.id(), "Une note.\n\n? Que fait `git stash` ?\n- Rien\n+ Il range\n> Reformulé.\n\n? Nouvelle ?\n- non\n+ oui\n> Parce que.");

        assertThat(questions.list(lesson.id())).extracting(LessonQuestion::stem).containsExactly("Que fait `git stash` ?", "Nouvelle ?");
        assertThat(questions.list(lesson.id()).get(0).id()).isEqualTo(known);
        assertThat(questions.list(lesson.id()).get(0).explanation()).isEqualTo("Reformulé.");
        assertThat(questions.list(lesson.id())).extracting(LessonQuestion::position).containsExactly(0, 1);
        assertThat(lessons.findContent(lesson.id()).orElseThrow().body()).isEqualTo("Avant\n\n::question[stash1]\n\nUne note.\n\n::question[" + questions.list(lesson.id()).get(1).key() + "]");
        assertThat(page.content().body()).contains("Reformulé.").contains("Une note.");
    }

    @Test
    @DisplayName("a pasted question that breaks a rule adds nothing")
    void refusesPastedQuestions() {
        service.savePage(1L, lesson.id(), new LessonPageDraft(null, "", "Texte d’origine"));

        assertThatThrownBy(() -> service.addToPage(1L, lesson.id(), "? Sans bonne réponse ?\n- a\n- b\n> pourquoi")).isInstanceOf(BadRequestException.class);

        assertThat(lessons.findContent(lesson.id()).orElseThrow().body()).isEqualTo("Texte d’origine");
        assertThat(questions.list(lesson.id())).isEmpty();
    }
}
