package com.brandonkamga.lescracks.exam.api;

import com.brandonkamga.lescracks.exam.api.dto.RegistrationResponse;
import com.brandonkamga.lescracks.exam.application.ExamRegistrationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** A member's place in the exams: signing up, reading where it stands, giving it up. Signed-in members only. */
@RestController
@RequestMapping("/api/exams")
public class ExamRegistrationController {

    private final ExamRegistrationService registrations;

    public ExamRegistrationController(ExamRegistrationService registrations) {
        this.registrations = registrations;
    }

    @GetMapping("/me/registrations")
    public List<RegistrationResponse> mine(Authentication who) {
        return registrations.listMine(who.getName()).stream().map(RegistrationResponse::of).toList();
    }

    @GetMapping("/{slug}/registration")
    public ResponseEntity<RegistrationResponse> registration(@PathVariable String slug, Authentication who) {
        return registrations.findRegistration(slug, who.getName()).map(view -> ResponseEntity.ok(RegistrationResponse.of(view)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/{slug}/registration")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse register(@PathVariable String slug, Authentication who) {
        return RegistrationResponse.of(registrations.register(slug, who.getName()));
    }

    @DeleteMapping("/{slug}/registration")
    public RegistrationResponse withdraw(@PathVariable String slug, Authentication who) {
        return RegistrationResponse.of(registrations.withdraw(slug, who.getName()));
    }
}
