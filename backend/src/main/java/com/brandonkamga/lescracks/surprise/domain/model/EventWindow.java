package com.brandonkamga.lescracks.surprise.domain.model;

import java.time.Instant;

/** When the event is open: from the first instant included to the last one excluded, whatever the visitor's clock says. */
public record EventWindow(Instant opensAt, Instant closesAt) {

    public EventWindow {
        if (!opensAt.isBefore(closesAt)) throw new IllegalArgumentException("The event must close after it opens");
    }

    public Phase phase(Instant now) {
        if (now.isBefore(opensAt)) return Phase.BEFORE;
        return now.isBefore(closesAt) ? Phase.OPEN : Phase.AFTER;
    }
}
