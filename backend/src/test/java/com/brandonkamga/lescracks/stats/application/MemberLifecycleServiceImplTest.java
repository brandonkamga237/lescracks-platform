package com.brandonkamga.lescracks.stats.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.stats.domain.model.MemberState;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class MemberLifecycleServiceImplTest {

    private static final LocalDate TODAY = LocalDate.of(2031, 6, 30);

    private final AccountStatistics statistics = mock(AccountStatistics.class);
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final MemberLifecycleService service = new MemberLifecycleServiceImpl(statistics, accounts,
            Clock.fixed(Instant.parse("2031-06-30T10:00:00Z"), ZoneOffset.UTC));

    @Test
    @DisplayName("each member carries a name, a state and no prediction while history is thin")
    void segments() {
        when(statistics.firstActivityDay()).thenReturn(Optional.of(TODAY.minusDays(40)));
        when(statistics.memberDays()).thenReturn(List.of(
                new AccountStatistics.MemberDays(1, TODAY.minusDays(30), List.of(TODAY.minusDays(30), TODAY.minusDays(2)))));
        when(accounts.findAll(any())).thenReturn(Map.of(1L, AccountSummary.builder().id(1L).email("ada@example.com").firstName("Ada").build()));

        MemberLifecycleService.Segments segments = service.segments();

        assertThat(segments.predicting()).isFalse();
        assertThat(segments.members()).containsExactly(new MemberLifecycleService.Member(
                1, "Ada", "ada@example.com", MemberState.ACTIVE, TODAY.minusDays(2), 1, null));
    }
}
