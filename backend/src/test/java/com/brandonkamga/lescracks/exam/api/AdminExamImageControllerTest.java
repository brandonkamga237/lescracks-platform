package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamImageService;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminExamImageController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminExamImageControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamImageService images;

    @Test
    @DisplayName("sending a picture answers 201 with its key")
    void add() throws Exception {
        when(images.add(any())).thenReturn("k.png");

        mockMvc.perform(multipart("/api/exams/admin/images")
                        .file(new MockMultipartFile("image", "a.png", "image/png", new byte[]{1, 2})))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.key").value("k.png"));

        ArgumentCaptor<Upload> upload = ArgumentCaptor.forClass(Upload.class);
        verify(images).add(upload.capture());
        assertThat(upload.getValue().content()).containsExactly(1, 2);
    }

    @Test
    @DisplayName("a picture is served to be kept by one browser only")
    void download() throws Exception {
        when(images.require("k.png"))
                .thenReturn(new StorageService.StoredObject(new ByteArrayInputStream(new byte[]{7}), "image/png", 1));

        mockMvc.perform(get("/api/exams/admin/images/k.png"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "private, max-age=86400"))
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(new byte[]{7}));
    }
}
