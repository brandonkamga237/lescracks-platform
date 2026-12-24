package com.brandonkamga.lescracks.account.api;

import com.brandonkamga.lescracks.account.api.dto.AuthResponse;
import com.brandonkamga.lescracks.account.api.dto.ForgotPasswordRequest;
import com.brandonkamga.lescracks.account.api.dto.LoginRequest;
import com.brandonkamga.lescracks.account.api.dto.RegisterRequest;
import com.brandonkamga.lescracks.account.api.dto.ResetPasswordRequest;
import com.brandonkamga.lescracks.account.api.dto.SessionResponse;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.account.application.AdminAuthService;
import com.brandonkamga.lescracks.account.application.EmailVerificationService;
import com.brandonkamga.lescracks.account.application.PasswordResetService;
import com.brandonkamga.lescracks.account.application.SignInService;
import com.brandonkamga.lescracks.account.application.SignUpService;
import com.brandonkamga.lescracks.account.domain.model.Admin;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final Duration ADMIN_IDLE = Duration.ofHours(12);

    private final SignUpService signUp;
    private final SignInService signIn;
    private final AdminAuthService adminAuth;
    private final EmailVerificationService verification;
    private final PasswordResetService passwordReset;
    private final SecurityContextRepository contexts = new HttpSessionSecurityContextRepository();

    public AuthController(SignUpService signUp, SignInService signIn, AdminAuthService adminAuth,
                          EmailVerificationService verification, PasswordResetService passwordReset) {
        this.signUp = signUp;
        this.signIn = signIn;
        this.adminAuth = adminAuth;
        this.verification = verification;
        this.passwordReset = passwordReset;
    }

    /** The new member is signed in at once; confirming the address can wait (see the banner). */
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request,
                                                 HttpServletRequest httpRequest,
                                                 HttpServletResponse httpResponse) {
        AccountSummary account = signUp.register(request.toRegistration());
        startSession(account.getEmail(), "ROLE_USER", httpRequest, httpResponse);
        return ResponseEntity.status(201).body(AuthResponse.of(account));
    }

    /**
     * One door for everybody: an administrator signs in like a member, and the refusal is the same,
     * so the answer never tells that an address belongs to the back office.
     */
    @PostMapping("/login")
    public ResponseEntity<SessionResponse> login(@Valid @RequestBody LoginRequest request,
                                                 HttpServletRequest httpRequest,
                                                 HttpServletResponse httpResponse) {
        Optional<Admin> admin = adminAuth.authenticate(request.toCredentials());
        if (admin.isPresent()) {
            String name = admin.get().getUsername();
            startSession(name, "ROLE_ADMIN", httpRequest, httpResponse);
            // The back office can publish and delete: it keeps a working day, not a member's month.
            httpRequest.getSession().setMaxInactiveInterval((int) ADMIN_IDLE.toSeconds());
            return ResponseEntity.ok(SessionResponse.admin(name));
        }
        AccountSummary account = signIn.authenticate(request.toCredentials());
        startSession(account.getEmail(), "ROLE_USER", httpRequest, httpResponse);
        return ResponseEntity.ok(SessionResponse.member(account.getEmail()));
    }

    @GetMapping("/session")
    public SessionResponse session(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UnauthenticatedException("Aucune session en cours.");
        }
        boolean admin = authentication.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_ADMIN"));
        return admin ? SessionResponse.admin(authentication.getName()) : SessionResponse.member(authentication.getName());
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Void> verifyEmail(@RequestParam String token) {
        verification.verify(token);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Void> resendVerification(@Valid @RequestBody Map<String, String> body) {
        verification.resend(body.getOrDefault("email", ""));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordReset.request(request.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordReset.reset(request.token(), request.password());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        SecurityContextHolder.clearContext();
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        return ResponseEntity.noContent().build();
    }

    private void startSession(String name, String role, HttpServletRequest request, HttpServletResponse response) {
        // Never on top of someone else's: the rights and the lifetime of a session are its own.
        var previous = request.getSession(false);
        if (previous != null) previous.invalidate();
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                name, null, List.of(new SimpleGrantedAuthority(role)));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }
}
