package com.tppartdeux.edoctorat.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.registration.ClientRegistrations;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.tppartdeux.edoctorat.security.JwtAuthenticationFilter;

import java.util.Arrays;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${google.client-id}")
    private String googleClientId;

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Value("${google.client-secret}")
    private String googleClientSecret;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .frameOptions(frameOptions -> frameOptions.sameOrigin()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error", "/api/login", "/api/token/refresh/", "/api/perform-password-reset/", "/api/register/**", "/api/verify-token/**",
                                "/api/verify-email/**", "/api/resend-verification/**", "/api/request-password-reset/**",
                                "/api/perform-password-reset/**", "/api/verify-is-prof/**", "/api/actuator/health", "/api/check-verification-status/*")
                        .permitAll()
                        .requestMatchers("/api/candidat-parcours/**").hasRole("CANDIDAT")
                        .requestMatchers("/api/exempleUsers", "/api/createDirecteurCed", "/api/createProfesseur",
                                "/api/createCandidat", "/api/test-registration", "/api/debug-user/**",
                                "/uploads/**", "/api/uploads/**").denyAll()
                        .requestMatchers("/api/flux/**").authenticated()
                        .requestMatchers("/api/pole/**", "/api/publier-liste-principale", "/api/publier-liste-attente", "/api/publication/**").hasRole("DIRECTEUR_POLE")
                        .requestMatchers(org.springframework.http.HttpMethod.GET,"/api/public/campagne", "/api/public/catalogue").permitAll()
                        .requestMatchers("/api/campagne").authenticated()
                        .requestMatchers("/api/candidat/**").hasRole("CANDIDAT")
                        .requestMatchers("/api/scolarite/**").hasRole("SCOLARITE")
                        .requestMatchers("/api/get-ced-*/", "/api/download-registration-report","/api/download-registration-report/").hasRole("DIRECTEUR_CED")
                        .requestMatchers("/api/get-all-*/",
                                "/api/publier-*/", "/api/publier-liste-*/", "/api/download-pole-registration-report/").hasRole("DIRECTEUR_POLE")
                        .requestMatchers("/api/directeur-labo/**", "/api/labo/**", "/api/labo_*",
                                "/api/labo_*/", "/api/commission/**", "/api/commission-with-details/",
                                "/api/sujetslabo/**", "/api/get-sujet-candidat/**").hasRole("DIRECTEUR_LABO")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/professeur/calendrier").authenticated()
                        .requestMatchers("/api/professeur/calendrier", "/api/professeur/calendrier/**").hasRole("DIRECTEUR_POLE")
                        .requestMatchers("/api/professeur/**", "/api/commissions/**", "/api/participant/",
                                "/api/examiner/", "/api/inscrits/", "/api/get-professeur-candidats/",
                                "/api/sujets/**").hasRole("PROFESSEUR")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        var origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
        if (origins.stream().anyMatch(origin -> origin.contains("*") || origin.equalsIgnoreCase("null"))) {
            throw new IllegalArgumentException("CORS requires explicit origins");
        }
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setExposedHeaders(java.util.List.of("Content-Disposition"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

}