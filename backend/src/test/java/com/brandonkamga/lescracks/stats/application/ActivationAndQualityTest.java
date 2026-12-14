package com.brandonkamga.lescracks.stats.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.shared.util.VisitorKeys;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

class ActivationAndQualityTest {

    private static final LocalDate TODAY = LocalDate.of(2031, 6, 30);
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2031-06-30T10:00:00Z"), ZoneOffset.UTC);

    private final AccountStatistics statistics = mock(AccountStatistics.class);
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final MemberStatistics members = mock(MemberStatistics.class);
    private final EngagementStatistics engagement = mock(EngagementStatistics.class);
    private final AudienceHistory audience = mock(AudienceHistory.class);

    @Test
    @DisplayName("each step counts the members of the period, readers found by the hash of their address")
    void activation() {
        when(statistics.signupsSince(any())).thenReturn(new AccountStatistics.SignupCohort(Set.of(1L), 1, 0));
        when(accounts.findAll(any())).thenReturn(Map.of(1L, AccountSummary.builder().id(1L).email("ada@example.com").build()));
        when(members.countOnboarded(Set.of(1L))).thenReturn(1L);
        when(engagement.countViewers(TargetType.ARTICLE, List.of(VisitorKeys.member("ada@example.com")))).thenReturn(1L);

        var activation = new ActivationServiceImpl(statistics, accounts, members, engagement, CLOCK).activation(1);

        assertThat(activation).isEqualTo(new ActivationService.Activation(7, 1, 1, 1, 0, 1));
    }

    @Test
    @DisplayName("without a recorded visit or an audience, the quality report says so")
    void quality() {
        when(statistics.firstActivityDay()).thenReturn(Optional.empty());
        when(statistics.memberDays()).thenReturn(List.of());
        when(statistics.memberGrowth(any(), any())).thenReturn(Map.of(TODAY.minusDays(20), 3L));
        when(statistics.activeMembersByWeek(any(), anyInt())).thenReturn(Map.of());
        when(statistics.signupsBySource(any())).thenReturn(Map.of("WhatsApp", 2L, "Inconnue", 1L));
        when(audience.readings(any())).thenReturn(Optional.empty());

        var quality = new DataQualityServiceImpl(statistics, audience, CLOCK).quality();

        assertThat(quality.visitsSince()).isNull();
        assertThat(quality.audienceAvailable()).isFalse();
        assertThat(quality.signups()).isEqualTo(3);
        assertThat(quality.signupsWithSource()).isEqualTo(2);
        assertThat(quality.forecasts()).containsExactly(
                new DataQualityService.Series(DataQualityService.Measure.NEW_MEMBERS, 3, null),
                new DataQualityService.Series(DataQualityService.Measure.ACTIVE_MEMBERS, 0, null));
    }
}
