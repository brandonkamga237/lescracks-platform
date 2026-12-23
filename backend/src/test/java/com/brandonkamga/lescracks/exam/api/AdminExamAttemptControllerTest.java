package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.AttemptLine;
import com.brandonkamga.lescracks.exam.application.AttemptReview;
import com.brandonkamga.lescracks.exam.application.ExamFilesService;
import com.brandonkamga.lescracks.exam.application.ExamGradingService;
import com.brandonkamga.lescracks.exam.application.ExamIncidentService;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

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
import java.util.Map;
import java.util.Set;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminExamAttemptController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminExamAttemptControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamGradingService grading;
    @MockitoBean private ExamIncidentService incidents;
    @MockitoBean private ExamFilesService files;

    private static ExamAttempt attempt() {
        return ExamAttempt.builder().id(4L).examId(1L).number(1).status(AttemptStatus.SUBMITTED).startedAt(NOW).deadlineAt(NOW.plusSeconds(3600))
                .submittedAt(NOW.plusSeconds(600)).submittedOnTime(true).aiUsed(false).build();
    }

    @Test
    @DisplayName("the list shows each attempt with its grading progress")
    void list() throws Exception {
        when(grading.listAttempts(1L)).thenReturn(List.of(new AttemptLine(attempt(), "Awa Ngono", "awa@example.com", 1, 2, null)));

        mockMvc.perform(get("/api/exams/admin/1/attempts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Awa Ngono"))
                .andExpect(jsonPath("$[0].graded").value(1))
                .andExpect(jsonPath("$[0].toGrade").value(2))
                .andExpect(jsonPath("$[0].result").doesNotExist());
    }

    @Test
    @DisplayName("an attempt shows the expected answers to the team, with the answer given and its grade")
    void attemptDetail() throws Exception {
        Block quiz = new Block("q1", BlockType.QUIZ, "Laquelle ?", 10, List.of("a", "b"), List.of(1), "", "", List.of(), false);
        ExamVersion version = ExamVersion.builder().id(9L).content(new ExamContent(List.of(new Step("Explorer", 0, List.of(quiz))))).build();
        AttemptReview review = new AttemptReview(attempt(), "Awa Ngono", "awa@example.com", version, Map.of("q1", "[1]"),
                Map.of("q1", new ExamGrade(4L, "q1", 10, GradeSource.AUTO, "", NOW)), Map.of(), Map.of(), List.of(), Set.of(), null);
        when(grading.requireAttempt(1L, 4L)).thenReturn(review);

        mockMvc.perform(get("/api/exams/admin/1/attempts/4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps[0].blocks[0].correct[0]").value(1))
                .andExpect(jsonPath("$.steps[0].blocks[0].answer[0]").value(1))
                .andExpect(jsonPath("$.steps[0].blocks[0].grade.points").value(10))
                .andExpect(jsonPath("$.steps[0].blocks[0].grade.source").value("AUTO"));
    }

    @Test
    @DisplayName("grading a question answers with the attempt as it stands, and bad points answer 400")
    void grade() throws Exception {
        Block written = new Block("w1", BlockType.WRITTEN, "Explique.", 30, List.of(), List.of(), "", "", List.of(), true);
        ExamVersion version = ExamVersion.builder().id(9L).content(new ExamContent(List.of(new Step("Explorer", 0, List.of(written))))).build();
        when(grading.requireAttempt(1L, 4L)).thenReturn(new AttemptReview(attempt(), "Awa", "awa@example.com", version, Map.of(), Map.of(), Map.of(), Map.of(), List.of("w1"), Set.of(), null));

        mockMvc.perform(put("/api/exams/admin/1/attempts/4/grades/w1").contentType(MediaType.APPLICATION_JSON).content("{\"points\":25,\"comment\":\"solide\"}"))
                .andExpect(status().isOk());
        verify(grading).grade(1L, 4L, "w1", 25, "solide");

        mockMvc.perform(put("/api/exams/admin/1/attempts/4/grades/w1").contentType(MediaType.APPLICATION_JSON).content("{\"points\":-1}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("publishing answers with the frozen result, and a pending question answers 409")
    void publish() throws Exception {
        when(grading.publish(1L, 4L)).thenReturn(new ExamResult(4L, 80, 100, 80, true, false, List.of(new StepResult("Explorer", 80, 100, true)), NOW, null));

        mockMvc.perform(post("/api/exams/admin/1/attempts/4/result"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.percent").value(80))
                .andExpect(jsonPath("$.passed").value(true));

        when(grading.publish(1L, 5L)).thenThrow(new ConflictException("Il reste des questions à noter avant de publier le résultat."));
        mockMvc.perform(post("/api/exams/admin/1/attempts/5/result")).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("cancelling an attempt or withdrawing a question answers with the attempt as it stands")
    void incidents() throws Exception {
        Block written = new Block("w1", BlockType.WRITTEN, "Explique.", 0, List.of(), List.of(), "", "", List.of(), true);
        ExamVersion version = ExamVersion.builder().id(9L).content(new ExamContent(List.of(new Step("Explorer", 0, List.of(written))))).build();
        when(grading.requireAttempt(1L, 4L)).thenReturn(new AttemptReview(attempt(), "Awa", "awa@example.com", version, Map.of(), Map.of(), Map.of(), Map.of(), List.of(), Set.of("w1"), null));

        mockMvc.perform(post("/api/exams/admin/1/attempts/4/questions/w1/withdraw"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps[0].blocks[0].withdrawn").value(true));
        verify(incidents).withdrawQuestion(1L, 4L, "w1");

        mockMvc.perform(post("/api/exams/admin/1/attempts/4/cancel")).andExpect(status().isOk());
        verify(incidents).cancelAttempt(1L, 4L);
    }
}
