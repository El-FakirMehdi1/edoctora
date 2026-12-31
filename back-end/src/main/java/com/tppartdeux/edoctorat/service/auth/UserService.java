package com.tppartdeux.edoctorat.service.auth;

import com.tppartdeux.edoctorat.dto.auth.*;
import com.tppartdeux.edoctorat.model.auth.Group;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.auth.UserGroups;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.professeur.Ced;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.repository.auth.GroupRepository;
import com.tppartdeux.edoctorat.repository.auth.UserGroupRepository;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;
import com.tppartdeux.edoctorat.repository.professeur.CedRepository;
import com.tppartdeux.edoctorat.repository.professeur.ProfesseurRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@Transactional
public class UserService {

    @Autowired
    private org.springframework.core.env.Environment environment;

    private boolean allowProfessorPassword() {
        return environment.matchesProfiles("dev") && environment.getActiveProfiles().length <= 1
                && environment.getProperty("auth.allow-professor-password", Boolean.class, false);
    }


    @Autowired
    private UserRepository userRepository;
    @Autowired
    CedRepository cedRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtTokenService jwtTokenService;
    @Autowired
    private CandidatRepository candidatRepository;
    @Autowired
    private ProfesseurRepository professeurRepository;
    @Autowired
    private GroupRepository groupRepository;
    @Autowired
    private UserGroupRepository userGroupRepository;

    @Autowired
    private SendGridEmailService emailSenderService;

    @Autowired
    private GoogleOAuthService googleOAuthService;

    public Optional<AuthProfResponse> verifyProfessor(String token) {
        return googleOAuthService.authenticateWithGoogle(token);
    }

    public Optional<TokenResponse> unifiedLogin(String email, String password) {
        if (email == null || password == null) return Optional.empty();
        User user = userRepository.findByEmail(email);
        if (user == null || user.getPassword() == null || password == null) return Optional.empty();

        if (!passwordEncoder.matches(password, user.getPassword())) {
            return Optional.empty();
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new RuntimeException("EMAIL_NOT_VERIFIED");
        }

        if (user.getUserGroups() == null || user.getUserGroups().isEmpty()) {
            return Optional.empty();
        }

        boolean allowProfessor = allowProfessorPassword();
        // Explicit local opt-in for a single lab director fixture. The group is still required.
        boolean localDirector = environment.matchesProfiles("dev & !prod & !production")
                && environment.getActiveProfiles().length <= 1
                && user.getEmail().equalsIgnoreCase(environment.getProperty("auth.local-lab-director-email", ""));
        java.util.List<String> userGroups = user.getUserGroups().stream()
                .filter(g -> g.getGroup() != null && g.getGroup().getName() != null)
                .map(g -> g.getGroup().getName().toLowerCase(java.util.Locale.ROOT))
                .filter(r -> (!r.equals("directeur_labo") || localDirector) && (allowProfessor || !r.equals("professeur")))
                .distinct().sorted().toList();
        if (userGroups.isEmpty()) return Optional.empty();
        String accessToken = jwtTokenService.generateAccessToken(user.getUsername(), userGroups);
        String refreshToken = jwtTokenService.generateRefreshToken(user.getUsername(), userGroups);

        String primaryRole = userGroups.isEmpty() ? "candidat" : userGroups.get(0);

        TokenResponse response = TokenResponse.builder()
                .access(accessToken)
                .refresh(refreshToken)
                .role(primaryRole)
                .groups(userGroups)
                .email(user.getEmail())
                .build();
        return Optional.of(response);
    }

