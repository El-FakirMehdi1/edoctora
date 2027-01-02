package com.tppartdeux.edoctorat;

import org.junit.jupiter.api.Test;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.professeur.*;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"jwt.secret=${random.uuid}${random.uuid}",
        "spring.config.location=file:./src/main/resources/application.properties",
        "spring.profiles.active=test", "app.frontend.url=http://localhost:3000",
        "spring.datasource.username=sa", "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.sql.init.mode=never",
        "spring.jpa.properties.hibernate.hbm2ddl.halt_on_error=true", "logging.level.root=ERROR",
        "spring.datasource.url=jdbc:h2:mem:admission;MODE=MySQL;DB_CLOSE_DELAY=-1;NON_KEYWORDS=USER,GROUP,YEAR,VALUE,KEY",
        "spring.datasource.driver-class-name=org.h2.Driver", "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect"})
class EDoctoratApplicationTests {
    @org.springframework.beans.factory.annotation.Autowired
    org.springframework.beans.factory.config.AutowireCapableBeanFactory factory;


    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.professeur.DirecteurLaboController directionApi;

    @org.springframework.test.context.bean.override.mockito.MockitoBean com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier google;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.auth.GoogleOAuthService oauth;
    @org.springframework.beans.factory.annotation.Autowired org.springframework.security.crypto.password.PasswordEncoder encodeur;

