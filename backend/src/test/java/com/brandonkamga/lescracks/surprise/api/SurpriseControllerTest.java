package com.brandonkamga.lescracks.surprise.api;

import com.brandonkamga.lescracks.account.infra.persistence.JdbcLastSeen;
import com.brandonkamga.lescracks.account.infra.security.LastSeenFilterConfig;
import com.brandonkamga.lescracks.shared.exception.ForbiddenException;
import com.brandonkamga.lescracks.shared.security.KeycloakRoleConverter;
import com.brandonkamga.lescracks.shared.security.SecurityConfig;
import com.brandonkamga.lescracks.shared.security.SecurityErrorWriter;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.surprise.application.EventStatus;
import com.brandonkamga.lescracks.surprise.application.ItemFile;
import com.brandonkamga.lescracks.surprise.application.SurprisePreparationService;
import com.brandonkamga.lescracks.surprise.application.SurpriseService;
import com.brandonkamga.lescracks.surprise.domain.model.Phase;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({SurpriseController.class, AdminSurpriseController.class})
@Import({SecurityConfig.class, KeycloakRoleConverter.class, SecurityErrorWriter.class, LastSeenFilterConfig.class})
class SurpriseControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private SurpriseService surprise;
    @MockitoBean private SurprisePreparationService preparation;
    @MockitoBean private JdbcLastSeen lastSeen;

    @Test
    @DisplayName("anyone may ask where the event stands, and learns nothing but the hours")
    void eventStatus() throws Exception {
        Instant now = Instant.parse("2026-12-24T10:00:00Z");
        when(surprise.status()).thenReturn(new EventStatus(Phase.BEFORE, now, now.plusSeconds(60), now.plusSeconds(120)));

        mockMvc.perform(get("/api/surprise"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phase").value("BEFORE"))
                .andExpect(jsonPath("$.now").value("2026-12-24T10:00:00Z"))
                .andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    @DisplayName("a member who comes too early is refused")
    @WithMockUser(roles = "USER")
    void tooEarly() throws Exception {
        when(surprise.collection()).thenThrow(new ForbiddenException("Ce n'est pas encore l'heure."));

        mockMvc.perform(get("/api/surprise/collection")).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("without a session, neither the collection nor a pass is given")
    void membersOnly() throws Exception {
        for (String path : List.of("collection", "pass")) {
            mockMvc.perform(get("/api/surprise/" + path)).andExpect(status().isUnauthorized());
        }
        verifyNoInteractions(surprise);
    }

    @Test
    @DisplayName("a member gets the collection and a pass")
    @WithMockUser(roles = "USER")
    void member() throws Exception {
        when(surprise.collection()).thenReturn(List.of());
        when(surprise.pass()).thenReturn("abc");

        mockMvc.perform(get("/api/surprise/collection")).andExpect(status().isOk());
        mockMvc.perform(get("/api/surprise/pass")).andExpect(status().isOk()).andExpect(jsonPath("$.pass").value("abc"));
    }

    @Test
    @DisplayName("a file comes as an attachment nobody caches, and is counted")
    void file() throws Exception {
        when(surprise.file(3L, "abc")).thenReturn(new ItemFile("Réseau.pdf", "application/pdf",
                new StorageService.StoredObject(new ByteArrayInputStream(new byte[]{1, 2}), "application/pdf", 2)));

        mockMvc.perform(get("/api/surprise/items/3/file").param("pass", "abc"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "private, no-store"))
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(header().longValue("Content-Length", 2))
                .andExpect(content().bytes(new byte[]{1, 2}));
        verify(surprise).countDownload(List.of(3L));
    }

    @Test
    @DisplayName("the preparation is closed to a visitor and to a member")
    @WithMockUser(roles = "USER")
    void adminOnly() throws Exception {
        for (String path : List.of("items", "collection", "archive", "broken", "items/1/file", "items/1/cover")) {
            mockMvc.perform(get("/api/surprise/admin/" + path)).andExpect(status().isForbidden());
        }
        mockMvc.perform(delete("/api/surprise/admin/items/1")).andExpect(status().isForbidden());
        verifyNoInteractions(preparation);
    }

    @Test
    @DisplayName("without a session, the preparation asks to sign in")
    void anonymous() throws Exception {
        mockMvc.perform(get("/api/surprise/admin/items")).andExpect(status().isUnauthorized());
        verifyNoInteractions(preparation);
    }

    @Test
    @DisplayName("an admin sees the preparation")
    @WithMockUser(roles = "ADMIN")
    void admin() throws Exception {
        when(preparation.list()).thenReturn(List.of());
        mockMvc.perform(get("/api/surprise/admin/items")).andExpect(status().isOk());
    }
}
