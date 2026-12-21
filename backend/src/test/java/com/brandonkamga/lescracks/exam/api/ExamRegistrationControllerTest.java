package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamRegistrationService;
import com.brandonkamga.lescracks.exam.application.RegistrationView;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExamRegistrationController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExamRegistrationControllerTest {

    private static final TestingAuthenticationToken AWA = new TestingAuthenticationToken("awa@example.com", "n/a");
    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamRegistrationService registrations;

    private static RegistrationView view(RegistrationStatus status) {
        return new RegistrationView("linux", "Linux", status, NOW, null);
    }

    @Test
    @DisplayName("signing up answers 201 with the pending signup")
    void register() throws Exception {
        when(registrations.register("linux", "awa@example.com")).thenReturn(view(RegistrationStatus.PENDING));

        mockMvc.perform(post("/api/exams/linux/registration").principal(AWA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.examTitle").value("Linux"));
    }

    @Test
    @DisplayName("a refusal of the service answers 400 with its message")
    void refused() throws Exception {
        when(registrations.register("linux", "awa@example.com")).thenThrow(new BadRequestException("Vérifie ton adresse e-mail pour t’inscrire à un examen."));

        mockMvc.perform(post("/api/exams/linux/registration").principal(AWA)).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("reading a signup answers 200, or 204 when the member never signed up")
    void read() throws Exception {
        when(registrations.findRegistration("linux", "awa@example.com")).thenReturn(Optional.of(view(RegistrationStatus.OPEN)));
        when(registrations.findRegistration("git", "awa@example.com")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/exams/linux/registration").principal(AWA)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("OPEN"));
        mockMvc.perform(get("/api/exams/git/registration").principal(AWA)).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("giving up answers 200 with the withdrawn signup")
    void withdraw() throws Exception {
        when(registrations.withdraw("linux", "awa@example.com")).thenReturn(view(RegistrationStatus.WITHDRAWN));

        mockMvc.perform(delete("/api/exams/linux/registration").principal(AWA)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("WITHDRAWN"));
        verify(registrations).withdraw("linux", "awa@example.com");
    }

    @Test
    @DisplayName("a member lists their signups")
    void mine() throws Exception {
        when(registrations.listMine("awa@example.com")).thenReturn(List.of(view(RegistrationStatus.PENDING)));

        mockMvc.perform(get("/api/exams/me/registrations").principal(AWA)).andExpect(status().isOk()).andExpect(jsonPath("$[0].examSlug").value("linux"));
    }
}
