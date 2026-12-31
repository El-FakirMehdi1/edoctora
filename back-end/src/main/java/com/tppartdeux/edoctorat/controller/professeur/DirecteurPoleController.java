package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository;
import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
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
    private final FluxController flux;
    private final ExaminerRepository examinerRepository;
    private final FormationDoctoraleRepository formationDoctoraleRepository;
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission periodes;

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
                        .filter(Examiner::visibleAuPole)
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
                                e.getValider(), e.getId()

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

    public record FormationPublication(Long id, String titre, Long cedId, String cedTitre) {}

    @GetMapping("/pole/publication/formations")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getFormationsPublication(
            Authentication authentication) {

        verifierDirecteurPole(authentication);

        var formations = formationDoctoraleRepository.findAll().stream()
                .filter(f -> f.getCed() != null)
                .map(f -> new FormationPublication(f.getId(), f.getTitre(),
                        f.getCed().getId(), f.getCed().getTitre()))
                .toList();
        return ResponseEntity.ok(formations);
    }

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

        var evaluations = examinerRepository.findForPublication(formationId, dateDebut, dateFin);
        var resultats = evaluations.stream().filter(Examiner::visibleAuPole).toList();

        var lp = resultats.stream().filter(e -> "LP".equals(e.getDecision())).toList();
        var la = resultats.stream().filter(e -> "LA".equals(e.getDecision())).toList();

        return ResponseEntity.ok(

                Map.of(
                        "nombreEvaluations",
                        evaluations.size(),
                        "nombreValides",
                        resultats.size(),
                        "nombreNonValides",
                        evaluations.size() - resultats.size(),
                        "publicationAutorisee",
                        evaluations.size() == resultats.size() && (!lp.isEmpty() || !la.isEmpty()),
                        "listePrincipale",
                        construireListePublication(lp),
                        "listeAttente",
                        construireListePublication(la)
                )
        );
    }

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

        if (formation.getCed() == null || !formation.getCed()
                .getId()
                .equals(cedId)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cette formation n'appartient pas à ce CED"
            );
        }
    }

    private List<ResultatPublication> construireListePublication(List<Examiner> resultats) {
        return resultats.stream().map(e -> {
            var candidat = e.getCandidat();
            var user = candidat.getUser();
            return new ResultatPublication(e.getId(), candidat.getId(), user.getLastName(),
                    user.getFirstName(), e.getSujet().getTitre(), e.getDecision(),
                    Boolean.TRUE.equals(e.getValider()), Boolean.TRUE.equals(e.getPublier()));
        }).toList();
    }

    public record ResultatPublication(Long id, Long candidatId, String nom, String prenom,
                                      String sujet, String decision, boolean valider, boolean publier) {}

    private static final class ConflitSujet extends ResponseStatusException {
        private final String code;

        private ConflitSujet(String code, String message) {
            super(HttpStatus.CONFLICT, message);
            this.code = code;
        }
    }

    @ExceptionHandler(ConflitSujet.class)
    public ResponseEntity<Map<String, String>> conflitSujet(ConflitSujet erreur) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("code", erreur.code, "message", erreur.getReason()));
    }

    private void verifierPublicationSujets() {
        var periode = periodes.periode("SUJETS").orElseThrow(() -> new ConflitSujet(
                "SUJETS_NON_DIFFUSEE", "Dans Calendrier, enregistrez et diffusez la période « Publication des sujets »."));
        if (periode.ouverteA(java.time.Instant.now())) return;
        var format = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
        throw new ConflitSujet("SUJETS_FERMEE", "Publication des sujets fermée. Période diffusée du "
                + periode.debut().format(format) + " au " + periode.fin().format(format)
                + " (heure de Casablanca).");
    }

    @PatchMapping("/publier-sujets/{id}/")
    @Transactional
    public Map<String, Object> changerPublicationSujet(@PathVariable("id") Long id, @RequestParam("publier") boolean publier) {
        if (publier) {
            publierSujets(java.util.Set.of(id));
        } else {
            var sujet = catalogue.pourPublication(java.util.Set.of(id)).stream().findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sujet introuvable"));
            verifierPublicationSujets();
            if (!postulerService.findBySujet(sujet).isEmpty()) {
                throw new ConflitSujet("CANDIDATURES_EXISTANTES", "Retrait impossible : des candidatures existent pour ce sujet.");
            }
            sujet.setPublier(false);
            catalogue.flush();
        }
        return Map.of("id", id, "publier", publier, "message", publier ? "Sujet en ligne" : "Sujet retiré");
    }

    @PostMapping({"/publier-liste-principale/", "/publier-liste-principale"})
    public Map<String,Integer> publierListePrincipale(@RequestBody java.util.Set<Long> ids, Authentication auth) {
        return flux.publier("LP",ids,auth);
    }

    @PostMapping("/publier-liste-attente/")
    public Map<String,Integer> publierListeAttente(@RequestBody java.util.Set<Long> ids, Authentication auth) {
        return flux.publier("LA",ids,auth);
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
        verifierPublicationSujets();
        if (ids==null || ids.isEmpty() || ids.stream().anyMatch(java.util.Objects::isNull)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sélection vide ou invalide");
        var sujets = catalogue.pourPublication(ids);
        if (sujets.size() != ids.size()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Sujet introuvable");
        int nombre = 0;
        for (var sujet : sujets) {
            if (Boolean.TRUE.equals(sujet.getPublier())) continue;
            var motif = FicheSujet.refusPublication(sujet);
            if (motif != null) throw new ConflitSujet("SUJET_INELIGIBLE", "Sujet " + sujet.getId() + " : " + motif);
            sujet.setPublier(true);
            nombre++;
        }
        catalogue.flush();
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