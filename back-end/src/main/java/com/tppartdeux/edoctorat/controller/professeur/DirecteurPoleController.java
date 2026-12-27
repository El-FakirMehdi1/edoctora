package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.ced.ResultatCedResponse;
import com.tppartdeux.edoctorat.dto.professeur.*;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.*;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@org.springframework.security.access.prepost.PreAuthorize("hasRole('DIRECTEUR_POLE')")
public class DirecteurPoleController {

    private final SujetService sujetService;

    private final CommissionService commissionService;

    private final InscriptionService inscriptionService;

    private final PostulerService postulerService;

    private final ExaminerService examinerService;
    private final com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository publicationRepository;
    private final com.tppartdeux.edoctorat.service.candidat.NotificationService notificationService;
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission periodes;

    private void publierResultat(Examiner examen) {
        String type = "RESULTAT_" + examen.getDecision();
        examen.setPublier(true);
        boolean existe = notificationService.findByCandidat(examen.getCandidat()).stream()
                .anyMatch(n -> type.equals(n.getType()) && n.getSujet() != null && n.getCommission() != null
                        && n.getSujet().getId().equals(examen.getSujet().getId())
                        && n.getCommission().getId().equals(examen.getCommission().getId()));
        if (!existe) notificationService.create(com.tppartdeux.edoctorat.model.candidat.Notification.builder()
                .candidat(examen.getCandidat()).sujet(examen.getSujet()).commission(examen.getCommission())
                .type(type).build());
    }

    private final DtoMapperService dtoMapper;

    private final DirecteurPoleCalendrierService
            directeurPoleCalendrierService;


    // =========================================
    // 1. CONSULTER LES CANDIDATS
    // =========================================

    @GetMapping("/get-all-candidats/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<PostulerResponse>> getAllCandidats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<Postuler> postulations =
                postulerService.findAll();

        List<PostulerResponse> candidats =
                postulations.stream()
                        .map(dtoMapper::toPostulerResponse)
                        .toList();

        return ResponseEntity.ok(
                paginer(candidats, limit, offset)
        );
    }


    // =========================================
    // 2. CONSULTER LES SUJETS
    // =========================================

    @GetMapping("/get-all-sujets/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<SujetResponse>> getAllSujets(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<SujetResponse> sujets =
                sujetService.findAll()
                        .stream()
                        .map(dtoMapper::toSujetResponse)
                        .toList();

        return ResponseEntity.ok(
                paginer(sujets, limit, offset)
        );
    }


    // =========================================
    // 3. CONSULTER LES RESULTATS
    // =========================================

    @GetMapping("/get-all-resultats/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<ResultatCedResponse>> getAllResultats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<ResultatCedResponse> resultats =
                examinerService.findAll()
                        .stream()
                        .map(e -> new ResultatCedResponse(

                                e.getCandidat().getId(),

                                e.getCandidat()
                                        .getUser()
                                        .getLastName(),

                                e.getCandidat()
                                        .getUser()
                                        .getFirstName(),

                                e.getSujet().getTitre(),

                                e.getNoteDossier(),

                                e.getNoteEntretien(),

                                e.getDecision(),

                                e.getPublier(),

                                e.getValider()

                        ))
                        .toList();

        return ResponseEntity.ok(
                paginer(resultats, limit, offset)
        );
    }


    // =========================================
    // 4. CONSULTER LES INSCRITS
    // =========================================

    @GetMapping("/get-all-inscriptions/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<InscriptionResponse>> getAllInscriptions(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<InscriptionResponse> inscriptions =
                inscriptionService.findAll()
                        .stream()
                        .filter(i ->
                                Boolean.TRUE.equals(i.getValider())
                        )
                        .map(dtoMapper::toInscriptionResponse)
                        .toList();

        return ResponseEntity.ok(
                paginer(inscriptions, limit, offset)
        );
    }


    // =========================================
    // 5. TELECHARGER LE RAPPORT D'INSCRIPTION
    // =========================================