    public Optional<UserInfoResponse> getUserInfoFromToken(String accessToken, String role) {
        try {
            if (!jwtTokenService.validateToken(accessToken)) return Optional.empty();
            String identifier = jwtTokenService.getUsernameFromToken(accessToken);
            User user = userRepository.findByUsername(identifier);
            if (user == null) {
                user = userRepository.findByEmail(identifier);
            }
            if (user == null || role == null || role.isBlank()) return Optional.empty();

            String demande = "ced".equalsIgnoreCase(role) ? "directeur_ced" : role;
            if (!Boolean.TRUE.equals(user.getIsActive()) || user.getUserGroups() == null
                    || user.getUserGroups().stream().noneMatch(g -> g.getGroup() != null
                            && demande.equalsIgnoreCase(g.getGroup().getName()))) return Optional.empty();
            var rolesSession = jwtTokenService.rolesSignes(accessToken);
            if (!rolesSession.contains(demande.toLowerCase(java.util.Locale.ROOT))) return Optional.empty();
            switch (demande.toLowerCase(java.util.Locale.ROOT)) {
                case "candidat":
                    Candidat candidat = candidatRepository.findByUser(user).orElse(null);
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .pathPhoto(candidat != null ? candidat.getPathPhoto() : null)
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
                case "ced":
                case "directeur_ced":
                    Professeur profForCed = professeurRepository.findByUser(user).orElse(null);
                    String cedPathPhoto = null;
                    if (profForCed != null) {
                        List<Ced> ceds = cedRepository.findByDirecteur(profForCed);
                        if (ceds != null && !ceds.isEmpty()) {
                            cedPathPhoto = ceds.get(0).getPathImage();
                        }
                    }
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .pathPhoto(cedPathPhoto)
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
                case "directeur_pole":
                    Professeur profForPole = professeurRepository.findByUser(user).orElse(null);
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .pathPhoto(profForPole != null ? profForPole.getPathPhoto() : null)
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
                case "directeur_labo":
                    Professeur profForLabo = professeurRepository.findByUser(user).orElse(null);
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .pathPhoto(profForLabo != null ? profForLabo.getPathPhoto() : null)
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
                case "professeur":
                    Professeur professeur = professeurRepository.findByUser(user).orElse(null);
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .pathPhoto(professeur != null ? professeur.getPathPhoto() : null)
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
                default:
                    return Optional.of(UserInfoResponse.builder()
                            .nom(user.getLastName())
                            .prenom(user.getFirstName())
                            .email(user.getEmail())
                            .groups(user.getUserGroups().stream()
                                    .filter(ug -> ug.getGroup() != null)
                                    .map(userGroup -> userGroup.getGroup().getName())
                                    .filter(r -> rolesSession.contains(r.toLowerCase(java.util.Locale.ROOT)))
                                    .toList())
                            .build());
            }
        } catch (Exception e) {

            return Optional.empty();
        }
    }

