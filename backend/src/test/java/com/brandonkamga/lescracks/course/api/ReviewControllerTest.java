package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.AnswerResult;
import com.brandonkamga.lescracks.course.application.CourseReviewService;
import com.brandonkamga.lescracks.course.application.ReviewSession;
import com.brandonkamga.lescracks.course.domain.model.DueRef;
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

import java.security.Principal;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ReviewController.class)
@AutoConfigureMockMvc(addFilters = false)
class ReviewControllerTest {

    private static final Principal AWA = () -> "awa@example.com";

    @Autowired private MockMvc mockMvc;

    @MockitoBean private CourseReviewService review;

    @Test
    @DisplayName("the review answers how many questions are due, and the first ones with where they were met, never a right answer")
    void session() throws Exception {
        LessonQuestion question = new LessonQuestion(9L, 5L, "stash1", 0, QuestionForm.SINGLE, "Que fait `git stash` ?",
                List.of(new QuestionOption("Rien", false), new QuestionOption("Il range", true)), "Le travail n’est pas perdu.");
        when(review.requireSession("awa@example.com")).thenReturn(new ReviewSession(14, List.of(new ReviewSession.Item(question,
                new DueRef(9L, "git", "Git, les bases", "stash", "Mettre de côté", 2)))));

        String json = mockMvc.perform(get("/api/me/review").principal(AWA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.due").value(14))
                .andExpect(jsonPath("$.questions[0].id").value(9))
                .andExpect(jsonPath("$.questions[0].lessonTitle").value("Mettre de côté"))
                .andExpect(jsonPath("$.questions[0].options[1]").value("Il range"))
                .andReturn().getResponse().getContentAsString();

        assertThat(json).doesNotContain("correct").doesNotContain("explanation").doesNotContain("Le travail n’est pas perdu");
    }

    @Test
    @DisplayName("an answer in the review goes to the service with the member and answers what to show")
    void answers() throws Exception {
        when(review.answer("awa@example.com", 9L, List.of(1), 1)).thenReturn(new AnswerResult(true, true, Set.of(1), "Le travail n’est pas perdu."));

        mockMvc.perform(post("/api/me/review/questions/9/answer").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"choices\":[1],\"attempt\":1}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.correct").value(true)).andExpect(jsonPath("$.rightChoices[0]").value(1));
        verify(review).answer("awa@example.com", 9L, List.of(1), 1);
    }
}
