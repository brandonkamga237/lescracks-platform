package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.application.QuestionReportingService;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.security.Principal;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(QuestionReportController.class)
@AutoConfigureMockMvc(addFilters = false)
class QuestionReportControllerTest {

    private static final Principal AWA = () -> "awa@example.com";

    @Autowired private MockMvc mockMvc;
    @MockitoBean private QuestionReportingService reporting;

    @Test
    @DisplayName("a report, with or without a reason, is passed on as the signed-in member's")
    void reports() throws Exception {
        mockMvc.perform(post("/api/courses/questions/9/report").principal(AWA).contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"Ambiguë\"}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/courses/questions/9/report").principal(AWA)).andExpect(status().isNoContent());

        verify(reporting).report("awa@example.com", 9L, "Ambiguë");
        verify(reporting).report("awa@example.com", 9L, null);
    }

    @Test
    @DisplayName("a reason over 500 characters is refused before it reaches the service")
    void refusesALongReason() throws Exception {
        mockMvc.perform(post("/api/courses/questions/9/report").principal(AWA).contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"" + "x".repeat(501) + "\"}")).andExpect(status().isBadRequest());

        verify(reporting, never()).report(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }
}
