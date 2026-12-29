package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.ced.ResultatCedResponse;
import com.tppartdeux.edoctorat.dto.professeur.*;

import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.*;

import com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository;
import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;

import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.*;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;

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
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DirecteurPoleController {

    private final SujetService sujetService;

    private final CommissionService commissionService;

    private final InscriptionService inscriptionService;

    private final PostulerService postulerService;

    private final ExaminerService examinerService;

    private final DtoMapperService dtoMapper;

    private final DirecteurPoleCalendrierService
            directeurPoleCalendrierService;

    private final ExaminerRepository examinerRepository;

    private final FormationDoctoraleRepository
            formationDoctoraleRepository;


    // =========================================
    // 1. CONSULTER LES CANDIDATS
    // =========================================

    @GetMapping("/get-all-candidats/")
    @Transactional(readOnly = true)
    public ResponseEntity<ResultDTO<PostulerResponse>>
    getAllCandidats(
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
    public ResponseEntity<ResultDTO<SujetResponse>>
    getAllSujets(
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
    public ResponseEntity<ResultDTO<ResultatCedResponse>>
    getAllResultats(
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
    public ResponseEntity<ResultDTO<InscriptionResponse>>
    getAllInscriptions(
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
    public ResponseEntity<byte[]>
    telechargerRapportInscription(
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

        rapport.append(
                "ID;Nom;Prenom;Sujet;Formation doctorale\n"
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
                    .append("\n");
        }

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

    @GetMapping("/professeur/calendrier")
    public ResponseEntity<List<DirecteurPoleCalendrier>>
    getCalendrier() {

        return ResponseEntity.ok(
                directeurPoleCalendrierService.findAll()
        );
    }


    // Ajouter une periode

    @PostMapping("/professeur/calendrier")
    public ResponseEntity<DirecteurPoleCalendrier>
    ajouterCalendrier(
            @RequestBody DirecteurPoleCalendrier calendrier,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        DirecteurPoleCalendrier nouveau =
                directeurPoleCalendrierService.create(
                        calendrier
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouveau);
    }


    // Modifier une periode

    @PutMapping("/professeur/calendrier/{id}")
    public ResponseEntity<DirecteurPoleCalendrier>
    modifierCalendrier(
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


    // Supprimer une periode

    @DeleteMapping("/professeur/calendrier/{id}")
    public ResponseEntity<Void>
    supprimerCalendrier(
            @PathVariable Integer id,
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        directeurPoleCalendrierService.delete(id);

        return ResponseEntity.noContent().build();
    }


    // =========================================
    // 7. FORMATIONS DISPONIBLES
    // POUR LA PUBLICATION
    // =========================================

    @GetMapping("/pole/publication/formations")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getFormationsPublication(
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        var formations = formationDoctoraleRepository
                .findAll()
                .stream()
                .map(f -> Map.of(

                        "id",
                        f.getId(),

                        "titre",
                        f.getTitre(),

                        "cedId",
                        f.getCed().getId(),

                        "cedTitre",
                        f.getCed().getTitre()
                ))
                .toList();

        return ResponseEntity.ok(formations);
    }


    // =========================================
    // 8. APERCU DES LISTES LP ET LA
    // =========================================

    @GetMapping("/pole/publication/apercu")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getApercuPublication(

            @RequestParam("cedId")
            Long cedId,

            @RequestParam("formationId")
            Long formationId,

            @RequestParam("dateDebut")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateDebut,

            @RequestParam("dateFin")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateFin,

            Authentication authentication) {

        verifierDirecteurPole(authentication);

        verifierFormationPublication(
                cedId,
                formationId,
                dateDebut,
                dateFin
        );

        List<Examiner> resultats =
                examinerRepository.findForPublication(
                                formationId,
                                dateDebut,
                                dateFin
                        )
                        .stream()
                        .filter(e ->
                                e.getCommission().getStatut()
                                        != StatutCommission.ANNULEE
                        )
                        .toList();

        long nombreValides =
                resultats.stream()
                        .filter(e ->
                                Boolean.TRUE.equals(
                                        e.getValider()
                                )
                        )
                        .count();

        List<Examiner> lp =
                resultats.stream()
                        .filter(e ->
                                appartientListe(e, "LP")
                        )
                        .toList();

        List<Examiner> la =
                resultats.stream()
                        .filter(e ->
                                appartientListe(e, "LA")
                        )
                        .toList();

        return ResponseEntity.ok(

                Map.of(

                        "nombreEvaluations",
                        resultats.size(),

                        "nombreValides",
                        nombreValides,

                        "nombreNonValides",
                        resultats.size() - nombreValides,

                        "publicationAutorisee",
                        publicationAutorisee(resultats),

                        "listePrincipale",
                        construireListePublication(lp),

                        "listeAttente",
                        construireListePublication(la)
                )
        );
    }


    // =========================================
    // 9. PUBLIER LA LISTE PRINCIPALE (LP)
    // =========================================

    @PostMapping("/publier-liste-principale/")
    @Transactional
    public ResponseEntity<?> publierListePrincipale(

            @RequestParam("cedId")
            Long cedId,

            @RequestParam("formationId")
            Long formationId,

            @RequestParam("dateDebut")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateDebut,

            @RequestParam("dateFin")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateFin,

            Authentication authentication) {

        verifierDirecteurPole(authentication);

        return publierListeResultats(
                cedId,
                formationId,
                dateDebut,
                dateFin,
                "LP"
        );
    }


    // =========================================
    // 10. PUBLIER LA LISTE D'ATTENTE (LA)
    // =========================================

    @PostMapping("/publier-liste-attente/")
    @Transactional
    public ResponseEntity<?> publierListeAttente(

            @RequestParam("cedId")
            Long cedId,

            @RequestParam("formationId")
            Long formationId,

            @RequestParam("dateDebut")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateDebut,

            @RequestParam("dateFin")
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate dateFin,

            Authentication authentication) {

        verifierDirecteurPole(authentication);

        return publierListeResultats(
                cedId,
                formationId,
                dateDebut,
                dateFin,
                "LA"
        );
    }


    // =========================================
    // 11. PUBLIER OU DEPUBLIER UN SEUL SUJET
    // =========================================

    @PatchMapping("/publier-sujets/{id}/")
    @Transactional
    public ResponseEntity<?> changerPublicationSujet(

            @PathVariable("id")
            Long id,

            @RequestParam("publier")
            boolean publier,

            Authentication authentication) {

        verifierDirecteurPole(authentication);

        Sujet sujetActuel =
                sujetService.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Sujet introuvable : " + id
                                )
                        );


        // Empecher la depublication d'un sujet
        // ayant deja des candidatures

        if (!publier
                && Boolean.TRUE.equals(
                sujetActuel.getPublier()
        )) {

            boolean possedeCandidatures =
                    postulerService.findAll()
                            .stream()
                            .anyMatch(p ->

                                    p.getSujet() != null

                                            && id.equals(
                                            p.getSujet().getId()
                                    )
                            );

            if (possedeCandidatures) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Ce sujet possède déjà des candidatures"
                );
            }
        }


        // Modifier uniquement le statut de publication

        Sujet sujet =
                sujetService.changerPublication(
                        id,
                        publier
                );

        return ResponseEntity.ok(

                Map.of(

                        "id",
                        sujet.getId(),

                        "publier",
                        sujet.getPublier(),

                        "message",
                        publier
                                ? "Sujet publié avec succès"
                                : "Sujet dépublié avec succès"
                )
        );
    }


    // =========================================
    // 12. CONSULTER LES COMMISSIONS
    // =========================================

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


    // =========================================
    // 13. PUBLICATION GLOBALE DES SUJETS
    // ANCIEN ENDPOINT CONSERVE
    // =========================================

    @PatchMapping("/publier-sujets/")
    @Transactional
    public ResponseEntity<?> publierSujets(
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        int nombre = 0;

        for (Sujet sujet : sujetService.findAll()) {

            if (!Boolean.TRUE.equals(
                    sujet.getPublier()
            )) {

                sujet.setPublier(true);

                sujetService.update(
                        sujet.getId(),
                        sujet
                );

                nombre++;
            }
        }

        return ResponseEntity.ok(

                Map.of(
                        "message",
                        nombre + " sujet(s) publié(s)",

                        "nombrePublies",
                        nombre
                )
        );
    }


    // =========================================
    // 14. METHODES UTILITAIRES DE PUBLICATION
    // =========================================

    private ResponseEntity<?> publierListeResultats(

            Long cedId,
            Long formationId,
            LocalDate dateDebut,
            LocalDate dateFin,
            String typeListe) {

        verifierFormationPublication(
                cedId,
                formationId,
                dateDebut,
                dateFin
        );


        // Recuperer et verrouiller les evaluations
        // pendant la transaction

        List<Examiner> resultats =
                examinerRepository
                        .findForPublicationWithLock(
                                formationId,
                                dateDebut,
                                dateFin
                        )
                        .stream()
                        .filter(e ->
                                e.getCommission().getStatut()
                                        != StatutCommission.ANNULEE
                        )
                        .toList();


        // Refuser la publication si aucune evaluation
        // ou si la validation est incomplete

        if (!publicationAutorisee(resultats)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aucun résultat ou validation incomplète"
            );
        }


        // Recuperer la liste selectionnee

        List<Examiner> liste =
                resultats.stream()
                        .filter(e ->
                                appartientListe(e, typeListe)
                        )
                        .toList();

        int nombrePublies = 0;


        // Modifier uniquement les resultats
        // qui ne sont pas encore publies

        for (Examiner examiner : liste) {

            if (!Boolean.TRUE.equals(
                    examiner.getPublier()
            )) {

                examiner.setPublier(true);

                examinerRepository.save(examiner);

                nombrePublies++;
            }
        }

        return ResponseEntity.ok(

                Map.of(

                        "message",
                        nombrePublies + " résultat(s) publié(s)",

                        "nombrePublies",
                        nombrePublies,

                        "typeListe",
                        typeListe
                )
        );
    }


    // =========================================
    // VERIFIER LE CED ET LA FORMATION
    // =========================================

    private void verifierFormationPublication(

            Long cedId,
            Long formationId,
            LocalDate dateDebut,
            LocalDate dateFin) {

        if (dateDebut.isAfter(dateFin)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Période invalide"
            );
        }

        FormationDoctorale formation =
                formationDoctoraleRepository
                        .findById(formationId)
                        .orElseThrow(() ->

                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Formation introuvable"
                                )
                        );

        if (!formation.getCed()
                .getId()
                .equals(cedId)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cette formation n'appartient pas à ce CED"
            );
        }
    }


    // =========================================
    // VERIFIER LA VALIDATION DES RESULTATS
    // =========================================

    private boolean publicationAutorisee(
            List<Examiner> resultats) {

        return !resultats.isEmpty()

                && resultats.stream().allMatch(e ->

                Boolean.TRUE.equals(
                        e.getValider()
                )

                        && e.getDecision() != null

                        && !e.getDecision().isBlank()
        );
    }


    // =========================================
    // IDENTIFIER LA LISTE LP OU LA
    // =========================================

    private boolean appartientListe(
            Examiner examiner,
            String typeListe) {

        String decision = examiner.getDecision();

        if (decision == null) {

            return false;
        }

        decision = decision.trim();

        if ("LP".equals(typeListe)) {

            return "LP".equalsIgnoreCase(decision)

                    || "accepte".equalsIgnoreCase(decision);
        }

        if ("LA".equals(typeListe)) {

            return "LA".equalsIgnoreCase(decision)

                    || "attente".equalsIgnoreCase(decision);
        }

        return false;
    }


    // =========================================
    // CONSTRUIRE LES DONNEES POUR LE FRONTEND
    // =========================================

    private List<ResultatPublication>
    construireListePublication(
            List<Examiner> resultats) {

        return resultats.stream()
                .map(e -> new ResultatPublication(

                        e.getId(),

                        e.getCandidat().getId(),

                        e.getCandidat()
                                .getUser()
                                .getLastName(),

                        e.getCandidat()
                                .getUser()
                                .getFirstName(),

                        e.getSujet().getTitre(),

                        e.getDecision(),

                        Boolean.TRUE.equals(
                                e.getValider()
                        ),

                        Boolean.TRUE.equals(
                                e.getPublier()
                        )
                ))
                .toList();
    }


    // =========================================
    // DTO DE PUBLICATION
    // =========================================

    public record ResultatPublication(

            Long id,

            Long candidatId,

            String nom,

            String prenom,

            String sujet,

            String decision,

            boolean valider,

            boolean publier

    ) {
    }


    // =========================================
    // 15. VERIFIER LE ROLE DIRECTEUR DE POLE
    // =========================================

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


    // =========================================
    // 16. PAGINATION
    // =========================================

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

        int start = offset != null
                ? offset
                : 0;

        start = Math.min(
                start,
                donnees.size()
        );

        int end = limit != null

                ? (int) Math.min(
                (long) start + limit,
                donnees.size()
        )

                : donnees.size();

        List<T> resultat =
                donnees.subList(start, end);

        return ResultDTO.of(

                resultat,

                donnees.size(),

                null,

                null
        );
    }


    // =========================================
    // 17. SECURISER LES VALEURS DU CSV
    // =========================================

    private String csv(String valeur) {

        if (valeur == null) {

            return "\"\"";
        }

        String texte = valeur.stripLeading();

        if (valeur.startsWith("\t")

                || valeur.startsWith("\r")

                || valeur.startsWith("\n")

                || (!texte.isEmpty()

                && "=+-@＝＋－＠".indexOf(
                texte.charAt(0)
        ) >= 0)) {

            valeur = "'" + valeur;
        }

        return "\""

                + valeur.replace("\"", "\"\"")

                + "\"";
    }
}