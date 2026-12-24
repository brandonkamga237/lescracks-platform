package com.brandonkamga.lescracks.account.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** An administrator signs in where members do, so the username has to be an email address. */
public record AdminCreateRequest(
        @NotBlank @Email(message = "Cette adresse email n’est pas valide.") @Size(max = 80) String username,
        @NotBlank @Size(min = 10, max = 100) String password) {
}