    @GetMapping("/download-pole-registration-report/")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> telechargerRapportInscription(
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<Inscription> inscriptions =
                inscriptionService.findAll()
                        .stream()
                        .filter(i ->
                                Boolean.TRUE.equals(i.getValider())
                        )
                        .toList();

        StringBuilder rapport = new StringBuilder();
        rapport.append("Date de generation;").append(java.time.LocalDate.now()).append("\n");
        rapport.append("Inscriptions validees;").append(inscriptions.size()).append("\n\n");

        rapport.append(
                "ID;Nom;Prenom;Sujet;Formation doctorale;Centre;Laboratoire\n"
        );

        for (Inscription inscrit : inscriptions) {

            rapport.append(inscrit.getId())
                    .append(";")

                    .append(csv(
                            inscrit.getCandidat()
                                    .getUser()
                                    .getLastName()
                    ))
                    .append(";")

                    .append(csv(
                            inscrit.getCandidat()
                                    .getUser()
                                    .getFirstName()
                    ))
                    .append(";")

                    .append(csv(
                            inscrit.getSujet().getTitre()
                    ))
                    .append(";")

                    .append(csv(
                            inscrit.getSujet()
                                    .getFormationDoctorale()
                                    .getTitre()
                    ))
                    .append(";").append(csv(inscrit.getSujet().getFormationDoctorale().getCed().getTitre()))
                    .append(";").append(csv(inscrit.getSujet().getProfesseur().getLabo() == null ? "" :
                            inscrit.getSujet().getProfesseur().getLabo().getNomLaboratoire()))
                    .append("\n");
        }

        rapport.append("\nFormation;Inscriptions validees\n");
        inscriptions.stream().collect(java.util.stream.Collectors.groupingBy(
                i -> java.util.Objects.toString(i.getSujet().getFormationDoctorale().getTitre(), "-"),
                java.util.TreeMap::new, java.util.stream.Collectors.counting()))
                .forEach((formation, nombre) -> rapport.append(csv(formation)).append(";").append(nombre).append("\n"));
        byte[] contenu = rapport.toString()
                .getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=rapport-inscriptions-pole.csv"
                )
                .contentType(
                        MediaType.parseMediaType(
                                "text/csv;charset=UTF-8"
                        )
                )
                .body(contenu);
    }


    // =========================================
    // 6. GERER LE CALENDRIER
    // =========================================

    // Consulter le calendrier

    @org.springframework.security.access.prepost.PreAuthorize("isAuthenticated()")
    @GetMapping("/professeur/calendrier")
    public ResponseEntity<List<DirecteurPoleCalendrier>> getCalendrier() {

        return ResponseEntity.ok(
                directeurPoleCalendrierService.findAll().stream().filter(p -> Boolean.TRUE.equals(p.getDiffuse())).toList()
        );
    }


    // Ajouter une période

    @GetMapping("/pole/periodes")
    public List<DirecteurPoleCalendrier> brouillons() { return directeurPoleCalendrierService.findAll(); }

    @PostMapping("/pole/periodes/diffuser")
    public void diffuser() { directeurPoleCalendrierService.diffuser(); }

    @PostMapping("/professeur/calendrier")
    public ResponseEntity<DirecteurPoleCalendrier> ajouterCalendrier(
            @RequestBody DirecteurPoleCalendrier calendrier,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        DirecteurPoleCalendrier nouveau =
                directeurPoleCalendrierService.create(calendrier);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouveau);
    }


    // Modifier une période

    @PutMapping("/professeur/calendrier/{id}")
    public ResponseEntity<DirecteurPoleCalendrier> modifierCalendrier(
            @PathVariable Integer id,
            @RequestBody DirecteurPoleCalendrier calendrier,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        DirecteurPoleCalendrier modifie =
                directeurPoleCalendrierService.update(
                        id,
                        calendrier
                );

        return ResponseEntity.ok(modifie);
    }


    // Supprimer une période

    @DeleteMapping("/professeur/calendrier/{id}")
    public ResponseEntity<Void> supprimerCalendrier(
            @PathVariable Integer id,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        directeurPoleCalendrierService.delete(id);

        return ResponseEntity.noContent().build();
    }


    // =========================================
    // 7. PUBLIER LA LISTE PRINCIPALE (LP)
    // =========================================

    @PostMapping({"/publier-liste-principale/", "/publier-liste-principale"})
    @Transactional
    public ResponseEntity<?> publierListePrincipale(
            Authentication authentication) {

        verifierDirecteurPole(authentication);
        if (!periodes.publication("LP")) {
            return ResponseEntity.status(409).body(java.util.Map.of("message", "Publication hors calendrier"));
        }
        


        int nombre = 0;

        List<Examiner> resultats = publicationRepository.verrouillerResultats();

        for (Examiner examiner : resultats) {

            String decision = examiner.getDecision();

            boolean listePrincipale =
                    "LP".equalsIgnoreCase(decision)
                            || "accepte".equalsIgnoreCase(decision);

            if (listePrincipale
                    && Boolean.TRUE.equals(examiner.getValider())
                    && !Boolean.TRUE.equals(examiner.getPublier())) {

                publierResultat(examiner);

                nombre++;
            }
        }

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        nombre + " résultat(s) de la liste principale publié(s)",
                        "nombrePublies",
                        nombre
                )
        );
    }


    // =========================================
    // 8. PUBLIER LA LISTE D'ATTENTE (LA)
    // =========================================

    @PostMapping("/publier-liste-attente/")
    @Transactional
    public ResponseEntity<?> publierListeAttente(
            Authentication authentication) {

        verifierDirecteurPole(authentication);
        if (!periodes.publication("LA")) {
            return ResponseEntity.status(409).body(java.util.Map.of("message", "Publication hors calendrier"));
        }
        


        int nombre = 0;

        List<Examiner> resultats = publicationRepository.verrouillerResultats();

        for (Examiner examiner : resultats) {

            String decision = examiner.getDecision();

            boolean listeAttente =
                    "LA".equalsIgnoreCase(decision)
                            || "attente".equalsIgnoreCase(decision);

            if (listeAttente
                    && Boolean.TRUE.equals(examiner.getValider())
                    && !Boolean.TRUE.equals(examiner.getPublier())) {

                publierResultat(examiner);

                nombre++;
            }
        }

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        nombre + " résultat(s) de la liste d'attente publié(s)",
                        "nombrePublies",
                        nombre
                )
        );
    }


    // =========================================
    // ENDPOINTS EXISTANTS CONSERVES
    // =========================================

    // Consultation des commissions

    @GetMapping("/get-all-commissions/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<CommissionResponse>>
    getAllCommissions(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        List<CommissionResponse> commissions =
                commissionService.findAll()
                        .stream()
                        .map(c ->
                                dtoMapper.toCommissionResponse(
                                        c,
                                        Collections.emptyList(),
                                        Collections.emptyList()
                                )
                        )
                        .toList();

        return ResponseEntity.ok(
                paginer(commissions, limit, offset)
        );
    }


    // Publication des sujets déjà existante

    private final com.tppartdeux.edoctorat.repository.professeur.SujetRepository catalogue;

    @GetMapping("/publication/sujets")
    @Transactional(readOnly = true)
    public List<FicheSujet> catalogueSujets() {
        return catalogue.findAll().stream().map(FicheSujet::of).toList();
    }

    @PatchMapping("/publier-sujets/")
    @Transactional
    public Map<String, Object> publierSujets(@RequestBody java.util.Set<Long> ids) {
        periodes.exiger("SUJETS");
        if (ids.isEmpty() || ids.contains(null)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sélection vide ou invalide");
        var sujets = catalogue.pourPublication(ids);
        if (sujets.size() != ids.size()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Sujet introuvable");
        int nombre = 0;
        for (var sujet : sujets) {
            if (Boolean.TRUE.equals(sujet.getPublier())) continue;
            if (!FicheSujet.of(sujet).eligible()) throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Sujet incomplet ou formation hors CED : " + sujet.getId());
            sujet.setPublier(true);
            nombre++;
        }
        return Map.of("nombrePublies", nombre, "ignores", ids.size() - nombre);
    }


    // =========================================
    // METHODES UTILITAIRES
    // =========================================

    // Vérifier le rôle du directeur de Pôle

    private void verifierDirecteurPole(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof
                AnonymousAuthenticationToken) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non authentifié"
            );
        }

        boolean directeurPole =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(authority ->
                                "ROLE_DIRECTEUR_POLE".equals(
                                        authority.getAuthority()
                                )
                        );

        if (!directeurPole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Action réservée au directeur de Pôle"
            );
        }
    }


    // Pagination

    private <T> ResultDTO<T> paginer(
            List<T> donnees,
            Integer limit,
            Integer offset) {

        if ((limit != null && limit < 0)
                || (offset != null && offset < 0)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Pagination invalide"
            );
        }

        int start = offset != null ? offset : 0;

        start = Math.min(start, donnees.size());

        int end = limit != null
                ? (int) Math.min(
                (long) start + limit,
                donnees.size()
        )
                : donnees.size();

        List<T> resultat = donnees.subList(start, end);

        return ResultDTO.of(
                resultat,
                donnees.size(),
                null,
                null
        );
    }


    // Sécuriser les valeurs du fichier CSV

    private String csv(String valeur) {

        if (valeur == null) {
            return "\"\"";
        }

        String texte = valeur.stripLeading();

        if (valeur.startsWith("\t")
                || valeur.startsWith("\r")
                || valeur.startsWith("\n")
                || (!texte.isEmpty()
                && "=+-@＝＋－＠".indexOf(texte.charAt(0)) >= 0)) {

            valeur = "'" + valeur;
        }

        return "\"" + valeur.replace("\"", "\"\"") + "\"";
    }
}