    public Optional<String> refreshAccessToken(String refreshToken) {
        try {
            if (!jwtTokenService.validateRefreshToken(refreshToken)) return Optional.empty();
            String identifier = jwtTokenService.getUsernameFromToken(refreshToken);
            User user = userRepository.findByUsername(identifier);
            if (user == null) user = userRepository.findByEmail(identifier);
            if (user == null || !Boolean.TRUE.equals(user.getIsActive())) return Optional.empty();
            var initial = jwtTokenService.rolesSignes(refreshToken);
            java.util.List<String> actifs = user.getUserGroups().stream().filter(m -> m.getGroup() != null)
                    .map(m -> m.getGroup().getName().toLowerCase(java.util.Locale.ROOT))
                    .filter(initial::contains).distinct().sorted().toList();
            if (actifs.isEmpty()) return Optional.empty();
            String newAccessToken = jwtTokenService.generateAccessToken(user.getUsername(), actifs);
            return Optional.of(newAccessToken);
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    public Optional<PreRegistrationResponse> verifyPreRegistrationToken(String token) {
        return Optional.of(PreRegistrationResponse.builder()
                .nom("Test").prenom("User").email("test@example.com").build());
    }

    @org.springframework.transaction.annotation.Transactional
    public void registerCandidat(Map<String, Object> payload) {
        if (!(payload.get("password") instanceof String valeur) || valeur.isBlank() || valeur.length() < 8
                || valeur.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Mot de passe requis : au moins 8 caracteres et 72 octets maximum");
        }
        String email = (String) payload.get("email");
        if (email != null) email = email.strip().toLowerCase(java.util.Locale.ROOT);
        String password = (String) payload.get("password");
        String nom = (String) payload.get("nom");
        String prenom = (String) payload.get("prenom");

        if (email == null || email.trim().isEmpty()) throw new RuntimeException("Email is required");
        if (password == null || password.trim().isEmpty()) throw new RuntimeException("Password is required");
        if (nom == null || nom.trim().isEmpty()) throw new RuntimeException("Nom is required");
        if (prenom == null || prenom.trim().isEmpty()) throw new RuntimeException("Prenom is required");

        if (userRepository.existsByEmail(email)) throw new RuntimeException("Email already registered");

        User user = User.builder()
                .username(email)
                .email(email)
                .password(passwordEncoder.encode(password))
                .firstName(prenom)
                .lastName(nom)
                .isActive(false)
                .isStaff(false)
                .isSuperuser(false)
                .dateJoined(LocalDateTime.now())
                .build();

        user = userRepository.save(user);

        Group candidatGroup = groupRepository.findByName("candidat")
                .orElseGet(() -> {
                    Group newGroup = Group.builder().name("candidat").build();
                    return groupRepository.save(newGroup);
                });
        UserGroups userGroup = UserGroups.builder()
                .user(user)
                .group(candidatGroup)
                .build();
        userGroupRepository.save(userGroup);

        try {
            String verificationToken = jwtTokenService.generateEmailVerificationToken(email);
            String fullName = prenom + " " + nom;
            emailSenderService.sendEmailVerification(email, fullName, verificationToken);
        } catch (Exception e) {
            throw new IllegalStateException("Envoi du courriel de verification impossible", e);
        }
    }

    public boolean verifie(String email) {
        User compte = userRepository.findByEmail(email);
        return compte != null && Boolean.TRUE.equals(compte.getIsActive());
    }

    public void verifyEmail(String token) {
        try {

            String email = jwtTokenService.getEmailFromVerificationToken(token);
            User user = userRepository.findByEmail(email);
            if (user == null) throw new RuntimeException("User not found");
            if (Boolean.TRUE.equals(user.getIsActive())) return;

            user.setIsActive(true);
            userRepository.save(user);

            try {
                String fullName = user.getFirstName() + " " + user.getLastName();
                emailSenderService.sendWelcomeEmail(user.getEmail(), fullName);
            } catch (Exception e) {

            }
        } catch (Exception e) {
            throw new RuntimeException("Email verification failed: ");
        }
    }

    public void resendVerificationEmail(String email) {
        User user = userRepository.findByEmail(email);
        if (user == null) throw new RuntimeException("User not found");
        if (user.getIsActive()) throw new RuntimeException("Email already verified");

        String verificationToken = jwtTokenService.generateEmailVerificationToken(email);
        try {
            String fullName = user.getFirstName() + " " + user.getLastName();
            emailSenderService.sendEmailVerification(email, fullName, verificationToken);
        } catch (Exception e) {
            throw new RuntimeException("Failed to send verification email");
        }
    }

    public void requestPasswordReset(String email, String redirectUrl) {
        User user = userRepository.findByEmail(email);
        if (user == null) return;
        String resetToken = jwtTokenService.generatePasswordResetToken(email);
        try {
            emailSenderService.sendPasswordResetEmail(email, resetToken);
        } catch (Exception e) {

        }
    }

    public void performPasswordReset(String newPassword, String token) {
        try {

            String email = jwtTokenService.getEmailFromPasswordResetToken(token);
            User user = userRepository.findByEmail(email);
            if (user == null) throw new RuntimeException("User not found");
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);
        } catch (Exception e) {
            throw new RuntimeException("Password reset failed: ");
        }
    }

    public Optional<User> findById(Integer id) {
        return userRepository.findById(id);
    }

    public Optional<User> findByUsername(String username) {
        try {
            User user = userRepository.findByUsername(username);
            return Optional.ofNullable(user != null ? user : userRepository.findByEmail(username));
        } catch (Exception e) {

        }
        return Optional.empty();
    }

    public Optional<User> findByEmail(String email) {
        try {
            User user = userRepository.findByEmail(email);
            return Optional.ofNullable(user);
        } catch (Exception e) {

        }
        return Optional.empty();
    }

    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username);
    }

    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    public void createExampleUsers(String email, String password) {
        if (userRepository.existsByEmail(email)) return;
        User user = User.builder()
                .username(email).email(email).password(passwordEncoder.encode(password))
                .firstName("NameExample").lastName("LastNameExample")
                .isActive(true).isStaff(true).isSuperuser(false).dateJoined(LocalDateTime.now()).build();
        userRepository.save(user);
    }

    public void createDirecteurCedUser(String email, String password) {
        if (userRepository.existsByEmail(email)) return;
        User user = User.builder()
                .username(email).email(email).password(passwordEncoder.encode(password))
                .firstName("DirecteurCED").lastName("Test")
                .isActive(true).isStaff(true).isSuperuser(false).dateJoined(LocalDateTime.now()).build();
        userRepository.save(user);

        Group directeurCedGroup = groupRepository.findByName("directeur_ced")
                .orElseGet(() -> groupRepository.save(Group.builder().name("directeur_ced").build()));
        userGroupRepository.save(UserGroups.builder().user(user).group(directeurCedGroup).build());
    }

    public void createProfesseurUser(String email, String password, String firstName, String lastName) {
        if (userRepository.existsByEmail(email)) return;
        User user = User.builder()
                .username(email).email(email).password(passwordEncoder.encode(password))
                .firstName(firstName).lastName(lastName)
                .isActive(true).isStaff(true).isSuperuser(false).dateJoined(LocalDateTime.now()).build();
        userRepository.save(user);

        Group professeurGroup = groupRepository.findByName("professeur")
                .orElseGet(() -> groupRepository.save(Group.builder().name("professeur").build()));
        userGroupRepository.save(UserGroups.builder().user(user).group(professeurGroup).build());
    }

    public void createCandidatUser(String email, String password, String firstName, String lastName) {
        if (userRepository.existsByEmail(email)) return;
        User user = User.builder()
                .username(email).email(email).password(passwordEncoder.encode(password))
                .firstName(firstName).lastName(lastName)
                .isActive(true).isStaff(false).isSuperuser(false).dateJoined(LocalDateTime.now()).build();
        userRepository.save(user);

        Group candidatGroup = groupRepository.findByName("candidat")
                .orElseGet(() -> groupRepository.save(Group.builder().name("candidat").build()));
        userGroupRepository.save(UserGroups.builder().user(user).group(candidatGroup).build());
    }
}