    @org.springframework.beans.factory.annotation.Autowired
    com.tppartdeux.edoctorat.controller.condidat.ScolariteController scolarite;

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.SujetService sujets;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.DtoMapperService mapper;

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.professeur.FluxController flux;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.professeur.DirecteurPoleController pole;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.professeur.DirecteurCedController cedApi;

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.DirecteurPoleCalendrierService planning;

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.PvGlobalService pvPole;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.RapportCommissionService rapportsPole;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void campagneDiffuseeSansChevauchement() {
        var date = java.time.LocalDate.now(DirecteurPoleCalendrier.ZONE);
        var fenetre = DirecteurPoleCalendrier.builder().action("Publication des sujets").pour("Tous")
                .dateDebut(date).dateFin(date.plusDays(1)).heureDebut(java.time.LocalTime.MIN)
                .heureFin(java.time.LocalTime.NOON).build();
        planning.create(fenetre);
        assertEquals("SUJETS", fenetre.getAction());
        assertFalse(fenetre.getDiffuse());
        assertFalse(fenetre.ouverteA(fenetre.debut().toInstant()));
        planning.diffuser();
        em.flush();
        em.clear();
        var publiee = planning.findById(fenetre.getId()).orElseThrow();
        assertTrue(publiee.getDiffuse());
        assertTrue(publiee.ouverteA(publiee.debut().toInstant()));
        assertFalse(publiee.ouverteA(publiee.fin().toInstant()));
        var conflit = DirecteurPoleCalendrier.builder().action("CANDIDATURES").pour("Tous")
                .dateDebut(date).dateFin(date.plusDays(1)).heureDebut(java.time.LocalTime.NOON)
                .heureFin(java.time.LocalTime.of(18,0)).build();
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->planning.create(conflit));
    }

    private org.springframework.security.core.Authentication connexion(String nom, String role) {
        var auth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                nom, null, java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_"+role)));
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(auth);
        return auth;
    }

    @Test
    void contexteUtiliseLaBaseIsolee() {
        em.unwrap(org.hibernate.Session.class).doWork(c -> assertTrue(c.getMetaData().getURL().startsWith("jdbc:h2:mem:")));
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void googleExigeCompteVerifieEtGroupesEffectifs() throws Exception {
        var preuve = org.mockito.Mockito.mock(com.google.api.client.googleapis.auth.oauth2.GoogleIdToken.class);
        var payload = new com.google.api.client.googleapis.auth.oauth2.GoogleIdToken.Payload();
        payload.setEmail("compte-multiple@example.invalid");
        payload.set("given_name", "Google");
        payload.set("family_name", "Externe");
        payload.setEmailVerified(true);
        org.mockito.Mockito.when(preuve.getPayload()).thenReturn(payload);
        org.mockito.Mockito.when(google.verify("reponse-de-test")).thenReturn(preuve);
        assertTrue(oauth.authenticateWithGoogle("").isEmpty());
        assertTrue(oauth.authenticateWithGoogle("invalide").isEmpty());
        assertTrue(oauth.authenticateWithGoogle("reponse-de-test").isEmpty());
        String codeLocal = java.util.UUID.randomUUID().toString();
        User user = new User();
        user.setFirstName("PrenomLocal");
        user.setLastName("NOMLOCAL");
        user.setUsername("compte-multiple-test");
        user.setEmail("compte-multiple@example.invalid");
        user.setPassword(encodeur.encode(codeLocal));
        user.setDateJoined(java.time.LocalDateTime.now());
        user.setIsSuperuser(false);
        user.setIsStaff(true);
        user.setIsActive(true);
        em.persist(user);
        var candidat = com.tppartdeux.edoctorat.model.auth.Group.builder().name("candidat").build();
        em.persist(candidat);
        em.persist(com.tppartdeux.edoctorat.model.auth.UserGroups.builder().user(user).group(candidat).build());
        em.flush();
        em.clear();
        assertTrue(oauth.authenticateWithGoogle("reponse-de-test").isEmpty());
        var enseignant = com.tppartdeux.edoctorat.model.auth.Group.builder().name("professeur").build();
        var directeur = com.tppartdeux.edoctorat.model.auth.Group.builder().name("directeur_labo").build();
        em.persist(enseignant);
        em.persist(directeur);
        User compte = em.find(User.class, user.getId());
        em.persist(com.tppartdeux.edoctorat.model.auth.UserGroups.builder().user(compte).group(enseignant).build());
        var droit = com.tppartdeux.edoctorat.model.auth.UserGroups.builder().user(compte).group(directeur).build();
        em.persist(droit);
        em.flush();
        em.clear();
        payload.setEmailVerified(false);
        assertTrue(oauth.authenticateWithGoogle("reponse-de-test").isEmpty());
        payload.setEmailVerified(true);
        var session = oauth.authenticateWithGoogle("reponse-de-test").orElseThrow();
        assertEquals("PrenomLocal", session.getPrenom());
        assertEquals("NOMLOCAL", session.getNom());
        em.flush();
        em.clear();
        var profil = em.find(User.class, user.getId());
        assertEquals("PrenomLocal", profil.getFirstName());
        assertEquals("NOMLOCAL", profil.getLastName());
        assertEquals("directeur_labo", session.getRole());
        assertEquals(java.util.Set.of("professeur", "directeur_labo"), jwt.rolesSignes(session.getAccess()));
        assertTrue(comptes.getUserInfoFromToken(session.getAccess(), "professeur").isPresent());
        assertTrue(comptes.getUserInfoFromToken(session.getAccess(), "directeur_pole").isEmpty());
        assertTrue(comptes.getUserInfoFromToken(session.getAccess(), "candidat").isEmpty());
        assertTrue(comptes.refreshAccessToken(session.getAccess()).isEmpty());
        assertTrue(comptes.unifiedLogin(user.getEmail(), "incorrect").isEmpty());
        var local = comptes.unifiedLogin(user.getEmail(), codeLocal).orElseThrow();
        assertEquals(java.util.Set.of("candidat"), jwt.rolesSignes(local.getAccess()));
        assertTrue(comptes.getUserInfoFromToken(local.getAccess(), "professeur").isEmpty());
        assertEquals(java.util.Set.of("candidat"), jwt.rolesSignes(comptes.refreshAccessToken(local.getRefresh()).orElseThrow()));
        assertTrue(comptes.getUserInfoFromToken(local.getAccess(), "directeur_labo").isEmpty());
        var service = factory.createBean(com.tppartdeux.edoctorat.service.auth.UserService.class);
        var settings = new org.springframework.mock.env.MockEnvironment();
        org.springframework.test.util.ReflectionTestUtils.setField(service, "environment", settings);
        settings.setActiveProfiles("dev");
        assertEquals(java.util.Set.of("candidat"), jwt.rolesSignes(service.unifiedLogin(user.getEmail(), codeLocal).orElseThrow().getAccess()));
        settings.setProperty("auth.allow-professor-password", "true");
        settings.setDefaultProfiles("dev");
        settings.setActiveProfiles();
        var defaultLogin = service.unifiedLogin(user.getEmail(), codeLocal).orElseThrow();
        assertEquals(java.util.Set.of("candidat", "professeur"), jwt.rolesSignes(defaultLogin.getAccess()));
        for (String profile : java.util.List.of("prod", "dev", "test")) {
            settings.setActiveProfiles(profile);
            var login = service.unifiedLogin(user.getEmail(), codeLocal).orElseThrow();
            var expected = !profile.equals("dev") ? java.util.Set.of("candidat")
                    : java.util.Set.of("candidat", "professeur");
            assertEquals(expected, jwt.rolesSignes(login.getAccess()));
            assertTrue(service.getUserInfoFromToken(login.getAccess(), "directeur_labo").isEmpty());
            assertEquals(expected, jwt.rolesSignes(service.refreshAccessToken(login.getRefresh()).orElseThrow()));
        }
        // Detacher le compte pour eviter de recreer le lien par cascade lors du flush.
        em.clear();
        em.remove(em.getReference(com.tppartdeux.edoctorat.model.auth.UserGroups.class, droit.getId()));
        em.flush();
        em.clear();
        assertEquals(java.util.Set.of("professeur"), jwt.rolesSignes(comptes.refreshAccessToken(session.getRefresh()).orElseThrow()));
        em.find(User.class, user.getId()).setIsActive(false);
        em.flush();
        em.clear();
        assertTrue(oauth.authenticateWithGoogle("reponse-de-test").isEmpty());
        assertTrue(comptes.refreshAccessToken(session.getRefresh()).isEmpty());
    }


    @org.springframework.beans.factory.annotation.Autowired jakarta.persistence.EntityManager em;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.professeur.DossierController dossiersApi;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.auth.UserService comptes;
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    com.tppartdeux.edoctorat.service.auth.SendGridEmailService courrier;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void activationRequiseEtPasDePrivilegeParInscription() {
        String adresse = "candidature@example.invalid";
        String mot = java.util.UUID.randomUUID().toString();
        comptes.registerCandidat(java.util.Map.of("nom", "Test", "prenom", "Essai",
                "email", adresse, "password", mot, "role", "professeur"));
        em.flush();
        em.clear();
        assertFalse(comptes.verifie(adresse));
        var code = org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(courrier).sendEmailVerification(org.mockito.ArgumentMatchers.eq(adresse),
                org.mockito.ArgumentMatchers.anyString(), code.capture());
        comptes.verifyEmail(code.getValue());
        assertTrue(comptes.verifie(adresse));
        var connexion = comptes.unifiedLogin(adresse, mot).orElseThrow();
        assertEquals(java.util.List.of("candidat"), connexion.getGroups());
        assertTrue(comptes.getUserInfoFromToken(connexion.getAccess(), "professeur").isEmpty());
    }
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.CommissionService service;

    @org.springframework.beans.factory.annotation.Autowired
    com.tppartdeux.edoctorat.controller.professeur.ProfesseurController professeurApi;
    @org.springframework.beans.factory.annotation.Autowired
    com.tppartdeux.edoctorat.controller.professeur.CoordonnateurController coordonnateurApi;

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.security.JwtTokenService jwt;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.ImportSujets importSujets;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.ExaminerService examens;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.candidat.NotificationService notifications;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void validationEtSujetsApresRelecture() throws Exception {
        User user = new User();
        user.setUsername("directeur-test");
        user.setEmail("directeur@example.invalid");
        user.setPassword("fixture");
        user.setDateJoined(java.time.LocalDateTime.now());
        user.setIsSuperuser(true);
        user.setIsStaff(true);
        user.setIsActive(true);
        em.persist(user);
        Professeur prof = new Professeur();
        prof.setUser(user);
        prof.setEtablissementId("TEST");
        prof.setNombreEncadrer(0);
        prof.setNombreProposer(0);
        em.persist(prof);
        Ced centre = new Ced();
        centre.setTitre("Sciences");
        centre.setDirecteur(prof);
        em.persist(centre);
        Laboratoire labo = new Laboratoire();
        labo.setNomLaboratoire("Laboratoire test");
        labo.setDirecteur(prof);
        labo.setCed(centre);
        labo.setEtablissementId("TEST");
        em.persist(labo);
        prof.setLabo(labo);
        FormationDoctorale formation = new FormationDoctorale();
        formation.setTitre("Informatique");
        formation.setCed(centre);
        formation.setEtablissementId("TEST");
        formation.setCoordonnateur(prof);
        em.persist(formation);
        Sujet sujet = new Sujet();
        sujet.setTitre("Sujet sans examen");
        sujet.setPublier(false);
        sujet.setProfesseur(prof);
        sujet.setFormationDoctorale(formation);
        var debutDepot = java.time.LocalDateTime.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
        em.persist(sujet);
        em.flush();
        // Le schéma historique peut stocker les dates à la seconde.
        em.refresh(sujet);
        var depot = sujet.getDateDepot();
        assertNotNull(depot);
        assertFalse(depot.isBefore(debutDepot));
        assertFalse(depot.isAfter(java.time.LocalDateTime.now()));
        Commission commission = new Commission();
        commission.setLabo(labo);
        commission.setDateCommission(java.time.LocalDate.now().plusDays(2));
        commission.setHeure(java.time.LocalTime.NOON);
        commission.setLieu("A");
        var catalogue = factory.getBean(com.tppartdeux.edoctorat.repository.professeur.SujetRepository.class);
        assertFalse(catalogue.sujetsEnCommission(prof).contains(sujet.getId()));
        commission.getSujets().add(sujet);
        em.persist(commission);
        em.flush();
        assertTrue(catalogue.sujetsEnCommission(prof).contains(sujet.getId()));
        em.clear();
        service.valider(commission.getId(), prof.getId());
        em.flush();
        em.clear();
        var depose = em.find(Sujet.class, sujet.getId());
        assertEquals(depot, sujets.mapSujet(depose).getDateDepot());
        depose.setDescription("Modification");
        em.flush();
        em.clear();
        assertEquals(depot, mapper.toSujetResponse(em.find(Sujet.class, sujet.getId())).getDateDepot());
        Commission relue = service.findById(commission.getId()).orElseThrow();
        assertEquals(StatutCommission.VALIDEE, relue.getStatut());
        assertEquals(1, relue.getSujets().size());
        assertEquals(sujet.getId(), relue.getSujets().getFirst().getId());
        assertThrows(SecurityException.class, () -> service.valider(relue.getId(), -1L));

        var auth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                user.getUsername(), null, java.util.List.of(
                    new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_PROFESSEUR")));
        var contexte = org.springframework.security.core.context.SecurityContextHolder.createEmptyContext();
        contexte.setAuthentication(auth);
        org.springframework.security.core.context.SecurityContextHolder.setContext(contexte);
        try {
            assertTrue(sujets.findAllForProfesseur().stream().anyMatch(s -> s.getId().equals(sujet.getId()) && s.isEnCommission()));
            assertFalse(sujets.supprimerBrouillon(sujet.getId()));
            var libre = Sujet.builder().titre("Brouillon de test").publier(false)
                    .formationDoctorale(em.getReference(FormationDoctorale.class, formation.getId()))
                    .professeur(em.getReference(Professeur.class, prof.getId())).build();
            em.persist(libre);
            em.flush();
            assertTrue(sujets.supprimerBrouillon(libre.getId()));
            assertTrue(sujets.findById(libre.getId()).isEmpty());
            assertEquals(403, professeurApi.downloadSujetPV(commission.getId(), sujet.getId(), auth).getStatusCode().value());
            em.persist(CommissionProfesseurs.builder().commission(relue)
                    .professeur(em.getReference(Professeur.class, prof.getId())).build());
            em.flush();
            var pv = professeurApi.downloadSujetPV(commission.getId(), sujet.getId(), auth);
            assertEquals(200, pv.getStatusCode().value());
            assertNotNull(pv.getBody());
            assertEquals(403, professeurApi.downloadSujetPV(commission.getId(), -1L, auth).getStatusCode().value());
            assertThrows(org.springframework.security.access.AccessDeniedException.class,
                    () -> coordonnateurApi.inscrits(auth));
            var pays = new com.tppartdeux.edoctorat.model.candidat.Pays();
            pays.setNom("Test");
            em.persist(pays);
            var candidat = new com.tppartdeux.edoctorat.model.candidat.Candidat();
            candidat.setUser(em.getReference(User.class, user.getId()));
            candidat.setPays(pays);
            candidat.setCne("TEST");
            candidat.setCin("TEST");
            candidat.setVilleDeNaissance("TEST");
            candidat.setVille("TEST");
            candidat.setDateDeNaissance(java.time.LocalDate.of(2000,1,1));
            candidat.setFonctionaire(false);
            em.persist(candidat);
            em.flush();
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> dossiersApi.pieces(candidat.getCne(), auth));
            // Le même dossier passe chronologiquement de la publication du sujet au choix final.
            var jour = java.time.LocalDate.now(DirecteurPoleCalendrier.ZONE);
            var publicApi = factory.getBean(com.tppartdeux.edoctorat.controller.professeur.CataloguePublicController.class);
            assertTrue(publicApi.catalogue().sujets().isEmpty());
            var phaseSujets = DirecteurPoleCalendrier.builder().action("SUJETS").diffuse(true).pour("Tous")
                    .dateDebut(jour.minusDays(1)).dateFin(jour.plusDays(1)).build();
            em.persist(phaseSujets);
            var direction = connexion(user.getUsername(), "DIRECTEUR_POLE");
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> pole.publierSujets(java.util.Set.of(sujet.getId(),-1L)));
            assertFalse(em.find(Sujet.class,sujet.getId()).getPublier());
            var cible = java.util.Set.of(sujet.getId());
            assertEquals(1, pole.publierSujets(cible).get("nombrePublies"));
            var offre = publicApi.catalogue().sujets().getFirst();
            assertEquals(sujet.getId(), offre.id());
            assertEquals(labo.getId(), offre.laboId());
            assertEquals(formation.getId(), offre.formationId());
            em.flush();
            assertEquals(0, pole.publierSujets(cible).get("nombrePublies"));
            phaseSujets.setDateFin(jour.minusDays(1));
            var fenetre = DirecteurPoleCalendrier.builder().action("CANDIDATURES").diffuse(true).pour("Tous")
                    .dateDebut(jour.minusDays(1)).dateFin(jour.plusDays(1)).build();
            em.persist(fenetre);
            var authCandidat = connexion(user.getUsername(),"CANDIDAT");
            contexte.setAuthentication(authCandidat);
            String jetonCandidat = "Bearer " + jwt.generateAccessToken(user.getUsername(), java.util.List.of("candidat"));
            var candidatureSujet = java.util.Map.<String,Object>of("sujet",sujet.getId());
            ajouterDiplome(candidat,"BAC",jour);
            assertEquals(403, espace.postuler(jetonCandidat,candidatureSujet).getStatusCode().value());
            ajouterDiplome(candidat,"INGENIEUR",jour);
            assertEquals(201, espace.postuler(jetonCandidat,candidatureSujet).getStatusCode().value());
            var candidature = em.createQuery("select p from Postuler p where p.candidat=:c",
                    com.tppartdeux.edoctorat.model.candidat.Postuler.class)
                    .setParameter("c",candidat).getSingleResult();
            var confirmation = java.util.Map.<String,Object>of("postulationIds", java.util.List.of(candidature.getId()));
            var releve = em.createQuery("select a from Annexe a where a.diplome.type='INGENIEUR' and a.typeAnnexe='RELEVE'",
                    com.tppartdeux.edoctorat.model.candidat.Annexe.class).getSingleResult();
            releve.setTypeAnnexe("AUTRE");
            em.flush();
            assertEquals(403, espace.confirmPostulations(jetonCandidat,confirmation).getStatusCode().value());
            releve.setTypeAnnexe("RELEVE");
            em.flush();
            assertEquals(200, espace.confirmPostulations(jetonCandidat,confirmation).getStatusCode().value());
            fenetre.setDateFin(jour.minusDays(1));
            contexte.setAuthentication(auth);
            em.flush();
            for (String phase : java.util.List.of("CONVOCATIONS", "ENTRETIENS"))
                em.persist(DirecteurPoleCalendrier.builder().action(phase).diffuse(true).pour("Professeur")
                    .dateDebut(java.time.LocalDate.now().minusDays(1)).dateFin(java.time.LocalDate.now().plusDays(3)).build());
            var requete = new com.tppartdeux.edoctorat.dto.professeur.SendConvocationRequest();
            requete.setPostulerIds(java.util.List.of(candidature.getId(), -1L));
            String bearer = "Bearer " + jwt.generateAccessToken(user.getUsername(), java.util.List.of("professeur"));
            assertEquals(403, professeurApi.sendConvocations(commission.getId(), sujet.getId(), requete, bearer)
                    .getStatusCode().value());
            assertTrue(notifications.findByCandidat(candidat).isEmpty());
            requete.setPostulerIds(java.util.List.of(candidature.getId(), candidature.getId()));
            for (int essai = 0; essai < 2; essai++) {
                assertEquals(200, professeurApi.sendConvocations(commission.getId(), sujet.getId(), requete, bearer)
                        .getStatusCode().value());
            }
            em.flush();
            assertEquals(1, notifications.findByCandidat(candidat).size());
            var eligibles = professeurApi.getCandidatsBySujetAndCommission(commission.getId(), sujet.getId(), bearer);
            assertTrue(eligibles.getBody().getResults().stream()
                    .anyMatch(r -> r.getPostulerId().equals(candidature.getId()) && r.isConvoque()));
            assertEquals(1, examens.findByCandidat(candidat).size());
            assertNull(examens.findByCandidat(candidat).getFirst().getNoteDossier());
            for (String code : java.util.List.of("NOTES","LP","LA"))
                em.persist(DirecteurPoleCalendrier.builder().action(code).diffuse(true).pour("Tous")
                        .dateDebut(java.time.LocalDate.now().minusDays(1)).dateFin(java.time.LocalDate.now().plusDays(1)).build());
            var exam = examens.findByCandidat(candidat).getFirst();

            var selection = java.util.Set.of(exam.getId());
            contexte.setAuthentication(direction);
            var refusPublication = org.junit.jupiter.api.Assertions.assertThrows(org.springframework.web.server.ResponseStatusException.class, () ->
                    flux.publier("LP",selection,direction));
            assertEquals(409,refusPublication.getStatusCode().value());
            assertFalse(exam.getPublier());
            contexte.setAuthentication(auth);
            var saisie = new com.tppartdeux.edoctorat.dto.professeur.EvaluationRequest();
            saisie.setDecision("ABSENT");

            // Le jour du test, l'entretien vient de se terminer.
            em.find(Commission.class,commission.getId()).setDateCommission(java.time.LocalDate.now().minusDays(1));
            em.flush();
            assertEquals(200,professeurApi.updateEvaluation(commission.getId(),sujet.getId(),exam.getId(),saisie,bearer)
                    .getStatusCode().value());
            em.flush();
            assertNull(exam.getNoteDossier());
            assertTrue(exam.complet());
            saisie.setDecision(null);
            saisie.setNoteDossier(21f);
            saisie.setNoteEntretien(12);
            assertEquals(400, professeurApi.updateEvaluation(commission.getId(), sujet.getId(), exam.getId(), saisie, bearer)
                    .getStatusCode().value());
            saisie.setNoteDossier(0f);
            saisie.setNoteEntretien(12);
            assertEquals(200,professeurApi.updateEvaluation(commission.getId(),sujet.getId(),exam.getId(),saisie,bearer)
                    .getStatusCode().value());
            em.flush();
            assertEquals(0f,exam.getNoteDossier());
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.transmettre("professeur",commission.getId(),sujet.getId(),auth));
            saisie.setDecision("LP");
            saisie.setNoteDossier(16f);
            assertEquals(200,professeurApi.updateEvaluation(commission.getId(),sujet.getId(),exam.getId(),saisie,bearer)
                    .getStatusCode().value());
            em.flush();
            assertEquals(16f,exam.getNoteDossier());
            contexte.setAuthentication(connexion(user.getUsername(),"DIRECTEUR_LABO"));
            assertTrue(((java.util.List<?>)flux.bilan("labo",connexion(user.getUsername(),"DIRECTEUR_LABO")).get("lignes")).isEmpty());
            contexte.setAuthentication(auth);
            assertEquals(1, flux.transmettre("professeur",commission.getId(),sujet.getId(),auth).get("total"));
            saisie.setNoteEntretien(20);
            assertEquals(409,professeurApi.updateEvaluation(commission.getId(),sujet.getId(),exam.getId(),saisie,bearer)
                    .getStatusCode().value());
            assertEquals(12,exam.getNoteEntretien());
            var directionLabo = connexion(user.getUsername(),"DIRECTEUR_LABO");
            contexte.setAuthentication(direction);
            assertTrue(((java.util.List<?>)flux.bilan("pole",direction).get("lignes")).isEmpty());
            var datePv = em.find(Commission.class, commission.getId()).getDateCommission();
            var directionCed = connexion(user.getUsername(),"DIRECTEUR_CED");
            contexte.setAuthentication(directionCed);
            assertTrue(cedApi.getCedResultats(null, null, directionCed).getBody().getResults().isEmpty());
            contexte.setAuthentication(direction);
            assertTrue(pvPole.getPvGlobal().getLignes().stream().noneMatch(l -> l.getExaminerId().equals(exam.getId())));
            assertTrue(rapportsPole.getRapportByCommission(commission.getId()).getResultats().isEmpty());
            contexte.setAuthentication(directionLabo);
            assertEquals(1, flux.transmettre("labo",commission.getId(),sujet.getId(),directionLabo).get("total"));
            contexte.setAuthentication(direction);
            assertEquals(1, ((java.util.List<?>)flux.bilan("pole",direction).get("lignes")).size());
            assertTrue(pvPole.getPvGlobal().getLignes().stream().anyMatch(l -> l.getExaminerId().equals(exam.getId())));
            assertEquals(1, rapportsPole.getRapportByCommission(commission.getId()).getResultats().size());
            var apercu = (java.util.Map<?,?>) pole.getApercuPublication(centre.getId(), formation.getId(), datePv, datePv, direction).getBody();
            assertEquals(1, ((java.util.List<?>) apercu.get("listePrincipale")).size());
            assertEquals(Boolean.TRUE, apercu.get("publicationAutorisee"));
            assertEquals(200, pole.getFormationsPublication(direction).getStatusCode().value());
            assertThrows(org.springframework.web.server.ResponseStatusException.class, () ->
                    pole.getApercuPublication(-1L, formation.getId(), datePv, datePv, direction));
            verifierTexte(flux.document("pole","PV",selection,direction).getBody(),"Sans évaluation","LP");
            contexte.setAuthentication(directionCed);
            var candidaturesCed = cedApi.getCedCandidats(null, null, directionCed).getBody().getResults();
            assertEquals(1, candidaturesCed.size());
            assertEquals(sujet.getTitre(), candidaturesCed.getFirst().sujet());
            assertEquals(candidat.getCne(), candidaturesCed.getFirst().cne());
            var rapportCed = cedApi.downloadRegistrationReport(true, directionCed);
            assertTrue(rapportCed.getHeaders().getContentDisposition().getFilename().endsWith(".csv"));
            assertTrue(new String(rapportCed.getBody(), java.nio.charset.StandardCharsets.UTF_8).contains(candidat.getCne()));
            var evaluationsCed = cedApi.getCedResultats(null, null, directionCed).getBody().getResults();
            assertEquals(1, evaluationsCed.size());
            assertEquals(exam.getId(), evaluationsCed.getFirst().id());
            assertEquals("LP", evaluationsCed.getFirst().decision());
            assertFalse(Boolean.TRUE.equals(evaluationsCed.getFirst().publier()));
            assertThrows(org.springframework.security.access.AccessDeniedException.class,
                    () -> pole.getFormationsPublication(directionCed));
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.transmettre("ced",commission.getId(),sujet.getId(),directionCed));
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.document("ced","PV",selection,directionCed));
            contexte.setAuthentication(direction);
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.publier("LA",selection,direction));
            assertFalse(exam.getPublier());
            org.junit.jupiter.api.Assertions.assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.document("pole","LP",java.util.Set.of(-1L),direction));
            var provisoire = flux.document("pole","LP",selection,direction).getBody();
            verifierTexte(provisoire,"OFFICIELLE","PROVISOIRE");
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> flux.publier("LP",java.util.Set.of(-5L,exam.getId()),direction));
            assertFalse(Boolean.TRUE.equals(exam.getPublier()));
            assertEquals(1,pole.publierListePrincipale(selection,direction).get("nombrePublies"));
            em.flush();
            em.refresh(exam);
            assertThrows(org.springframework.web.server.ResponseStatusException.class,
                    () -> pole.changerPublicationSujet(sujet.getId(), false));
            assertTrue(em.find(Sujet.class, sujet.getId()).getPublier());
            var datePublication = exam.getDatePublication();
            assertNotNull(datePublication);
            assertEquals(0,flux.publier("LP",selection,direction).get("nombrePublies"));
            assertEquals(datePublication, exam.getDatePublication());
            assertEquals(1,notifications.findByCandidat(candidat).stream().filter(n -> n.getType().equals("RESULTAT_LP")).count());
            verifierTexte(flux.document("pole","LP",selection,direction).getBody(),"PROVISOIRE","OFFICIELLE");
            contexte.setAuthentication(auth);
            User second = new User();
            second.setUsername("attente-test");
            second.setEmail("attente@example.invalid");
            second.setPassword("fixture");
            second.setDateJoined(java.time.LocalDateTime.now());
            second.setIsSuperuser(false);
            second.setIsStaff(false);
            second.setIsActive(true);
            em.persist(second);
            var attente = new com.tppartdeux.edoctorat.model.candidat.Candidat();
            attente.setUser(second);
            attente.setPays(pays);
            attente.setCne("TESTLA");
            attente.setCin("TESTLA");
            attente.setVilleDeNaissance("Test");
            attente.setVille("Test");
            attente.setDateDeNaissance(java.time.LocalDate.of(2001,1,1));
            attente.setFonctionaire(false);
            em.persist(attente);
            em.persist(com.tppartdeux.edoctorat.model.candidat.Postuler.builder().candidat(attente)
                    .sujet(exam.getSujet()).confirmed(true).selected(false).build());
            var la = Examiner.builder().commission(exam.getCommission()).sujet(exam.getSujet()).candidat(attente)
                    .decision("LA").noteDossier(12f).noteEntretien(11).publier(false).valider(true)
                    .transmisProf(java.time.Instant.now()).build();
            em.persist(la);
            em.flush();
            contexte.setAuthentication(direction);
            assertEquals(1,flux.publier("LA",java.util.Set.of(la.getId()),direction).get("nombrePublies"));
            assertEquals(0,flux.publier("LA",java.util.Set.of(la.getId()),direction).get("nombrePublies"));
            assertEquals(1,notifications.findByCandidat(attente).stream().filter(n -> "RESULTAT_LA".equals(n.getType())).count());
            contexte.setAuthentication(auth);
            verifierProcesVerbaux(auth, prof, commission, sujet, candidat, centre, formation);


            String entete = "titre,description,email_professeur,email_codirecteur,formation_doctorale\n";
            String ligne = "Sujet de test CSV,Description," + user.getEmail() + ",," + formation.getId();
            var invalide = (entete + ligne + "\n" + ligne).getBytes(java.nio.charset.StandardCharsets.UTF_8);
            assertEquals(1, importSujets.importer(prof, invalide, true).rejetes());
            byte[] contenu = (entete + ligne).getBytes(java.nio.charset.StandardCharsets.UTF_8);
            assertEquals(0, importSujets.importer(prof, contenu, false).importes());
            assertEquals(1, importSujets.importer(prof, contenu, true).importes());
            assertEquals(1, importSujets.importer(prof, contenu, true).rejetes());
            assertEquals(4, dossiersApi.pieces(candidat.getCne(), auth).size());
            contexte.setAuthentication(authCandidat);
            em.persist(DirecteurPoleCalendrier.builder().action("CHOIX").diffuse(true).pour("Tous")
                    .dateDebut(jour.minusDays(1)).dateFin(jour.plusDays(1)).build());
            var suivi = espace.suivi(authCandidat);
            assertEquals(1,((java.util.List<?>)suivi.get("convocations")).size());
            assertEquals(1,((java.util.List<?>)suivi.get("resultats")).size());
            var admission = java.util.Map.<String,Object>of("postulationId", candidature.getId());
            assertEquals(200, espace.chooseFinalSujet(jetonCandidat,admission).getStatusCode().value());
            var inscription = em.createQuery("select i from Inscription i where i.candidat.id=:id",
                    Inscription.class).setParameter("id",candidat.getId()).getSingleResult();
            assertFalse(inscription.getValider());
            assertEquals(sujet.getId(),inscription.getSujet().getId());
            assertEquals("En attente de dépôt",espace.suivi(authCandidat).get("inscription"));
            inscription.setValider(true);
            em.flush();
            em.clear();
            var autorite = new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_COORDONNATEUR");
            var titulaire = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                    user.getUsername(), null, java.util.List.of(autorite));
            contexte.setAuthentication(titulaire);
            var inscrits = coordonnateurApi.inscrits(titulaire);
            assertEquals(1, inscrits.size());
            assertEquals(inscription.getId(), inscrits.getFirst().id());
            var autre = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                    "autre-test", null, java.util.List.of(autorite));
            contexte.setAuthentication(autre);
            assertTrue(coordonnateurApi.inscrits(autre).isEmpty());
            assertThrows(org.springframework.security.access.AccessDeniedException.class,
                    () -> dossiersApi.pieces(candidat.getCne(), autre));
            em.find(Inscription.class, inscription.getId()).setValider(false);
            em.flush();
            contexte.setAuthentication(titulaire);
            assertTrue(coordonnateurApi.inscrits(titulaire).isEmpty());
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
    }

    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.controller.condidat.CandidatController espace;
    @org.springframework.beans.factory.annotation.Autowired org.springframework.web.context.WebApplicationContext web;
    @org.springframework.beans.factory.annotation.Autowired org.springframework.security.web.FilterChainProxy filtre;

    private void ajouterDiplome(com.tppartdeux.edoctorat.model.candidat.Candidat candidat, String type,
                                java.time.LocalDate date) {
        var diplome = com.tppartdeux.edoctorat.model.candidat.Diplome.builder()
                .candidat(em.getReference(com.tppartdeux.edoctorat.model.candidat.Candidat.class,candidat.getId()))
                .type(type).intitule(type).dateCommission(date.minusYears(1))
                .mention("Test").pays("Test").etablissement("Test").ville("Test").province("Test").build();
        em.persist(diplome);
        for (var piece : java.util.List.of("DIPLOME", "RELEVE")) {
            em.persist(com.tppartdeux.edoctorat.model.candidat.Annexe.builder()
                    .diplome(diplome).typeAnnexe(piece).titre(piece).pathFile(type + "-" + piece + ".pdf").build());
        }
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void restreintLesCandidaturesEtLeChoixDefinitif() throws Exception {
        User user = new User();
        user.setUsername("directeur-test");
        user.setEmail("directeur@example.invalid");
        user.setPassword("fixture");
        user.setDateJoined(java.time.LocalDateTime.now());
        user.setIsSuperuser(true);
        user.setIsStaff(true);
        user.setIsActive(true);
        em.persist(user);
        Professeur prof = new Professeur();
        prof.setUser(user);
        prof.setEtablissementId("TEST");
        prof.setNombreEncadrer(0);
        prof.setNombreProposer(0);
        em.persist(prof);
        Ced centre = new Ced();
        centre.setTitre("Sciences");
        centre.setDirecteur(prof);
        em.persist(centre);
        Laboratoire labo = new Laboratoire();
        labo.setNomLaboratoire("Laboratoire test");
        labo.setDirecteur(prof);
        labo.setCed(centre);
        labo.setEtablissementId("TEST");
        em.persist(labo);
        prof.setLabo(labo);
        FormationDoctorale formation = new FormationDoctorale();
        formation.setTitre("Informatique");
        formation.setCed(centre);
        formation.setEtablissementId("TEST");
                em.persist(formation);
        Sujet sujet = new Sujet();
        sujet.setTitre("Sujet sans examen");
        sujet.setPublier(false);
        sujet.setProfesseur(prof);
        sujet.setFormationDoctorale(formation);
        em.persist(sujet);

        var pays = new com.tppartdeux.edoctorat.model.candidat.Pays();
        pays.setNom("Test");
        em.persist(pays);
        var candidat = new com.tppartdeux.edoctorat.model.candidat.Candidat();
        candidat.setUser(em.getReference(User.class, user.getId()));
        candidat.setPays(pays);
        candidat.setCne("TEST");
        candidat.setCin("TEST");
        candidat.setVilleDeNaissance("TEST");
        candidat.setVille("TEST");
        candidat.setDateDeNaissance(java.time.LocalDate.of(2000,1,1));
        candidat.setFonctionaire(false);
        em.persist(candidat);
        em.flush();
        var groupe = com.tppartdeux.edoctorat.model.auth.Group.builder().name("candidat").build();
        em.persist(groupe);
        em.persist(com.tppartdeux.edoctorat.model.auth.UserGroups.builder().user(user).group(groupe).build());
        em.flush();
        em.clear();
        String acces = jwt.generateAccessToken(user.getUsername(), java.util.List.of("candidat"));
        String bearer = "Bearer " + acces;
        var mvc = org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup(web).addFilters(filtre).build();
        var requete = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/commission/")
                .header("Authorization", bearer);
        assertEquals(403, mvc.perform(requete).andReturn().getResponse().getStatus());
        assertEquals(403, mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/debug-user/essai").header("Authorization", bearer)).andReturn().getResponse().getStatus());
        assertEquals(403, mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/coordonnateur/inscrits/").header("Authorization", bearer)).andReturn().getResponse().getStatus());
        assertEquals(403, mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/scolarite/dossiers/").header("Authorization", bearer)).andReturn().getResponse().getStatus());
        var config = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get("/api/candidat/get-base-config/").header("Authorization", bearer)).andReturn().getResponse();
        assertEquals(200, config.getStatus());
        assertTrue(config.getContentAsString().contains("\"candidature_ouverte\""));
        assertTrue(config.getContentAsString().contains("\"parcours_complet\""));
        var candidatAuth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                user.getUsername(), null, java.util.List.of(
                    new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CANDIDAT")));
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(candidatAuth);
        try {
            assertEquals(403, espace.postuler(bearer, java.util.Map.of("sujet", sujet.getId())).getStatusCode().value());
            var date = java.time.LocalDate.now();
            for (String code : java.util.List.of("CANDIDATURES", "MODIFICATION", "CHOIX", "DEPOT", "INSCRIPTION", "CONVOCATIONS", "NOTES", "PROPOSITION"))
                em.persist(DirecteurPoleCalendrier.builder().action(code).diffuse(true).pour("Candidat")
                    .dateDebut(date.minusDays(1)).dateFin(date.plusDays(1)).build());
            em.flush();
            assertEquals(403, espace.postuler(bearer, java.util.Map.of("sujet", sujet.getId())).getStatusCode().value());
            var sujets = new java.util.ArrayList<Sujet>();
            var profil = new com.tppartdeux.edoctorat.dto.candidat.CandidatInfoRequest();
            profil.setNomCandidatAr("العلوي");
            profil.setVilleDeNaissance("Fès");
            profil.setFonctionnaire("oui");
            var fiche = espace.updateCandidatInfo(candidatAuth, profil).getBody();
            assertEquals("العلوي", fiche.getNomCandidatAr());
            assertEquals("Fès", fiche.getVilleDeNaissance());
            assertEquals("true", fiche.getFonctionnaire());
            assertFalse(espace.getBaseConfig(candidatAuth).getBody().isParcoursComplet());
            for (int i = 0; i < 4; i++) {
                Sujet publie = new Sujet();
                publie.setTitre("These de test " + i);
                publie.setPublier(true);
                publie.setProfesseur(em.getReference(Professeur.class, prof.getId()));
                publie.setFormationDoctorale(em.getReference(FormationDoctorale.class, formation.getId()));
                em.persist(publie);
                sujets.add(publie);
                var demande = java.util.Map.<String,Object>of("sujet", publie.getId());
                if (i == 0) {
                    // Sujet publié et candidatures ouvertes. Le jeton seul ne suffit pas.
                    assertEquals(403, espace.postuler(bearer, demande).getStatusCode().value());
                    for (String type : java.util.List.of("BAC","BAC+2","LICENCE","MASTER")) {
                        if ("MASTER".equals(type)) {
                            assertEquals(403, espace.postuler(bearer, demande).getStatusCode().value());
                        }
                        ajouterDiplome(candidat,type,date);
                        if ("MASTER".equals(type)) {
                            var piece = em.createQuery("select a from Annexe a where a.diplome.type='MASTER' and a.typeAnnexe='DIPLOME'",
                                    com.tppartdeux.edoctorat.model.candidat.Annexe.class).getSingleResult();
                            piece.setTypeAnnexe("AUTRE");
                            em.flush();
                            assertEquals(403, espace.postuler(bearer, demande).getStatusCode().value());
                            piece.setTypeAnnexe("DIPLOME");
                            em.flush();
                            assertTrue(espace.getBaseConfig(candidatAuth).getBody().isParcoursComplet());
                        }
                    }
                }
                assertEquals(i == 3 ? 409 : 201, espace.postuler(bearer, demande).getStatusCode().value());
                assertEquals(409, espace.postuler(bearer, demande).getStatusCode().value());
            }
            var dossiers = em.createQuery("select p from Postuler p order by p.id", com.tppartdeux.edoctorat.model.candidat.Postuler.class)
                    .getResultList();
            assertEquals(3, dossiers.size());
            var cloture=em.createQuery("select p from DirecteurPoleCalendrier p where p.action='CANDIDATURES'",
                    DirecteurPoleCalendrier.class).getSingleResult();
            var fin=cloture.getDateFin();
            cloture.setDateFin(date.minusDays(1));
            assertEquals(403,espace.deletePostuler(dossiers.getLast().getId(),candidatAuth).getStatusCode().value());
            assertEquals(403,espace.postuler(bearer,java.util.Map.of("sujet",sujets.getLast().getId())).getStatusCode().value());
            cloture.setDateFin(fin);
            var aRemplacer = dossiers.getLast();
            var idSujet = aRemplacer.getSujet().getId();
            em.remove(em.createQuery("select p from DirecteurPoleCalendrier p where p.action='MODIFICATION'",
                    DirecteurPoleCalendrier.class).getSingleResult());
            aRemplacer.setConfirmed(true);
            em.flush();
            assertEquals(204,espace.deletePostuler(aRemplacer.getId(),candidatAuth).getStatusCode().value());
            em.flush();
            assertEquals(201,espace.postuler(bearer,java.util.Map.of("sujet",idSujet)).getStatusCode().value());
            var demande = dossiers.getFirst();
            var ids = java.util.Map.<String,Object>of("postulationIds", java.util.List.of(demande.getId(), -1L));
            assertEquals(403, espace.confirmPostulations(bearer, ids).getStatusCode().value());
            assertFalse(demande.getConfirmed());
            var choix = java.util.Map.<String,Object>of("postulationId", demande.getId());
            assertEquals(200, espace.confirmPostulations(bearer, java.util.Map.of("postulationIds", java.util.List.of(demande.getId())))
                    .getStatusCode().value());
            assertEquals(403, espace.chooseFinalSujet(bearer, choix).getStatusCode().value());
            Commission commission = new Commission();
            commission.setLabo(em.getReference(Laboratoire.class, labo.getId()));
            commission.setDateCommission(java.time.LocalDate.now().plusDays(2));
            commission.setHeure(java.time.LocalTime.NOON);
            commission.setLieu("A");
            commission.getSujets().add(demande.getSujet());

            commission.setStatut(StatutCommission.VALIDEE);
            em.persist(commission);
            Examiner resultat = Examiner.builder().commission(commission).candidat(demande.getCandidat())
                    .sujet(demande.getSujet()).valider(true).publier(false).decision("LP").noteDossier(14f).noteEntretien(15).build();
            em.persist(resultat);
            em.flush();
            assertEquals(403, espace.chooseFinalSujet(bearer, choix).getStatusCode().value());
            assertEquals("EN_COURS", espace.getCandidatPostules(bearer).getBody().getResults().stream()
                    .filter(p -> p.getId().equals(demande.getId())).findFirst().orElseThrow().getResultat());
            var autreDemande = dossiers.get(1);
            autreDemande.setConfirmed(true);
            em.persist(Examiner.builder().commission(commission).candidat(demande.getCandidat())
                    .sujet(autreDemande.getSujet()).valider(true).publier(true).decision("LP")
                    .noteDossier(15f).noteEntretien(14).build());
            em.flush();
            assertEquals(409, espace.deletePostuler(demande.getId(),candidatAuth).getStatusCode().value());
            assertEquals(3, em.createQuery("select count(p) from Postuler p", Long.class).getSingleResult());
            resultat.setPublier(true);
            for (int repetition = 0; repetition < 2; repetition++) {
                assertEquals(200, espace.chooseFinalSujet(bearer, choix).getStatusCode().value());
            }
            em.flush();
            em.clear();
            assertEquals(1L, em.createQuery("select count(i) from Inscription i where i.valider = false", Long.class)
                    .getSingleResult());
            var autreChoix = java.util.Map.<String,Object>of("postulationId",autreDemande.getId());
            assertEquals(409, espace.chooseFinalSujet(bearer,autreChoix).getStatusCode().value());
            assertEquals(204, espace.declarerDepot(candidatAuth).getStatusCode().value());
            em.flush();
            var agent = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                    "agent", null, java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_SCOLARITE")));
            org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(agent);
            Long dossierId = demande.getCandidat().getId();
            var liste = scolarite.getDossiers().getBody().getResults();
            assertEquals(1, liste.size());
            assertEquals("A_RECEVOIR", liste.getFirst().getStatut());
            var reception = new com.tppartdeux.edoctorat.dto.candidat.RecevoirDossierRequest();
            reception.setCandidatId(dossierId);
            reception.setSujetId(autreDemande.getSujet().getId());
            assertEquals(400, scolarite.recevoirDossier(reception).getStatusCode().value());
            reception.setSujetId(liste.getFirst().getSujetId());
            assertEquals(200, scolarite.recevoirDossier(reception).getStatusCode().value());
            assertEquals(400, scolarite.recevoirDossier(reception).getStatusCode().value());
            var recu = scolarite.getDossiers().getBody().getResults().getFirst();
            assertEquals("RECU", recu.getStatut());
            var commentaire = new com.tppartdeux.edoctorat.dto.candidat.CommenterDossierRequest();
            commentaire.setRemarque("Contrôle administratif");
            assertEquals(200, scolarite.commenterDossier(recu.getInscriptionId(), commentaire).getStatusCode().value());
            var decision = new com.tppartdeux.edoctorat.dto.candidat.ValiderInscriptionRequest();
            decision.setValider(true);
            assertEquals(200, scolarite.validerInscription(recu.getInscriptionId(), decision).getStatusCode().value());
            em.flush();
            em.clear();
            var valide = scolarite.getDossiers().getBody().getResults().getFirst();
            assertEquals("VALIDEE", valide.getStatut());
            assertEquals("Contrôle administratif", valide.getRemarque());
            assertEquals(1L, em.createQuery("select count(i) from Inscription i", Long.class).getSingleResult());
            org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(candidatAuth);
            assertThrows(org.springframework.security.access.AccessDeniedException.class, scolarite::getDossiers);
            org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(agent);
            for (int etat : new int[]{0, 1}) {
                var corps = java.util.Map.<String, Object>of("etatDossier", etat, "commentaireScolarite", "controle " + etat);
                assertEquals(200, scolarite.updateCandidatDossier(dossierId, corps).getStatusCode().value());
                em.flush();
                em.clear();
                var relue = em.createQuery("select i from Inscription i", Inscription.class).getSingleResult();
                assertEquals(etat == 1, relue.getValider());
                assertEquals("controle " + etat, relue.getRemarque());
                assertNotNull(relue.getDateDiposeDossier());
            }
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
    }

    private void verifierProcesVerbaux(org.springframework.security.core.Authentication professeurConnecte,
            Professeur prof, Commission commission, Sujet sujet,
            com.tppartdeux.edoctorat.model.candidat.Candidat candidat, Ced centre, FormationDoctorale formation) throws Exception {
        var contexte = org.springframework.security.core.context.SecurityContextHolder.getContext();
        var responsable = new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_DIRECTEUR_LABO");
        var directeur = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                professeurConnecte.getName(), null, java.util.List.of(responsable));
        String[] decisions = {"LP", "LA", "REJECT", "NOT_ADMIS", "ABSENT", "REFUS", "EN ATTENTE"};
        for (int i = 0; i < 90; i++) {
            var evaluation = Examiner.builder().commission(em.getReference(Commission.class, commission.getId()))
                    .candidat(candidat).sujet(em.getReference(Sujet.class, sujet.getId()))
                    .decision(decisions[i % decisions.length]).publier(false).valider(false).noteDossier(12f).noteEntretien(13).build();
            em.persist(evaluation);
        }
        em.flush();
        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> directionApi.pvGlobal(professeurConnecte, null));

        User autreUser = new User();
        autreUser.setUsername("autre-directeur-test");
        autreUser.setEmail("autre-directeur@example.invalid");
        autreUser.setPassword("fixture");
        autreUser.setDateJoined(java.time.LocalDateTime.now());
        autreUser.setIsSuperuser(true);
        autreUser.setIsStaff(true);
        autreUser.setIsActive(true);
        em.persist(autreUser);
        Professeur autreProf = new Professeur();
        autreProf.setUser(autreUser);
        autreProf.setEtablissementId("TEST");
        autreProf.setNombreEncadrer(0);
        autreProf.setNombreProposer(0);
        em.persist(autreProf);
        Laboratoire externe = new Laboratoire();
        externe.setNomLaboratoire("Autre laboratoire");
        externe.setDirecteur(autreProf);
        var autreCed = new Ced();
        autreCed.setTitre("Centre distinct");
        autreCed.setDirecteur(autreProf);
        em.persist(autreCed);
        var troisieme = new Ced();
        troisieme.setTitre("Troisieme centre");
        em.persist(troisieme);
        externe.setCed(autreCed);
        externe.setEtablissementId("TEST");
        em.persist(externe);
        autreProf.setLabo(externe);
        Sujet horsLabo = new Sujet();
        horsLabo.setTitre("Sujet laboratoire externe");
        horsLabo.setPublier(false);
        horsLabo.setProfesseur(autreProf);
        var autreFormation = new FormationDoctorale();
        autreFormation.setTitre("Autre formation");
        autreFormation.setEtablissementId("TEST");
        autreFormation.setCed(autreCed);
        em.persist(autreFormation);
        horsLabo.setFormationDoctorale(autreFormation);
        em.persist(horsLabo);
        Commission seconde = new Commission();
        seconde.setLabo(externe);
        seconde.setDateCommission(java.time.LocalDate.now().plusDays(2));
        seconde.setHeure(java.time.LocalTime.NOON);
        seconde.setLieu("A");
        seconde.getSujets().add(horsLabo);
        em.persist(seconde);
        em.persist(Examiner.builder().commission(seconde).sujet(horsLabo).candidat(candidat)
                .decision("HORS_LABO").publier(false).valider(false).noteDossier(12f).noteEntretien(13).build());
        em.flush();
        var evaluationExterne = em.createQuery("select e from Examiner e where e.commission.id = :cid",Examiner.class)
                .setParameter("cid",seconde.getId()).getSingleResult();
        var monCed = connexion(professeurConnecte.getName(),"DIRECTEUR_CED");
        contexte.setAuthentication(monCed);
        assertEquals(2,((java.util.List<?>)flux.bilan("ced",monCed).get("lignes")).size());
        assertFalse(flux.bilan("ced",monCed).toString().contains("HORS_LABO"));
        var autreCentre = connexion(autreUser.getUsername(),"DIRECTEUR_CED");
        contexte.setAuthentication(autreCentre);
        assertFalse(flux.bilan("ced",autreCentre).toString().contains("HORS_LABO"));
        horsLabo.setPublier(true);
        seconde.setStatut(StatutCommission.VALIDEE);
        evaluationExterne.setDecision("ABSENT");
        evaluationExterne.setTransmisProf(java.time.Instant.now());
        evaluationExterne.setValider(true);
        em.flush();
        contexte.setAuthentication(autreCentre);
        assertTrue(flux.bilan("ced",autreCentre).toString().contains("Sujet laboratoire externe"));
        contexte.setAuthentication(monCed);
        assertFalse(flux.bilan("ced",monCed).toString().contains("Sujet laboratoire externe"));
        contexte.setAuthentication(autreCentre);
        assertFalse(flux.bilan("ced",autreCentre).toString().contains("Sujet sans examen"));
        var directeurTiers = new User();
        directeurTiers.setUsername("test-ced-trois");
        directeurTiers.setEmail("ced3@example.invalid");
        directeurTiers.setPassword("fixture");
        directeurTiers.setDateJoined(java.time.LocalDateTime.now());
        directeurTiers.setIsSuperuser(false);
        directeurTiers.setIsStaff(false);
        directeurTiers.setIsActive(true);
        em.persist(directeurTiers);
        var president = new Professeur();
        president.setUser(directeurTiers);
        president.setEtablissementId("TEST");
        president.setNombreEncadrer(0);
        president.setNombreProposer(0);
        em.persist(president);
        troisieme.setDirecteur(president);
        em.flush();
        var tiers = connexion(directeurTiers.getUsername(), "DIRECTEUR_CED");
        contexte.setAuthentication(tiers);
        assertTrue(((java.util.List<?>)flux.bilan("ced",tiers).get("lignes")).isEmpty());
        contexte.setAuthentication(directeur);
        assertTrue(((java.util.List<?>)flux.bilan("labo",directeur).get("lignes")).stream()
                .noneMatch(x -> x.toString().contains("HORS_LABO")));
        contexte.setAuthentication(professeurConnecte);
        var individuel = professeurApi.downloadSujetPV(commission.getId(), sujet.getId(), professeurConnecte);
        assertEquals(200, individuel.getStatusCode().value());
        verifierTexte(individuel.getBody(), "HORS_LABO", "ABSENT", "NOT_ADMIS", "REFUS", "REJECT", "EN ATTENTE", "LP", "LA");
        contexte.setAuthentication(directeur);
        try {
            assertThrows(org.springframework.web.server.ResponseStatusException.class, () ->
                    flux.document("labo","PV",java.util.Set.of(evaluationExterne.getId()),directeur));
            assertEquals(403, directionApi.pvGlobal(directeur, externe.getId()).getStatusCode().value());
            var global = directionApi.pvGlobal(directeur, null);
            assertEquals(200, global.getStatusCode().value());
            verifierTexte(global.getBody(), "HORS_LABO", "Evaluations : 2", "LP");
            var autreDirecteur = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                    autreUser.getUsername(), null, java.util.List.of(responsable));
            contexte.setAuthentication(autreDirecteur);
            var autrePv = directionApi.pvGlobal(autreDirecteur, externe.getId());
            assertEquals(200, autrePv.getStatusCode().value());
            verifierTexte(autrePv.getBody(), "NOT_ADMIS", "ABSENT", "Evaluations : 1");
        } finally {
            contexte.setAuthentication(professeurConnecte);
        }
    }

    private void verifierTexte(byte[] fichier, String interdit, String... attendus) throws Exception {
        assertNotNull(fichier);
        try (var doc = org.apache.pdfbox.pdmodel.PDDocument.load(fichier)) {
            var texte = new org.apache.pdfbox.text.PDFTextStripper().getText(doc);
            assertFalse(texte.contains(interdit));
            for (String attendu : attendus) assertTrue(texte.contains(attendu), attendu);
            if (attendus.length > 2) assertTrue(doc.getNumberOfPages() > 1);
        }
    }
}
