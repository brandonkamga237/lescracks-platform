package com.brandonkamga.lescracks.account.api.dto;

/** Who the session belongs to: {@code ADMIN} or {@code MEMBER}. */
public record SessionResponse(String name, String role) {

    public static SessionResponse admin(String name) {
        return new SessionResponse(name, "ADMIN");
    }

    public static SessionResponse member(String name) {
        return new SessionResponse(name, "MEMBER");
    }
}
