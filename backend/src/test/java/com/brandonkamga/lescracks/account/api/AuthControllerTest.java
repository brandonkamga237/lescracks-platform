package com.brandonkamga.lescracks.account.api;

import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.account.application.AdminAuthService;
import com.brandonkamga.lescracks.account.application.Credentials;
import com.brandonkamga.lescracks.account.application.EmailVerificationService;
import com.brandonkamga.lescracks.account.application.PasswordResetService;
import com.brandonkamga.lescracks.account.application.SignInService;
import com.brandonkamga.lescracks.account.application.SignUpService;
import com.brandonkamga.lescracks.account.domain.model.Admin;
import com.brandonkamga.lescracks.account.infra.persistence.JdbcLastSeen;
import com.brandonkamga.lescracks.account.infra.security.LastSeenFilterConfig;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.security.KeycloakRoleConverter;
import com.brandonkamga.lescracks.shared.security.SecurityConfig;
import com.brandonkamga.lescracks.shared.security.SecurityErrorWriter;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, KeycloakRoleConverter.class, SecurityErrorWriter.class, LastSeenFilterConfig.class})
class AuthControllerTest {

    private static final Credentials ADMIN = new Credentials("root@example.com", "admin-secret");
    private static final Credentials MEMBER = new Credentials("awa@example.com", "member-secret");

    @Autowired private MockMvc mockMvc;

    @MockitoBean private SignUpService signUp;
    @MockitoBean private SignInService signIn;
    @MockitoBean private AdminAuthService adminAuth;
    @MockitoBean private EmailVerificationService verification;
    @MockitoBean private PasswordResetService passwordReset;
    @MockitoBean private JdbcLastSeen lastSeen;

    private ResultActions login(Credentials credentials, MockHttpSession session) throws Exception {
        return mockMvc.perform(post("/api/auth/login").session(session).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(credentials.email(), credentials.password())));
    }

    private MockHttpSession sessionOf(ResultActions login) {
        return (MockHttpSession) login.andReturn().getRequest().getSession(false);
    }

    private void everybodyExists() {
        when(adminAuth.authenticate(any())).thenReturn(Optional.empty());
        when(adminAuth.authenticate(ADMIN)).thenReturn(Optional.of(Admin.builder().id(1L).username(ADMIN.email()).build()));
        when(signIn.authenticate(any())).thenThrow(new BadRequestException("Email ou mot de passe incorrect."));
        doReturn(AccountSummary.builder().id(7L).email(MEMBER.email()).build()).when(signIn).authenticate(MEMBER);
    }

    @Test
    @DisplayName("an administrator signs in through the members' door and gets a working day in the back office")
    void adminSignsIn() throws Exception {
        everybodyExists();

        MockHttpSession session = sessionOf(login(ADMIN, new MockHttpSession())
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("ADMIN")));

        assertThat(session.getMaxInactiveInterval()).isEqualTo(12 * 3600);
        mockMvc.perform(get("/api/auth/session").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(ADMIN.email()))
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    @DisplayName("a member signs in without any right on the back office")
    void memberSignsIn() throws Exception {
        everybodyExists();

        MockHttpSession session = sessionOf(login(MEMBER, new MockHttpSession())
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("MEMBER")));

        mockMvc.perform(get("/api/auth/session").session(session)).andExpect(jsonPath("$.role").value("MEMBER"));
        mockMvc.perform(get("/api/admin/admins").session(session)).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("signing in as a member on an administrator's session leaves nothing of it")
    void rightsDoNotOutliveTheSession() throws Exception {
        everybodyExists();
        MockHttpSession admin = sessionOf(login(ADMIN, new MockHttpSession()));

        MockHttpSession member = sessionOf(login(MEMBER, admin));

        assertThat(admin.isInvalid()).isTrue();
        assertThat(member.getMaxInactiveInterval()).isNotEqualTo(12 * 3600);
        mockMvc.perform(get("/api/admin/admins").session(member)).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("a wrong password gets the very same answer for an administrator and for a stranger")
    void refusalsLookAlike() throws Exception {
        everybodyExists();

        String administrator = refusal(new Credentials(ADMIN.email(), "wrong"));
        String stranger = refusal(new Credentials("nobody@example.com", "wrong"));

        assertThat(administrator).isEqualTo(stranger);
    }

    private String refusal(Credentials credentials) throws Exception {
        String body = login(credentials, new MockHttpSession())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Email ou mot de passe incorrect."))
                .andReturn().getResponse().getContentAsString();
        return body.replaceAll("\"timestamp\":\"[^\"]*\"", "");
    }

    @Test
    @DisplayName("without a session there is nobody to name")
    void noSession() throws Exception {
        mockMvc.perform(get("/api/auth/session")).andExpect(status().isUnauthorized());
    }
}
