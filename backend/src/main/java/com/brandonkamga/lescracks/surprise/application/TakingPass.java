package com.brandonkamga.lescracks.surprise.application;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

/**
 * Proves for a few minutes that a signed-in member asked for a download. The browser fetches files
 * by itself, without the bearer token of a Google or GitHub member: the address has to carry it.
 * The key lives and dies with the process, a pass lost in a restart is asked again on the next click.
 */
final class TakingPass {

    static final Duration LIFE = Duration.ofMinutes(5);
    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec key;

    TakingPass() {
        byte[] secret = new byte[32];
        new SecureRandom().nextBytes(secret);
        this.key = new SecretKeySpec(secret, ALGORITHM);
    }

    String issue(Instant now) {
        String expiry = Long.toString(now.plus(LIFE).getEpochSecond());
        return expiry + "." + sign(expiry);
    }

    boolean accepts(String pass, Instant now) {
        if (pass == null) return false;
        int dot = pass.indexOf('.');
        if (dot < 0) return false;
        String expiry = pass.substring(0, dot);
        // The signature first: only a number written here is ever parsed.
        boolean ours = MessageDigest.isEqual(sign(expiry).getBytes(StandardCharsets.UTF_8), pass.substring(dot + 1).getBytes(StandardCharsets.UTF_8));
        return ours && now.getEpochSecond() < Long.parseLong(expiry);
    }

    private String sign(String expiry) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(expiry.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
