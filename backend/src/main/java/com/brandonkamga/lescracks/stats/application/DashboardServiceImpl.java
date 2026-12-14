package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.event.application.EventStatistics;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.newsletter.application.NewsletterStatistics;
import com.brandonkamga.lescracks.stats.domain.model.ThemeGap;
import com.brandonkamga.lescracks.stats.domain.model.WeeklyMetric;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class DashboardServiceImpl implements DashboardService {

    /** The week ending today, and the eight before it that say what is usual. */
    static final int WEEKS = 9;
    /** The community's time zone, the one activity days are recorded in. */
    private static final ZoneId ZONE = ZoneId.of("Africa/Douala");

    private final AccountStatistics accounts;
    private final MemberStatistics members;
    private final ContentStatistics content;
    private final EventStatistics events;
    private final NewsletterStatistics newsletter;
    private final TaxonomyService taxonomy;
    private final AudienceHistory audience;
    private final Clock clock;

    public DashboardServiceImpl(AccountStatistics accounts, MemberStatistics members, ContentStatistics content,
                                EventStatistics events, NewsletterStatistics newsletter, TaxonomyService taxonomy,
                                AudienceHistory audience, Clock clock) {
        this.accounts = accounts;
        this.members = members;
        this.content = content;
        this.events = events;
        this.newsletter = newsletter;
        this.taxonomy = taxonomy;
        this.audience = audience;
        this.clock = clock;
    }

    @Override
    public Dashboard dashboard() {
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, ZONE);
        List<Week> weeks = IntStream.range(0, WEEKS)
                .mapToObj(index -> Week.ending(today.minusWeeks(WEEKS - 1L - index)))
                .toList();
        Instant from = weeks.getFirst().first().atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant to = today.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();

        var readings = audience.readings(weeks.stream().map(Week::period).toList());
        EventStatistics.Timing timing = events.publishedTiming(now, today.atStartOfDay(ZONE).toInstant());
        long accountsCount = accounts.membersByStatus().values().stream().mapToLong(Long::longValue).sum();

        return new Dashboard(
                activeMembers(weeks, today),
                perWeek(weeks, accounts.memberGrowth(from, to)),
                measured(readings.map(list -> list.stream().map(AudienceHistory.Reading::completions).toList()).orElse(null)),
                measured(readings.map(list -> list.stream().map(AudienceHistory.Reading::views).toList()).orElse(null)),
                perWeek(weeks, newsletter.growth(from, to)),
                readings.isPresent(),
                timing.upcoming() + timing.ongoing(),
                accountsCount - accounts.verifiedMembers(),
                content.countDraftsUntouchedSince(now.minus(14, ChronoUnit.DAYS)),
                writeNext());
    }

    // A week that began before activity was first recorded is unknown rather than quiet, the
    // current one excepted: its count so far is worth showing.
    private WeeklyMetric activeMembers(List<Week> weeks, LocalDate today) {
        Map<Integer, Long> active = accounts.activeMembersByWeek(today, WEEKS);
        LocalDate recorded = accounts.firstActivityDay().orElse(today.plusDays(1));
        List<Long> counts = new ArrayList<>();
        for (int index = 0; index < weeks.size(); index++) {
            Week week = weeks.get(index);
            boolean current = index == weeks.size() - 1;
            boolean known = current ? !week.last().isBefore(recorded) : !week.first().isBefore(recorded);
            counts.add(known ? active.getOrDefault(weeks.size() - 1 - index, 0L) : null);
        }
        return WeeklyMetric.of(counts);
    }

    private static WeeklyMetric perWeek(List<Week> weeks, Map<LocalDate, Long> days) {
        return WeeklyMetric.of(weeks.stream()
                .map(week -> week.first().datesUntil(week.last().plusDays(1)).mapToLong(day -> days.getOrDefault(day, 0L)).sum())
                .toList());
    }

    private static WeeklyMetric measured(List<Long> counts) {
        return WeeklyMetric.of(counts != null ? counts : Collections.nCopies(WEEKS, null));
    }

    private List<ThemeGap> writeNext() {
        Map<Long, String> themes = taxonomy.listCategories().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        return ThemeGap.rank(themes, members.byInterest(), content.publishedArticlesByCategory(), 3);
    }

    private record Week(LocalDate first, LocalDate last) {
        static Week ending(LocalDate last) {
            return new Week(last.minusDays(6), last);
        }

        AudienceHistory.Period period() {
            return new AudienceHistory.Period(first.atStartOfDay(ZONE).toInstant(), last.plusDays(1).atStartOfDay(ZONE).toInstant());
        }
    }
}
