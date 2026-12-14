package com.brandonkamga.lescracks.account.infra.persistence;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.model.AuthProvider;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** The dashboard's account figures against real PostgreSQL. */
@Transactional
class JdbcAccountStatisticsIT extends PostgresIT {

    @Autowired private AccountStore accounts;
    @Autowired private AccountStatistics statistics;
    @Autowired private JdbcClient jdbc;

    private Account save(String email, String passwordHash, AuthProvider provider, boolean verified) {
        return accounts.save(Account.builder().email(email).firstName("A").lastName("B")
                .passwordHash(passwordHash).provider(provider).emailVerified(verified).build());
    }

    @Test
    @DisplayName("members are counted by provider, confirmation and sign-up day")
    void members() {
        long verified = statistics.verifiedMembers();
        long github = statistics.membersByProvider().getOrDefault("GITHUB", 0L);

        save("member@example.com", "hash", AuthProvider.LOCAL, true);
        save("github@example.com", null, AuthProvider.GITHUB, true);

        assertThat(statistics.verifiedMembers()).isEqualTo(verified + 2);
        assertThat(statistics.membersByProvider().get("GITHUB")).isEqualTo(github + 1);
        assertThat(statistics.membersCreatedSince(Instant.now().minus(1, ChronoUnit.HOURS))).isGreaterThanOrEqualTo(2);
        assertThat(statistics.memberGrowth(Instant.now().minus(1, ChronoUnit.DAYS), Instant.now()).values().stream()
                .mapToLong(Long::longValue).sum()).isGreaterThanOrEqualTo(2);
    }

    @Test
    @DisplayName("new members are counted by the channel and the page that brought them")
    void conversions() {
        Instant since = Instant.now().minus(1, ChronoUnit.HOURS);
        long whatsapp = statistics.signupsBySource(since).getOrDefault("IT-WhatsApp", 0L);
        for (String email : new String[] {"wa1@example.com", "wa2@example.com"}) {
            accounts.save(Account.builder().email(email).firstName("A").lastName("B").passwordHash("h")
                    .signupSource("IT-WhatsApp").signupPath("/evenements/it-conv").build());
        }
        accounts.save(Account.builder().email("nosource@example.com").firstName("A").lastName("B").passwordHash("h").build());

        assertThat(statistics.signupsBySource(since)).containsEntry("IT-WhatsApp", whatsapp + 2).containsKey("Inconnue");
        assertThat(statistics.signupsByLandingPage(since, 50)).containsEntry("/evenements/it-conv", 2L);
    }

    @Test
    @DisplayName("the sign-up cohort counts who confirmed and who came back a day later")
    void signupCohort() {
        Instant since = Instant.now().minus(7, ChronoUnit.DAYS);
        AccountStatistics.SignupCohort before = statistics.signupsSince(since);

        accounts.save(Account.builder().email("back@example.com").firstName("A").lastName("B").passwordHash("hash")
                .emailVerified(true).createdAt(Instant.now().minus(3, ChronoUnit.DAYS)).lastSeenAt(Instant.now()).build());
        save("gone@example.com", "hash", AuthProvider.LOCAL, false);

        AccountStatistics.SignupCohort after = statistics.signupsSince(since);
        assertThat(after.signedUp()).isEqualTo(before.signedUp() + 2);
        assertThat(after.verified()).isEqualTo(before.verified() + 1);
        assertThat(after.returned()).isEqualTo(before.returned() + 1);
        assertThat(statistics.seenSince(Instant.now().minus(1, ChronoUnit.HOURS))).isGreaterThanOrEqualTo(1);
    }

    @Test
    @DisplayName("members active in a week are counted once, by how many weeks back")
    void activeByWeek() {
        LocalDate today = LocalDate.of(2031, 3, 30);
        Account one = save("week1@example.com", "hash", AuthProvider.LOCAL, true);
        Account two = save("week2@example.com", "hash", AuthProvider.LOCAL, true);
        active(one, today);
        active(one, today.minusDays(6));
        active(two, today.minusDays(3));
        active(two, today.minusDays(7));
        active(one, today.minusDays(14));

        assertThat(statistics.activeMembersByWeek(today, 2)).containsExactlyInAnyOrderEntriesOf(Map.of(0, 2L, 1, 1L));
        assertThat(statistics.firstActivityDay()).hasValueSatisfying(first -> assertThat(first).isBeforeOrEqualTo(today.minusDays(14)));
    }

    @Test
    @DisplayName("each member comes with their sign-up day and their active days in order")
    void memberDays() {
        Account quiet = save("quiet@example.com", "hash", AuthProvider.LOCAL, true);
        Account busy = save("busy@example.com", "hash", AuthProvider.LOCAL, true);
        active(busy, LocalDate.of(2031, 3, 30));
        active(busy, LocalDate.of(2031, 3, 2));

        assertThat(statistics.memberDays())
                .filteredOn(member -> member.accountId() == quiet.getId() || member.accountId() == busy.getId())
                .extracting(AccountStatistics.MemberDays::days)
                .containsExactlyInAnyOrder(List.of(), List.of(LocalDate.of(2031, 3, 2), LocalDate.of(2031, 3, 30)));
    }

    private void active(Account account, LocalDate day) {
        jdbc.sql("INSERT INTO account_activity_days (account_id, day) VALUES (:id, :day)")
                .param("id", account.getId()).param("day", day).update();
    }
}
