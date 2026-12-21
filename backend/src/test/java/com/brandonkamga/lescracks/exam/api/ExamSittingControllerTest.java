package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamFilesService;
import com.brandonkamga.lescracks.exam.application.ExamSittingService;
import com.brandonkamga.lescracks.exam.application.Sitting;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExamSittingController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExamSittingControllerTest {

    private static final TestingAuthenticationToken AWA = new TestingAuthenticationToken("awa@example.com", "n/a");
    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamSittingService sittings;
    @MockitoBean private ExamFilesService files;

    private static Sitting sitting() {
        Block quiz = new Block("q1", BlockType.QUIZ, "Laquelle ?", 5, List.of("a", "b"), List.of(1), "secret", "", List.of(), false);
        Block deposit = new Block("d1", BlockType.DEPOSIT, "Dépose.", 5, List.of(), List.of(), "", "", List.of(), false);
        ExamVersion version = ExamVersion.builder().id(9L).number(1).content(new ExamContent(List.of(new Step("Explorer", 0, List.of(quiz, deposit))))).build();
        ExamAttempt attempt = ExamAttempt.builder().id(4L).startedAt(NOW).deadlineAt(NOW.plusSeconds(3600)).build();
        return new Sitting("linux", "Linux", attempt, version, Map.of("q1", "[1]", "d1", "{\"key\":\"private-key\",\"name\":\"rendu.zip\",\"size\":2}"), null, null, null);
    }

    @Test
    @DisplayName("the sitting shows the questions without their expected answers, and a deposit without where it is kept")
    void sittingHidesTheAnswers() throws Exception {
        when(sittings.findSitting("linux", "awa@example.com")).thenReturn(Optional.of(sitting()));

        mockMvc.perform(get("/api/exams/linux/sitting").principal(AWA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps[0].blocks[0].correct").isEmpty())
                .andExpect(jsonPath("$.steps[0].blocks[0].answerKey").value(""))
                .andExpect(jsonPath("$.steps[0].blocks[0].multiple").value(false))
                .andExpect(jsonPath("$.answers.q1[0]").value(1))
                .andExpect(jsonPath("$.answers.d1.name").value("rendu.zip"))
                .andExpect(jsonPath("$.answers.d1.key").doesNotExist())
                .andExpect(jsonPath("$.deadlineAt").exists())
                .andExpect(jsonPath("$.serverNow").exists());
    }

    @Test
    @DisplayName("no attempt yet answers 204")
    void none() throws Exception {
        when(sittings.findSitting("linux", "awa@example.com")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/exams/linux/sitting").principal(AWA)).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("starting answers 201 with the sitting")
    void start() throws Exception {
        when(sittings.start("linux", "awa@example.com")).thenReturn(sitting());

        mockMvc.perform(post("/api/exams/linux/sitting").principal(AWA)).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("an answer is kept as the JSON it was sent, and null clears it")
    void answer() throws Exception {
        mockMvc.perform(put("/api/exams/linux/sitting/answers/q1").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"answer\":[0,2]}"))
                .andExpect(status().isNoContent());
        verify(sittings).answer("linux", "awa@example.com", "q1", "[0,2]");

        mockMvc.perform(put("/api/exams/linux/sitting/answers/q1").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"answer\":null}"))
                .andExpect(status().isNoContent());
        verify(sittings).answer("linux", "awa@example.com", "q1", null);
    }

    @Test
    @DisplayName("an answer after the time is up answers 409")
    void late() throws Exception {
        org.mockito.Mockito.doThrow(new ConflictException("Le temps est écoulé")).when(sittings).answer(any(), any(), any(), any());

        mockMvc.perform(put("/api/exams/linux/sitting/answers/q1").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"x\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("a signal needs a known kind")
    void signal() throws Exception {
        mockMvc.perform(post("/api/exams/linux/sitting/signals").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"kind\":\"TAB_LEFT\"}"))
                .andExpect(status().isNoContent());
        verify(sittings).signal("linux", "awa@example.com", SignalKind.TAB_LEFT);

        mockMvc.perform(post("/api/exams/linux/sitting/signals").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("sending needs the declaration about the AI")
    void submit() throws Exception {
        when(sittings.submit("linux", "awa@example.com", true, "pour un script")).thenReturn(sitting());

        mockMvc.perform(post("/api/exams/linux/sitting/submission").principal(AWA).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"aiUsed\":true,\"aiNote\":\"pour un script\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/exams/linux/sitting/submission").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("a deposit goes through the files service")
    void deposit() throws Exception {
        mockMvc.perform(multipart("/api/exams/linux/sitting/deposits/d1").file(new MockMultipartFile("file", "rendu.zip", "application/zip", "zip".getBytes())).principal(AWA))
                .andExpect(status().isNoContent());
        verify(files).deposit(org.mockito.ArgumentMatchers.eq("linux"), org.mockito.ArgumentMatchers.eq("awa@example.com"),
                org.mockito.ArgumentMatchers.eq("d1"), any());
    }

    @Test
    @DisplayName("a published result is shown with its steps, and asking for a review answers with it")
    void result() throws Exception {
        Sitting base = sitting();
        ExamResult result = new ExamResult(4L, 20, 30, 67, false, false, List.of(new StepResult("Explorer", 20, 30, false)), NOW, NOW.plusSeconds(60));
        Sitting published = new Sitting(base.examSlug(), base.examTitle(), base.attempt(), base.version(), base.answers(), null, result, NOW.plusSeconds(86400));
        when(sittings.requestReview("linux", "awa@example.com")).thenReturn(published);

        mockMvc.perform(post("/api/exams/linux/sitting/review").principal(AWA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.percent").value(67))
                .andExpect(jsonPath("$.result.passed").value(false))
                .andExpect(jsonPath("$.result.steps[0].acquired").value(false))
                .andExpect(jsonPath("$.result.reviewRequestedAt").exists())
                .andExpect(jsonPath("$.nextAttemptAt").exists());
    }
}
