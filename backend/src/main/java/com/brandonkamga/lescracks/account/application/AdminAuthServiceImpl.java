package com.brandonkamga.lescracks.account.application;

import com.brandonkamga.lescracks.account.domain.model.Admin;
import com.brandonkamga.lescracks.account.domain.port.AdminStore;
import com.brandonkamga.lescracks.account.domain.port.AuthMetrics;
import com.brandonkamga.lescracks.account.domain.port.PasswordHasher;

import java.util.Optional;
import java.util.UUID;

public class AdminAuthServiceImpl implements AdminAuthService {

    private final AdminStore admins;
    private final PasswordHasher passwords;
    private final AuthMetrics metrics;
    // Checked when no administrator has this address, so the timing does not tell which ones do.
    private final String decoyHash;

    public AdminAuthServiceImpl(AdminStore admins, PasswordHasher passwords, AuthMetrics metrics) {
        this.admins = admins;
        this.passwords = passwords;
        this.metrics = metrics;
        this.decoyHash = passwords.hash(UUID.randomUUID().toString());
    }

    @Override
    public Optional<Admin> authenticate(Credentials credentials) {
        Optional<Admin> admin = admins.findByUsername(credentials.email().trim());
        boolean matches = passwords.matches(credentials.password(), admin.map(Admin::getPasswordHash).orElse(decoyHash));
        Optional<Admin> recognised = admin.filter(candidate -> matches && candidate.isActive());
        // Every member goes through here first: only an attempt on a real administrator counts.
        if (admin.isPresent()) metrics.login("admin", "local", recognised.isPresent());
        return recognised;
    }
}
