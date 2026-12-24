package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.surprise.domain.model.Phase;

import java.time.Instant;

/** Where the event stands, by the clock of the server. It says nothing of what is prepared. */
public record EventStatus(Phase phase, Instant now, Instant opensAt, Instant closesAt) {
}
