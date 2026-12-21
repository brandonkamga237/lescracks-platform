package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.application.ExamAccessService;
import com.brandonkamga.lescracks.exam.application.RegistrationLine;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminExamRegistrationController.class)
@AutoConfigureMockMvc(addFilters = false)
class AdminExamRegistrationControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ExamAccessService access;

    private static RegistrationLine line(RegistrationStatus status) {
        ExamRegistration registration = ExamRegistration.builder().id(3L).examId(4L).accountId(7L).status(status).createdAt(NOW).build();
        return new RegistrationLine(registration, "Awa Ngono", "awa@example.com", "101");
    }

    @Test
    @DisplayName("the team lists the signups of an exam with who asked")
    void list() throws Exception {
        when(access.listRegistrations(4L)).thenReturn(List.of(line(RegistrationStatus.PENDING)));

        mockMvc.perform(get("/api/exams/admin/4/registrations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Awa Ngono"))
                .andExpect(jsonPath("$[0].email").value("awa@example.com"))
                .andExpect(jsonPath("$[0].status").value("PENDING"));
    }

    @Test
    @DisplayName("opening an access answers 200 with the signup and its variant")
    void open() throws Exception {
        when(access.openAccess(4L, 3L)).thenReturn(line(RegistrationStatus.OPEN));

        mockMvc.perform(post("/api/exams/admin/4/registrations/3/open")).andExpect(status().isOk()).andExpect(jsonPath("$.variant").value("101"));
    }

    @Test
    @DisplayName("an access that cannot open answers 409")
    void conflict() throws Exception {
        when(access.openAccess(4L, 3L)).thenThrow(new ConflictException("Il ne reste aucune variante pour ce candidat : ajoute-en une avant d’ouvrir l’accès."));

        mockMvc.perform(post("/api/exams/admin/4/registrations/3/open")).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("refusing answers 200 with the refused signup")
    void refuse() throws Exception {
        when(access.refuse(4L, 3L)).thenReturn(line(RegistrationStatus.REFUSED));

        mockMvc.perform(post("/api/exams/admin/4/registrations/3/refuse")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REFUSED"));
    }
}
