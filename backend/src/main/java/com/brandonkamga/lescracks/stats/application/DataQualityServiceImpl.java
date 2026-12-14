package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.stats.domain.model.ForecastCheck;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

public class DataQualityServiceImpl implements DataQualityService {

    /** Half a year of weeks to replay. */
    private static final int WEEKS = 26;
    private static final ZoneId ZONE = ZoneId.of("Africa/Douala");
    private static final String UNKNOWN_SOURCE = "Inconnue";

    private final AccountStatistics accounts;
    private final AudienceHistory audience;
    private final Clock clock;

    public DataQualityServiceImpl(AccountStatistics accounts, AudienceHistory audience, Clock clock) {
        this.accounts = accounts;
        this.audience = audience;
        this.clock = clock;
    }

    @Override
    public Quality quality() {
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, ZONE);
        LocalDate visitsSince = accounts.firstActivityDay().orElse(null);
        LocalDate fortnight = today.minusDays(14);
        long daysWithVisits = accounts.memberDays().stream()
                .flatMap(member -> member.days().stream())
                .filter(day -> day.isAfter(fortnight))
                .distinct()
                .count();
        var week = audience.readings(List.of(new AudienceHistory.Period(now.minus(7, ChronoUnit.DAYS), now)))
                .map(List::getFirst);
        Map<String, Long> sources = accounts.signupsBySource(now.minus(90, ChronoUnit.DAYS));
        long signups = sources.values().stream().mapToLong(Long::longValue).sum();

        return new Quality(visitsSince, daysWithVisits, week.isPresent(),
                week.map(AudienceHistory.Reading::views).orElse(null),
                week.map(AudienceHistory.Reading::completions).orElse(null),
                signups, signups - sources.getOrDefault(UNKNOWN_SOURCE, 0L),
                List.of(series(Measure.NEW_MEMBERS, newMembers(today)),
                        series(Measure.ACTIVE_MEMBERS, activeMembers(today, visitsSince))));
    }

    private static Series series(Measure measure, List<Long> history) {
        return new Series(measure, history.size(), ForecastCheck.of(history).orElse(null));
    }

    // Whole weeks only, ending yesterday; the empty weeks before the first member are not history.
    private List<Long> newMembers(LocalDate today) {
        LocalDate first = today.minusWeeks(WEEKS);
        Map<LocalDate, Long> days = accounts.memberGrowth(first.atStartOfDay(ZoneOffset.UTC).toInstant(),
                today.atStartOfDay(ZoneOffset.UTC).toInstant());
        List<Long> weeks = IntStream.range(0, WEEKS)
                .mapToObj(index -> first.plusWeeks(index))
                .map(start -> start.datesUntil(start.plusWeeks(1)).mapToLong(day -> days.getOrDefault(day, 0L)).sum())
                .toList();
        int launch = 0;
        while (launch < weeks.size() && weeks.get(launch) == 0) launch++;
        return weeks.subList(launch, weeks.size());
    }

    // A week that began before visits were recorded is unknown, not quiet.
    private List<Long> activeMembers(LocalDate today, LocalDate visitsSince) {
        if (visitsSince == null) return List.of();
        LocalDate yesterday = today.minusDays(1);
        Map<Integer, Long> active = accounts.activeMembersByWeek(yesterday, WEEKS);
        List<Long> counts = new ArrayList<>();
        for (int back = WEEKS - 1; back >= 0; back--) {
            if (!yesterday.minusWeeks(back).minusDays(6).isBefore(visitsSince)) counts.add(active.getOrDefault(back, 0L));
        }
        return counts;
    }
}
