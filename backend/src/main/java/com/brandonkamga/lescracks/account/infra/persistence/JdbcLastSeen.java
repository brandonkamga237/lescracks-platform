package com.brandonkamga.lescracks.account.infra.persistence;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;

/**
 * Stamps accounts.last_seen_at and remembers each day a member was active: one conditional
 * statement, at most one row write per member per hour and one day row per member per day.
 */
@Component
public class JdbcLastSeen {

    private static final Duration STALE_AFTER = Duration.ofHours(1);
    // Where the team and most members are: an evening's visit must not be counted on the next day.
    private static final ZoneId DAY_ZONE = ZoneId.of("Africa/Douala");

    private final JdbcClient jdbc;

    JdbcLastSeen(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void touch(String email) {
        Instant now = Instant.now();
        // A day not recorded yet writes even within the hour, or a visit just after midnight would be lost.
        jdbc.sql("""
                        WITH seen AS (
                            UPDATE accounts SET last_seen_at = :now
                            WHERE lower(email) = lower(:email)
                              AND (last_seen_at IS NULL OR last_seen_at < :staleBefore
                                   OR NOT EXISTS (SELECT 1 FROM account_activity_days d WHERE d.account_id = accounts.id AND d.day = :day))
                            RETURNING id)
                        INSERT INTO account_activity_days (account_id, day) SELECT id, :day FROM seen
                        ON CONFLICT DO NOTHING""")
                .param("now", at(now)).param("email", email).param("staleBefore", at(now.minus(STALE_AFTER)))
                .param("day", LocalDate.ofInstant(now, DAY_ZONE))
                .update();
    }
}
