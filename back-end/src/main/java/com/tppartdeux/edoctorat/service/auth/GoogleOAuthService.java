package com.tppartdeux.edoctorat.service.auth;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.tppartdeux.edoctorat.dto.auth.AuthProfResponse;
import com.tppartdeux.edoctorat.dto.auth.TokenResponse;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GoogleOAuthService {

    private final UserRepository userRepository;
    private final JwtTokenService jwtTokenService;

    private final GoogleIdTokenVerifier verifier;

    public Optional<AuthProfResponse> authenticateWithGoogle(String idTokenString) {
        try {
            if (idTokenString == null || idTokenString.isBlank() || idTokenString.length() > 16384) return Optional.empty();
            GoogleIdToken idToken = verifier.verify(idTokenString);
            if (idToken == null) {
                return Optional.empty();
            }

            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            if (email == null || email.isBlank()) return Optional.empty();
            String firstName = (String) payload.get("given_name");
            String lastName = (String) payload.get("family_name");


            // Find user by email
            User user = userRepository.findByEmail(email);
            if (user == null || !Boolean.TRUE.equals(user.getIsActive()) || user.getUserGroups() == null
                    || !Boolean.TRUE.equals(payload.getEmailVerified())) return Optional.empty();
            java.util.Set<String> autorises = java.util.Set.of("professeur", "directeur_labo", "directeur_ced",
                    "directeur_pole", "scolarite", "coordonnateur");
            List<String> roles = user.getUserGroups().stream()
                    .filter(m -> m.getGroup() != null && m.getGroup().getName() != null)
                    .map(m -> m.getGroup().getName().toLowerCase(java.util.Locale.ROOT))
                    .filter(autorises::contains).distinct()
                    .sorted(java.util.Comparator.comparingInt(r -> r.equals("directeur_labo") ? 0 : r.equals("professeur") ? 2 : 1))
                    .toList();
            if (roles.isEmpty()) return Optional.empty();
            String accessToken = jwtTokenService.generateAccessToken(user.getUsername(), roles);
            String refreshToken = jwtTokenService.generateRefreshToken(user.getUsername(), roles);

            // Determine primary role
            String primaryRole = roles.getFirst();

            // Build response
            TokenResponse tokenResponse = TokenResponse.builder()
                    .access(accessToken)
                    .refresh(refreshToken)
                    .role(primaryRole)
                    .groups(roles)
                    .email(email)
                    .build();

            AuthProfResponse response = AuthProfResponse.builder()
                    .email(email)
                    .prenom(firstName)
                    .nom(lastName)
                    .access(tokenResponse.getAccess())
                    .refresh(tokenResponse.getRefresh())
                    .role(tokenResponse.getRole())
                    .groups(tokenResponse.getGroups())
                    .build();

            return Optional.of(response);

        } catch (IOException | GeneralSecurityException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
