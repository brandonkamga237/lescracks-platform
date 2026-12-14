package com.brandonkamga.lescracks.stats.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.event.application.EventStatistics;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.newsletter.application.NewsletterStatistics;
import com.brandonkamga.lescracks.stats.domain.model.Verdict;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class DashboardServiceImplTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    private final AccountStatistics accounts = mock(AccountStatistics.class);
    private final EventStatistics events = mock(EventStatistics.class);
    private final AudienceHistory audience = mock(AudienceHistory.class);
    private final DashboardService service = new DashboardServiceImpl(accounts, mock(MemberStatistics.class),
            mock(ContentStatistics.class), events, mock(NewsletterStatistics.class), mock(TaxonomyService.class), audience,
            Clock.fixed(Instant.parse("2026-12-14T10:00:00Z"), ZoneOffset.UTC));

    @BeforeEach
    void setUp() {
        when(events.publishedTiming(any(), any())).thenReturn(new EventStatistics.Timing(1, 0, 3));
        when(accounts.membersByStatus()).thenReturn(Map.of("ACTIVE", 10L));
        when(accounts.verifiedMembers()).thenReturn(7L);
        when(audience.readings(any())).thenReturn(Optional.empty());
    }

    @Test
    @DisplayName("new members are added up over seven-day windows ending today")
    void windows() {
        when(accounts.memberGrowth(any(), any())).thenReturn(Map.of(TODAY, 2L, TODAY.minusDays(6), 3L, TODAY.minusDays(7), 4L));

        var newMembers = service.dashboard().newMembers();

        assertThat(newMembers.weeks()).hasSize(9).endsWith(4L, 5L);
        assertThat(newMembers.current()).isEqualTo(5L);
    }

    @Test
    @DisplayName("weeks before activity was recorded are unknown, the current one is still shown")
    void activityHistory() {
        when(accounts.firstActivityDay()).thenReturn(Optional.of(TODAY.minusDays(9)));
        when(accounts.activeMembersByWeek(any(), anyInt())).thenReturn(Map.of(0, 6L, 1, 2L));

        var active = service.dashboard().activeMembers();

        assertThat(active.weeks()).containsExactly(null, null, null, null, null, null, null, null, 6L);
        assertThat(active.verdict()).isEqualTo(Verdict.TOO_EARLY);
    }

    @Test
    @DisplayName("without any recorded day there is no active member figure, not a zero")
    void noActivity() {
        assertThat(service.dashboard().activeMembers().current()).isNull();
    }

    @Test
    @DisplayName("an unreadable audience leaves its figures unknown and the others standing")
    void audienceDown() {
        var dashboard = service.dashboard();

        assertThat(dashboard.audienceAvailable()).isFalse();
        assertThat(dashboard.completedReads().current()).isNull();
        assertThat(dashboard.newMembers().current()).isZero();
        assertThat(dashboard.upcomingEvents()).isEqualTo(1);
        assertThat(dashboard.unconfirmedAccounts()).isEqualTo(3);
    }

    @Test
    @DisplayName("article views and complete reads come week by week from the audience")
    void readings() {
        when(audience.readings(any())).thenAnswer(call -> Optional.of(((List<?>) call.getArgument(0)).stream()
                .map(period -> new AudienceHistory.Reading(20, 6)).toList()));

        var dashboard = service.dashboard();

        assertThat(dashboard.articleViews().current()).isEqualTo(20L);
        assertThat(dashboard.completedReads().verdict()).isEqualTo(Verdict.NORMAL);
    }
}
