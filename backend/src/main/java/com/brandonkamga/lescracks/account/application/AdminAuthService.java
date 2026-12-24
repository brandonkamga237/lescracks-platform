package com.brandonkamga.lescracks.account.application;

import com.brandonkamga.lescracks.account.domain.model.Admin;

import java.util.Optional;

public interface AdminAuthService {

    /**
     * The active administrator behind these credentials, or nothing: they may be a member's, and
     * whoever is asking must not learn whether the address belongs to an administrator.
     */
    Optional<Admin> authenticate(Credentials credentials);
}
