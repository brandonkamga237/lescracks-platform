package com.brandonkamga.lescracks.account.application;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.account.domain.port.AuthMetrics;
import com.brandonkamga.lescracks.account.domain.port.PasswordHasher;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.util.Optional;
import java.util.UUID;

public class SignInServiceImpl implements SignInService {
    private final AccountStore accounts;
    private final PasswordHasher passwords;
    private final AuthMetrics metrics;
    // Checked when the address is unknown or has no password, so that a refusal always takes as
    // long and does not tell which addresses have an account.
    private final String decoyHash;

    public SignInServiceImpl(AccountStore accounts, PasswordHasher passwords, AuthMetrics metrics) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.metrics = metrics;
        this.decoyHash = passwords.hash(UUID.randomUUID().toString());
    }

    @Override
    public AccountSummary authenticate(Credentials credentials) {
        Optional<Account> found = accounts.findByEmail(credentials.email().trim());
        boolean matches = passwords.matches(credentials.password(), found.map(Account::getPasswordHash).orElse(decoyHash));
        Account account = found
                .filter(candidate -> candidate.getPasswordHash() != null && matches && candidate.isActive())
                .orElseThrow(() -> {
                    metrics.login("member", "local", false);
                    return new BadRequestException("Email ou mot de passe incorrect.");
                });
        metrics.login("member", "local", true);
        return AccountSummary.of(account);
    }
}
