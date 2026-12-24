package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamAuthoringService;
import com.brandonkamga.lescracks.exam.application.ExamDetail;
import com.brandonkamga.lescracks.exam.application.ExamDraft;
import com.brandonkamga.lescracks.exam.application.ExamRemovalService;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminExamController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminExamControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamAuthoringService exams;
    @MockitoBean private ExamRemovalService removal;

    private static ExamDetail detail() {
        Instant now = Instant.parse("2026-12-17T10:00:00Z");
        Exam exam = Exam.builder().id(4L).slug("linux").title("Linux").updatedAt(now).build();
        return new ExamDetail(exam, ExamVersion.draft(4L, 1, now), null);
    }

    private static final String BODY = """
            {"title":"Linux",
             "presentation":{"summary":"Résumé","skills":["Trier"],"prerequisites":"","references":"","environment":"","setupCheck":""},
             "rules":{"durationMinutes":180,"passPercent":70,"distinctionPercent":85,"resultDelayDays":7},
             "steps":[{"title":"Explorer","minimumPoints":0,"blocks":[
               {"id":"a","type":"CODE","prompt":"Écris.","points":10,"options":[],"correct":[],"answerKey":"",
                "language":"python","files":[{"name":"main.py","content":"pass"}],"pasteBlocked":false}]}]}""";

    @Test
    @DisplayName("creating answers 201 with the empty draft")
    void create() throws Exception {
        when(exams.create("Linux")).thenReturn(detail());

        mockMvc.perform(post("/api/exams/admin").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Linux\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(4))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.rules.passPercent").value(70));
    }

    @Test
    @DisplayName("a cover must be a picture uploaded to the platform")
    void foreignCover() throws Exception {
        String body = BODY.replace("\"setupCheck\":\"\"", "\"setupCheck\":\"\",\"cover\":\"https://example.com/a.png\"");

        mockMvc.perform(put("/api/exams/admin/4").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(exams);
    }

    @Test
    @DisplayName("saving hands the whole editor to the use case")
    void save() throws Exception {
        when(exams.save(eq(4L), org.mockito.ArgumentMatchers.any())).thenReturn(detail());

        mockMvc.perform(put("/api/exams/admin/4").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk());

        ArgumentCaptor<ExamDraft> draft = ArgumentCaptor.forClass(ExamDraft.class);
        verify(exams).save(eq(4L), draft.capture());
        var block = draft.getValue().content().steps().get(0).blocks().get(0);
        assertThat(block.type()).isEqualTo(BlockType.CODE);
        assertThat(block.files().get(0).name()).isEqualTo("main.py");
        assertThat(draft.getValue().presentation().skills()).containsExactly("Trier");
    }

    @Test
    @DisplayName("a title is required, and nothing is called without it")
    void titleRequired() throws Exception {
        mockMvc.perform(post("/api/exams/admin").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(exams);
    }

    @Test
    @DisplayName("what stops a publication reaches the editor as a 400 with every reason")
    void publicationRefused() throws Exception {
        when(exams.publish(4L)).thenThrow(new BadRequestException("Une étape est vide.\nAucune compétence."));

        mockMvc.perform(post("/api/exams/admin/4/publish"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Une étape est vide.\nAucune compétence."));
    }

    @Test
    @DisplayName("deleting an exam answers 204")
    void delete() throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/exams/admin/4")).andExpect(status().isNoContent());

        verify(removal).remove(4L);
    }

    @Test
    @DisplayName("filing an exam answers 200 with its theme and tags")
    void classify() throws Exception {
        Instant now = Instant.parse("2026-12-17T10:00:00Z");
        Exam exam = Exam.builder().id(4L).slug("linux").title("Linux").categoryId(7L).tagIds(new java.util.HashSet<>(java.util.Set.of(3L, 4L))).updatedAt(now).build();
        when(exams.classify(4L, 7L, java.util.List.of(3L, 4L))).thenReturn(new ExamDetail(exam, ExamVersion.draft(4L, 1, now), null));

        mockMvc.perform(put("/api/exams/admin/4/classification").contentType(MediaType.APPLICATION_JSON).content("{\"categoryId\":7,\"tagIds\":[3,4]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryId").value(7))
                .andExpect(jsonPath("$.tagIds[1]").value(4));
    }

    @Test
    @DisplayName("filing an exam without a list of tags answers 400")
    void classifyNeedsTags() throws Exception {
        mockMvc.perform(put("/api/exams/admin/4/classification").contentType(MediaType.APPLICATION_JSON).content("{\"categoryId\":7}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(exams);
    }
}
