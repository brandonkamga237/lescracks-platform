package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.stats.domain.model.MemberState;
import com.brandonkamga.lescracks.stats.domain.model.Retention;
import com.brandonkamga.lescracks.stats.domain.model.ReturnModel;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class MemberLifecycleServiceImpl implements MemberLifecycleService {

    private static final ZoneId ZONE = ZoneId.of("Africa/Douala");

    private final AccountStatistics statistics;
    private final AccountDirectory accounts;
    private final Clock clock;

    public MemberLifecycleServiceImpl(AccountStatistics statistics, AccountDirectory accounts, Clock clock) {
        this.statistics = statistics;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public Segments segments() {
        LocalDate today = today();
        LocalDate trackingStart = statistics.firstActivityDay().orElse(null);
        List<AccountStatistics.MemberDays> members = statistics.memberDays();

        Optional<ReturnModel> model = trackingStart == null ? Optional.empty() : ReturnModel.fit(members.stream()
                .map(member -> history(member, today, trackingStart))
                .filter(Objects::nonNull)
                .toList());
        Map<Long, AccountSummary> names = accounts.findAll(members.stream().map(AccountStatistics.MemberDays::accountId).toList());

        return new Segments(trackingStart, model.isPresent(), members.stream().map(member -> {
            AccountSummary account = names.get(member.accountId());
            ReturnModel.History history = trackingStart == null ? null : history(member, today, trackingStart);
            return new Member(member.accountId(), name(account), account.getEmail(),
                    MemberState.of(member.signedUp(), member.days(), today, trackingStart),
                    member.days().isEmpty() ? null : member.days().getLast(),
                    MemberState.recentDays(member.days(), today),
                    model.isEmpty() || history == null ? null : model.get().probabilityThere(history));
        }).toList());
    }

    @Override
    public Returns retention() {
        LocalDate trackingStart = statistics.firstActivityDay().orElse(null);
        List<Retention.Member> members = statistics.memberDays().stream()
                .map(member -> new Retention.Member(member.signedUp(), member.days()))
                .toList();
        return new Returns(trackingStart, Retention.of(members, today(), trackingStart));
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), ZONE);
    }

    /**
     * The member's days up to yesterday, today being unfinished. Null for who signed up before visits
     * were recorded (their beginning is unknown) or has not had a whole day yet.
     */
    private static ReturnModel.History history(AccountStatistics.MemberDays member, LocalDate today, LocalDate trackingStart) {
        int days = (int) ChronoUnit.DAYS.between(member.signedUp(), today) - 1;
        if (member.signedUp().isBefore(trackingStart) || days < 1) return null;
        List<LocalDate> back = member.days().stream().filter(day -> day.isAfter(member.signedUp()) && day.isBefore(today)).toList();
        int last = back.isEmpty() ? 0 : (int) ChronoUnit.DAYS.between(member.signedUp(), back.getLast());
        return new ReturnModel.History(back.size(), last, days);
    }

    private static String name(AccountSummary account) {
        String name = Stream.of(account.getFirstName(), account.getLastName())
                .filter(part -> part != null && !part.isBlank())
                .collect(Collectors.joining(" "));
        return name.isEmpty() ? account.getEmail() : name;
    }
}
