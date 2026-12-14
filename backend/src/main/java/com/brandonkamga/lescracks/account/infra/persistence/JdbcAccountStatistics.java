package com.brandonkamga.lescracks.account.infra.persistence;

import com.brandonkamga.lescracks.account.application.AccountStatistics;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.sql.Date;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;

@Component
class JdbcAccountStatistics implements AccountStatistics {

    private final JdbcClient jdbc;

    JdbcAccountStatistics(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Map<String, Long> membersByStatus() {
        return grouped("status");
    }

    @Override
    public Map<String, Long> membersByProvider() {
        return grouped("provider");
    }

    private Map<String, Long> grouped(String column) {
        Map<String, Long> counts = new LinkedHashMap<>();
        jdbc.sql("SELECT " + column + " AS k, count(*) AS n FROM accounts GROUP BY " + column + " ORDER BY n DESC")
                .query(row -> { counts.put(row.getString("k"), row.getLong("n")); });
        return counts;
    }

    @Override
    public long verifiedMembers() {
        return jdbc.sql("SELECT count(*) FROM accounts WHERE email_verified").query(Long.class).single();
    }

    @Override
    public Map<String, Long> signupsBySource(Instant since) {
        Map<String, Long> counts = new LinkedHashMap<>();
        jdbc.sql("""
                        SELECT coalesce(signup_source, 'Inconnue') AS k, count(*) AS n FROM accounts
                        WHERE created_at > :since GROUP BY 1 ORDER BY n DESC""")
                .param("since", at(since)).query(row -> { counts.put(row.getString("k"), row.getLong("n")); });
        return counts;
    }

    @Override
    public Map<String, Long> signupsByLandingPage(Instant since, int limit) {
        Map<String, Long> counts = new LinkedHashMap<>();
        jdbc.sql("""
                        SELECT signup_path AS k, count(*) AS n FROM accounts
                        WHERE created_at > :since AND signup_path IS NOT NULL GROUP BY 1 ORDER BY n DESC LIMIT :limit""")
                .param("since", at(since)).param("limit", limit).query(row -> { counts.put(row.getString("k"), row.getLong("n")); });
        return counts;
    }

    @Override
    public long membersCreatedSince(Instant since) {
        return jdbc.sql("SELECT count(*) FROM accounts WHERE created_at > :since")
                .param("since", at(since)).query(Long.class).single();
    }

    @Override
    public long seenSince(Instant since) {
        return jdbc.sql("SELECT count(*) FROM accounts WHERE last_seen_at > :since").param("since", at(since)).query(Long.class).single();
    }

    @Override
    public Map<Integer, Long> activeMembersByWeek(LocalDate today, int weeks) {
        Map<Integer, Long> counts = new LinkedHashMap<>();
        jdbc.sql("""
                        SELECT (CAST(:today AS date) - day) / 7 AS weeks_back, count(DISTINCT account_id) AS n
                        FROM account_activity_days WHERE day > :after AND day <= :today GROUP BY 1""")
                .param("today", today).param("after", today.minusWeeks(weeks))
                .query(row -> { counts.put(row.getInt("weeks_back"), row.getLong("n")); });
        return counts;
    }

    @Override
    public Optional<LocalDate> firstActivityDay() {
        return jdbc.sql("SELECT min(day) AS day FROM account_activity_days")
                .query((row, number) -> row.getObject("day", LocalDate.class))
                .list().stream().filter(Objects::nonNull).findFirst();
    }

    @Override
    public List<MemberDays> memberDays() {
        // Days are recorded in the team's time zone, so the sign-up day is read in it too.
        return jdbc.sql("""
                        SELECT a.id, cast(a.created_at AT TIME ZONE 'Africa/Douala' AS date) AS signed_up,
                               array_remove(array_agg(d.day ORDER BY d.day), NULL) AS days
                        FROM accounts a LEFT JOIN account_activity_days d ON d.account_id = a.id
                        WHERE a.status = 'ACTIVE' GROUP BY a.id ORDER BY a.id""")
                .query((row, number) -> new MemberDays(row.getLong("id"), row.getObject("signed_up", LocalDate.class),
                        Arrays.stream((Date[]) row.getArray("days").getArray()).map(Date::toLocalDate).toList()))
                .list();
    }

    @Override
    public Map<LocalDate, Long> memberGrowth(Instant from, Instant to) {
        Map<LocalDate, Long> days = new LinkedHashMap<>();
        jdbc.sql("SELECT cast(created_at AT TIME ZONE 'UTC' AS date) AS d, count(*) AS n FROM accounts "
                        + "WHERE created_at >= :from AND created_at < :to GROUP BY d ORDER BY d")
                .param("from", at(from)).param("to", at(to))
                .query(row -> { days.put(row.getObject("d", LocalDate.class), row.getLong("n")); });
        return days;
    }

    @Override
    public SignupCohort signupsSince(Instant since) {
        Set<Long> ids = new HashSet<>();
        long[] verified = {0};
        long[] returned = {0};
        jdbc.sql("SELECT id, email_verified, last_seen_at > created_at + INTERVAL '1 day' AS came_back FROM accounts "
                        + "WHERE created_at > :since")
                .param("since", at(since))
                .query(row -> {
                    ids.add(row.getLong("id"));
                    if (row.getBoolean("email_verified")) verified[0]++;
                    if (row.getBoolean("came_back")) returned[0]++;
                });
        return new SignupCohort(ids, verified[0], returned[0]);
    }
}
