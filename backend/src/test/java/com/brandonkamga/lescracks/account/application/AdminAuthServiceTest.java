package com.brandonkamga.lescracks.account.application;

import com.brandonkamga.lescracks.account.domain.model.Admin;
import com.brandonkamga.lescracks.account.domain.model.AdminStatus;
import com.brandonkamga.lescracks.account.domain.port.AdminStore;
import com.brandonkamga.lescracks.account.domain.port.AuthMetrics;
import com.brandonkamga.lescracks.account.domain.port.PasswordHasher;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAuthServiceTest {

    @Mock private AdminStore admins;
    @Mock private PasswordHasher passwords;
    @Mock private AuthMetrics metrics;

    private AdminAuthServiceImpl service;

    @BeforeEach
    void setUp() {
        when(passwords.hash(anyString())).thenReturn("decoy");
        service = new AdminAuthServiceImpl(admins, passwords, metrics);
    }

    private Admin admin(AdminStatus status) {
        Admin admin = Admin.builder().id(1L).username("root@example.com").passwordHash("hash").status(status).build();
        when(admins.findByUsername("root@example.com")).thenReturn(Optional.of(admin));
        return admin;
    }

    @Test
    @DisplayName("the right password opens the back office and is counted as a success")
    void authenticates() {
        Admin admin = admin(AdminStatus.ACTIVE);
        when(passwords.matches("secret", "hash")).thenReturn(true);

        assertThat(service.authenticate(new Credentials(" root@example.com ", "secret"))).containsSame(admin);
        verify(metrics).login("admin", "local", true);
    }

    @Test
    @DisplayName("a wrong password finds no administrator, and the attempt is counted")
    void wrongPassword() {
        admin(AdminStatus.ACTIVE);
        when(passwords.matches("nope", "hash")).thenReturn(false);

        assertThat(service.authenticate(new Credentials("root@example.com", "nope"))).isEmpty();
        verify(metrics).login("admin", "local", false);
    }

    @Test
    @DisplayName("a disabled administrator is not recognised, even with the right password")
    void disabled() {
        admin(AdminStatus.INACTIVE);
        when(passwords.matches("secret", "hash")).thenReturn(true);

        assertThat(service.authenticate(new Credentials("root@example.com", "secret"))).isEmpty();
    }

    @Test
    @DisplayName("an address that is no administrator's still checks a password, and counts as nobody's attempt")
    void unknownAddressStillHashes() {
        when(admins.findByUsername("awa@example.com")).thenReturn(Optional.empty());

        assertThat(service.authenticate(new Credentials("awa@example.com", "secret"))).isEmpty();
        verify(passwords).matches("secret", "decoy");
        verifyNoInteractions(metrics);
    }
}
