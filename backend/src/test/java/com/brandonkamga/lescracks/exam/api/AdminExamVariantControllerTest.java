package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamVariantService;
import com.brandonkamga.lescracks.exam.application.VariantsOverview;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminExamVariantController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminExamVariantControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamVariantService variants;

    private static ExamVariant variant() {
        return new ExamVariant(7L, 4L, "101", "k", "boutique-101.tar.gz", 3L, Map.of("commit_bug", "a1b2c3d4e5"), Instant.parse("2026-12-18T10:00:00Z"));
    }

    @Test
    @DisplayName("the overview lists the expected keys and what each variant lacks")
    void overview() throws Exception {
        when(variants.overview(4L)).thenReturn(new VariantsOverview(List.of(variant()), new TreeSet<>(Set.of("arbre_final", "commit_bug")), true));

        mockMvc.perform(get("/api/exams/admin/4/variants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.needsFile").value(true))
                .andExpect(jsonPath("$.expectedKeys[0]").value("arbre_final"))
                .andExpect(jsonPath("$.variants[0].label").value("101"))
                .andExpect(jsonPath("$.variants[0].missingKeys[0]").value("arbre_final"));
    }

    @Test
    @DisplayName("sending a variant answers 201 and hands the file and the answers to the use case")
    void add() throws Exception {
        when(variants.add(eq(4L), eq("101"), any(), eq(Map.of("commit_bug", "a1b2c3d4e5")))).thenReturn(variant());

        mockMvc.perform(multipart("/api/exams/admin/4/variants")
                        .file(new MockMultipartFile("file", "boutique-101.tar.gz", "application/gzip", new byte[]{1, 2, 3}))
                        .param("label", "101")
                        .param("answers", "{\"commit_bug\":\"a1b2c3d4e5\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.fileName").value("boutique-101.tar.gz"));
    }

    @Test
    @DisplayName("answers that are not a JSON object of texts are refused before the use case")
    void malformedAnswers() throws Exception {
        mockMvc.perform(multipart("/api/exams/admin/4/variants").param("label", "101").param("answers", "commit_bug=a1b2"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(variants);
    }

    @Test
    @DisplayName("removing answers 204")
    void remove() throws Exception {
        mockMvc.perform(delete("/api/exams/admin/4/variants/7")).andExpect(status().isNoContent());

        verify(variants).remove(4L, 7L);
    }

    @Test
    @DisplayName("the file comes as a private attachment")
    void file() throws Exception {
        when(variants.file(4L, 7L)).thenReturn(new ExamVariantService.VariantFile("boutique-101.tar.gz",
                new StorageService.StoredObject(new ByteArrayInputStream(new byte[]{1, 2, 3}), "application/octet-stream", 3)));

        mockMvc.perform(get("/api/exams/admin/4/variants/7/file"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "private, no-store"))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("boutique-101.tar.gz")))
                .andExpect(content().bytes(new byte[]{1, 2, 3}));
    }
}
