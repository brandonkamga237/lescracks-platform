package com.brandonkamga.lescracks.exam.infra.schedule;

import com.brandonkamga.lescracks.exam.application.ExamSittingService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Every minute, sends what was saved of the attempts whose time ran out, one at a time so one failure never blocks the rest. */
@Component
@ConditionalOnProperty(name = "app.scheduled-publication.enabled", havingValue = "true", matchIfMissing = true)
public class ExamAttemptCloser {

    private static final Logger log = LoggerFactory.getLogger(ExamAttemptCloser.class);

    private final ExamSittingService sittings;

    public ExamAttemptCloser(ExamSittingService sittings) {
        this.sittings = sittings;
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 45_000)
    public void run() {
        for (Long attempt : sittings.findOverdue()) {
            try {
                sittings.closeOverdue(attempt);
                log.info("Closed exam attempt #{} whose time ran out", attempt);
            } catch (RuntimeException exception) {
                log.error("Could not close exam attempt #{}", attempt, exception);
            }
        }
    }
}
