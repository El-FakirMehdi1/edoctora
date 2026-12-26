package com.tppartdeux.edoctorat.service.auth;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.jackson2.JacksonFactory;
import com.tppartdeux.edoctorat.dto.auth.AuthProfResponse;
import com.tppartdeux.edoctorat.dto.auth.TokenResponse;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.auth.UserGroups;
import com.tppartdeux.edoctorat.model.auth.Group;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.auth.GroupRepository;
import com.tppartdeux.edoctorat.repository.auth.UserGroupRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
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
    
    @Value("${google.client-id}")
    private String clientId;
    
    public Optional<AuthProfResponse> authenticateWithGoogle(String idTokenString) {
        try {
            
            // Verify the ID token
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), JacksonFactory.getDefaultInstance())
                    .setAudience(List.of(clientId))
                    .build();
            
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
            if (user.getUserGroups().stream().noneMatch(g -> g.getGroup() != null
                    && autorises.contains(g.getGroup().getName().toLowerCase(java.util.Locale.ROOT)))) {
                return Optional.empty();
            }

            List<String> roles = user.getUserGroups().stream()
                .filter(userGroup -> userGroup.getGroup() != null)
                .map(userGroup -> userGroup.getGroup().getName())
                .toList();
            
            String accessToken = jwtTokenService.generateAccessToken(email, roles);
            String refreshToken = jwtTokenService.generateRefreshToken(email);
            
            // Determine primary role
            String primaryRole = roles.isEmpty() ? "professeur" : roles.get(0);
            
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
            
        } catch (IOException | GeneralSecurityException e) {
            return Optional.empty();
        }
    }
}
