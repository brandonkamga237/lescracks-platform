package com.brandonkamga.lescracks.surprise.api.dto;

import com.brandonkamga.lescracks.surprise.application.EventStatus;
import com.brandonkamga.lescracks.surprise.domain.model.Phase;

import java.time.Instant;

public record EventStatusResponse(Phase phase, Instant now, Instant opensAt, Instant closesAt) {

    public static EventStatusResponse of(EventStatus status) {
        return new EventStatusResponse(status.phase(), status.now(), status.opensAt(), status.closesAt());
    }
}
