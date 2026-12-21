package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.AnswerResult;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.course.application.LessonReading;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CourseController.class)
@AutoConfigureMockMvc(addFilters = false)
class CourseControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private CourseReadingService reading;

    private static LessonReading lesson() {
        Course course = Course.builder().id(1L).slug("git").title("Git").build();
        LessonQuestion question = new LessonQuestion(9L, 5L, "stash1", 0, QuestionForm.SINGLE, "Que fait `git stash` ?",
                List.of(new QuestionOption("Rien", false), new QuestionOption("Il range", true)), "Le travail n’est pas perdu.");
        return new LessonReading(course, new Lesson(5L, 1L, "stash", 1, LessonKind.READING, "Mettre de côté", NOW, NOW),
                new LessonContent(5L, null, "", "Texte\n\n::question[stash1]"), List.of(question), Set.of(9L), false,
                new Lesson(4L, 1L, "intro", 0, LessonKind.VIDEO, "Introduction", NOW, NOW), null);
    }

    @Test
    @DisplayName("a lesson answers its text with references, its questions' statements and options, and never which option is right or why")
    void lessonLeavesTheAnswersOut() throws Exception {
        when(reading.requireLesson("git", "stash", null)).thenReturn(lesson());

        String json = mockMvc.perform(get("/api/courses/git/lessons/stash"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.body").value("Texte\n\n::question[stash1]"))
                .andExpect(jsonPath("$.questions[0].id").value(9))
                .andExpect(jsonPath("$.questions[0].options[1]").value("Il range"))
                .andExpect(jsonPath("$.questions[0].solved").value(true))
                .andExpect(jsonPath("$.previous.slug").value("intro"))
                .andReturn().getResponse().getContentAsString();

        assertThat(json).doesNotContain("correct").doesNotContain("explanation").doesNotContain("Le travail n’est pas perdu");
    }

    @Test
    @DisplayName("a try sends the ticked positions and the try number, and answers whether it was right and what to show")
    void answers() throws Exception {
        when(reading.answer(any(), any(), eq(2), any())).thenReturn(new AnswerResult(false, true, Set.of(1), "Le travail n’est pas perdu."));

        mockMvc.perform(post("/api/courses/questions/9/answer").contentType(MediaType.APPLICATION_JSON).content("{\"choices\":[0],\"attempt\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.revealed").value(true))
                .andExpect(jsonPath("$.rightChoices[0]").value(1))
                .andExpect(jsonPath("$.explanation").value("Le travail n’est pas perdu."));
        verify(reading).answer(9L, List.of(0), 2, null);
    }

    @Test
    @DisplayName("a try with no choice or a first try numbered 0 is refused")
    void refusesBadTries() throws Exception {
        mockMvc.perform(post("/api/courses/questions/9/answer").contentType(MediaType.APPLICATION_JSON).content("{\"choices\":[],\"attempt\":1}")).andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/courses/questions/9/answer").contentType(MediaType.APPLICATION_JSON).content("{\"choices\":[1],\"attempt\":0}")).andExpect(status().isBadRequest());
    }
}
