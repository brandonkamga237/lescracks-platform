package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.shared.util.VisitorKeys;

import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.List;

public class ActivationServiceImpl implements ActivationService {

    private final AccountStatistics statistics;
    private final AccountDirectory accounts;
    private final MemberStatistics members;
    private final EngagementStatistics engagement;
    private final Clock clock;

    public ActivationServiceImpl(AccountStatistics statistics, AccountDirectory accounts, MemberStatistics members,
                                 EngagementStatistics engagement, Clock clock) {
        this.statistics = statistics;
        this.accounts = accounts;
        this.members = members;
        this.engagement = engagement;
        this.clock = clock;
    }

    @Override
    public Activation activation(int days) {
        int period = Math.clamp(days, 7, 365);
        AccountStatistics.SignupCohort cohort = statistics.signupsSince(clock.instant().minus(period, ChronoUnit.DAYS));
        // Views know a member only by a hash of their address.
        List<String> readers = accounts.findAll(cohort.accountIds()).values().stream()
                .map(account -> VisitorKeys.member(account.getEmail()))
                .toList();
        return new Activation(period, cohort.signedUp(), cohort.verified(), members.countOnboarded(cohort.accountIds()),
                cohort.returned(), engagement.countViewers(TargetType.ARTICLE, readers));
    }
}
