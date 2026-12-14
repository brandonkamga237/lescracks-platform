package com.brandonkamga.lescracks.storage.api;

import com.brandonkamga.lescracks.shared.security.KeycloakRoleConverter;
import com.brandonkamga.lescracks.shared.security.SecurityConfig;
import com.brandonkamga.lescracks.shared.security.SecurityErrorWriter;
import com.brandonkamga.lescracks.account.infra.security.LastSeenFilterConfig;
import com.brandonkamga.lescracks.account.infra.persistence.JdbcLastSeen;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;
import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** With the security chain on: it is what stamps "no-store" on a response that says nothing. */
@WebMvcTest(FilesController.class)
@Import({SecurityConfig.class, KeycloakRoleConverter.class, SecurityErrorWriter.class, LastSeenFilterConfig.class})
class FilesControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private StorageService storage;
    @MockitoBean private JdbcLastSeen lastSeen;

    @Test
    @DisplayName("a stored file is cached for good: its key is never given to other bytes")
    void storedFileIsCachedForGood() throws Exception {
        byte[] bytes = {1, 2, 3};
        when(storage.read("cover.png")).thenReturn(Optional.of(
                new StorageService.StoredObject(new ByteArrayInputStream(bytes), "image/png", bytes.length)));

        mockMvc.perform(get("/api/files/cover.png"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"));
    }

    @Test
    @DisplayName("a missing file is not cached, so it can appear later")
    void missingFileIsNotCached() throws Exception {
        when(storage.read("gone.png")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/files/gone.png"))
                .andExpect(status().isNotFound())
                .andExpect(header().string("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate"));
    }
}
