package com.brandonkamga.lescracks.shared.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Which routes are open, and how a caller proves who they are: the session cookie of a local
 * sign-in (account module), or a bearer token Keycloak signed for Google/GitHub.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final String[] corsOrigins;

    public SecurityConfig(@Value("${app.cors.allowed-origins:http://localhost:5173}") String origins) {
        this.corsOrigins = origins.split(",");
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, KeycloakRoleConverter roleConverter,
                                    SecurityErrorWriter errors, List<AuthenticatedRequestFilter> afterAuthentication) throws Exception {
        for (AuthenticatedRequestFilter filter : afterAuthentication) {
            http.addFilterAfter(filter, AuthorizationFilter.class);
        }
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            // No CSRF token, yet the session cookie cannot be ridden: it is SameSite=Lax, so other
            // sites never send it on a write, and the CORS filter above answers 403 to any
            // Origin outside CORS_ORIGINS, lescracks.com subdomains included (SecurityConfigTest).
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            // Rejections happen in this chain, never in a controller, so the error body has
            // to be written here or the client gets a bare status and an empty response.
            .exceptionHandling(handling -> handling
                    .authenticationEntryPoint(errors)
                    .accessDeniedHandler(errors))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health", "/actuator/prometheus", "/error").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/seo/**", "/api/sitemap.xml").permitAll()
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()

                // Admin routes live under each domain, not under one /api/admin tree. Every
                // one of them also carries @PreAuthorize; this matcher is the second lock,
                // so a method someone forgets to annotate is still not an open door.
                .requestMatchers("/api/admin/**", "/api/*/admin", "/api/*/admin/**").hasRole("ADMIN")

                // Anyone may read the catalogue and check an attestation. Reading is what
                // brings people in; asking them to sign up first is what keeps them out.
                .requestMatchers(HttpMethod.GET, "/api/events", "/api/events/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/events/*/views", "/api/resources/*/views", "/api/lessons/*/views").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/certificates/verify/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/members/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/courses", "/api/courses/*", "/api/courses/*/lessons/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/exams", "/api/exams/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/courses/questions/*/answer").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/resources", "/api/resources/*").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/categories", "/api/tags", "/api/figures").permitAll()
                .requestMatchers("/api/files/**").permitAll()
                // Anyone sees the door; what is behind it (collection, pass) is for members. The browser
                // downloads the files without a bearer token: the use case asks them for a member's pass.
                .requestMatchers(HttpMethod.GET, "/api/surprise", "/api/surprise/archive",
                        "/api/surprise/items/*/cover", "/api/surprise/items/*/file").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/resources/*/likes", "/api/resources/*/comments", "/api/lessons/*/comments").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/newsletter/public/subscribe", "/api/newsletter/public/confirm", "/api/newsletter/public/unsubscribe").permitAll()

                .anyRequest().authenticated())
            // The resource server keeps its own pair, or a bad token would answer with the
            // bare bearer-token default instead of the body every other failure uses.
            .oauth2ResourceServer(oauth -> oauth
                    .jwt(jwt -> jwt.jwtAuthenticationConverter(roleConverter))
                    .authenticationEntryPoint(errors)
                    .accessDeniedHandler(errors));

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(corsOrigins));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
