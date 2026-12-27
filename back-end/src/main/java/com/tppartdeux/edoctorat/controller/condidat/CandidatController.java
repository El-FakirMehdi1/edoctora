package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.professeur.ConfigResponse;
import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatResponse;
import com.tppartdeux.edoctorat.dto.candidat.AnnexeResponse;
import com.tppartdeux.edoctorat.dto.candidat.DiplomeResponse;
import com.tppartdeux.edoctorat.dto.candidat.DiplomeRequest;
import com.tppartdeux.edoctorat.dto.professeur.PostulerResponse;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;
import com.tppartdeux.edoctorat.model.candidat.Annexe;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import com.tppartdeux.edoctorat.model.candidat.Notification;
import com.tppartdeux.edoctorat.model.candidat.Pays;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.candidat.PaysRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.CandidatService;
import com.tppartdeux.edoctorat.service.candidat.CandidatFileService;
import com.tppartdeux.edoctorat.service.candidat.DiplomeFileService;
import com.tppartdeux.edoctorat.service.candidat.DiplomeService;
import com.tppartdeux.edoctorat.service.candidat.AnnexeService;
import com.tppartdeux.edoctorat.service.candidat.NotificationService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.SujetService;
import com.tppartdeux.edoctorat.service.auth.UserService;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.dto.professeur.NotificationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.FileNotFoundException;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/candidat")
@RequiredArgsConstructor
public class CandidatController {

    private final CandidatService candidatService;
    private final CandidatFileService candidatFileService;
    private final DiplomeFileService diplomeFileService;
    private final DiplomeService diplomeService;
    private final AnnexeService annexeService;
    private final PostulerService postulerService;
    private final com.tppartdeux.edoctorat.repository.candidat.CandidatRepository candidats;
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission periodes;
    private final com.tppartdeux.edoctorat.service.professeur.ExaminerService examinerService;
    private final com.tppartdeux.edoctorat.service.professeur.InscriptionService inscriptionService;

    private Candidat proprietaire(java.security.Principal principal) {
        return userService.findByUsername(principal.getName()).flatMap(candidatService::findByUser)
                .flatMap(c -> candidats.verrouiller(c.getId())).orElseThrow();
    }

    private boolean modifiable(Candidat candidat, Postuler postuler) {
        return postuler != null && candidat.getId().equals(postuler.getCandidat().getId())
                && !Boolean.TRUE.equals(postuler.getSelected()) && periodes.peutPostuler() && periodes.active("MODIFICATION");
    }

    private final SujetService sujetService;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;
    private final DtoMapperService dtoMapper;
    private final PaysRepository paysRepository;
    private final NotificationService notificationService;

    // --- INFOS PERSONNELLES ---

    @GetMapping("/info/")
    public ResponseEntity<CandidatResponse> getCandidatInfo(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) candidat = createDefaultCandidat(user);

            return ResponseEntity.ok(dtoMapper.toCandidatResponse(candidat));
        } catch (Exception e) {

            return ResponseEntity.status(401).build();
        }
    }

    private Candidat createDefaultCandidat(User user) {
        Pays defaultPays = paysRepository.findByNom("Maroc")
                .orElseGet(() -> paysRepository.save(Pays.builder().nom("Maroc").build()));

        Candidat candidat = Candidat.builder()
                .user(user).cne("").cin("").villeDeNaissance("").ville("")
                .dateDeNaissance(LocalDate.of(2000, 1, 1))
                .pays(defaultPays).fonctionaire(false).etatDossier(0).build();
        return candidatService.create(candidat);
    }

    @PutMapping("/info/")
    public ResponseEntity<CandidatResponse> updateCandidatInfo(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody Map<String, Object> candidatData) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.notFound().build();

            updateCandidatFromMap(candidat, candidatData);
            Candidat updated = candidatService.update(candidat.getId(), candidat);
            return ResponseEntity.ok(dtoMapper.toCandidatResponse(updated));
        } catch (Exception e) {
            return ResponseEntity.status(400).build();
        }
    }

    private void updateCandidatFromMap(Candidat candidat, Map<String, Object> data) {
        if (data.containsKey("cne")) candidat.setCne((String) data.get("cne"));
        if (data.containsKey("cin")) candidat.setCin((String) data.get("cin"));
        if (data.containsKey("adresse")) candidat.setAdresse((String) data.get("adresse"));
        if (data.containsKey("ville")) candidat.setVille((String) data.get("ville"));
        if (data.containsKey("telCandidat")) candidat.setTelCandidat((String) data.get("telCandidat"));
        if (data.containsKey("sexe")) candidat.setSexe((String) data.get("sexe"));
    }

    @PostMapping(value = "/info/{type}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CandidatResponse> uploadCandidatFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String type,
            @RequestParam("file") MultipartFile file) throws IOException {
        try {
            String token = authHeader.replace("Bearer ", "");
            Candidat candidat = candidatFileService.saveFile(token, type, file);
            return ResponseEntity.ok(dtoMapper.toCandidatResponse(candidat));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/info/{type}/file")
    public ResponseEntity<Resource> getCandidatFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String type) throws IOException {
        String token = authHeader.replace("Bearer ", "");
        Resource file;
        try {
            file = candidatFileService.getFile(token, type);
        } catch (java.io.FileNotFoundException | java.util.NoSuchElementException manque) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException typeInvalide) {
            return ResponseEntity.badRequest().build();
        }
        MediaType contentType = MediaType.parseMediaType(java.util.Objects.toString(Files.probeContentType(file.getFile().toPath()),"application/octet-stream"));
        String disposition = "cv".equals(type) ? "attachment" : "inline";

        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition + "; filename=\"" + file.getFilename() + "\"")
                .body(file);
    }

    // --- PARCOURS (DIPLOMES) ---

    @GetMapping("/parcours/")
    public ResponseEntity<ResultDTO<DiplomeResponse>> getCandidatParcours(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            List<Diplome> diplomes = diplomeService.findByCurrentCandidat(token);
            List<DiplomeResponse> responses = diplomes.stream().map(this::toDiplomeResponse).collect(Collectors.toList());
            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (NoSuchElementException e) {
            return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }

    @PostMapping("/parcours/")
    public ResponseEntity<ResultDTO<DiplomeResponse>> addDiplome(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody DiplomeRequest diplomeRequest) {
        try {
            String token = authHeader.replace("Bearer ", "");
            diplomeService.createForCurrentCandidat(token, diplomeRequest);
            List<Diplome> diplomes = diplomeService.findByCurrentCandidat(token);
            List<DiplomeResponse> responses = diplomes.stream().map(this::toDiplomeResponse).collect(Collectors.toList());
            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PatchMapping("/parcours/{id}/")
    public ResponseEntity<DiplomeResponse> updateDiplome(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @RequestBody DiplomeRequest diplomeData) {
        try {
            String token = authHeader.replace("Bearer ", "");
            Diplome updated = diplomeService.updateForCurrentCandidat(token, id, diplomeData);
            return ResponseEntity.ok(toDiplomeResponse(updated));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/parcours/{id}/")
    public ResponseEntity<Void> deleteDiplome(@RequestHeader("Authorization") String authHeader, @PathVariable Long id) {
        try {
            String token = authHeader.replace("Bearer ", "");
            diplomeService.deleteForCurrentCandidat(token, id);
            return ResponseEntity.noContent().build();
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping(value = "/parcours/{id}/annexes/{type}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AnnexeResponse> uploadDiplomeFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @PathVariable String type,
            @RequestParam("file") MultipartFile file) throws IOException {
        try {
            String token = authHeader.replace("Bearer ", "");
            Annexe annexe = diplomeFileService.saveFile(token, id, type, file);
            return ResponseEntity.ok(dtoMapper.toAnnexeResponse(annexe));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/parcours/{id}/annexes/{type}")
    public ResponseEntity<Resource> getDiplomeFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @PathVariable String type) throws IOException {
        try {
            String token = authHeader.replace("Bearer ", "");
            Resource file = diplomeFileService.getFile(token, id, type);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(file.getFilename()).build().toString())
                    .body(file);
        } catch (NoSuchElementException | FileNotFoundException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    private DiplomeResponse toDiplomeResponse(Diplome diplome) {
        return dtoMapper.toDiplomeResponse(diplome, annexeService.findByDiplome(diplome));
    }

    // --- CONFIGURATION ---

    @GetMapping("/get-base-config/")
    public ResponseEntity<ConfigResponse> getBaseConfig() {
        var periode = periodes.candidatures();
        ConfigResponse config = ConfigResponse.builder()
                .maxSujetPostuler(3)
                .dateDebutPostulerSujetCandidat(periode.map(p -> p.getDateDebut()).orElse(null))
                .dateFinPostulerSujetCandidat(periode.map(p -> p.getDateFin()).orElse(null))
                .dateDebutModifierSujetProf(LocalDate.now().minusMonths(2))
                .dateFinModifierSujetProf(LocalDate.now().plusMonths(1))
                .build();
        return ResponseEntity.ok(config);
    }

    // --- SUJETS PUBLIÉS ---

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping("/get-published-subjects")
    public ResponseEntity<ResultDTO<SujetResponse>> getPublishedSubjects(
            @RequestParam(defaultValue = "10") Integer limit,
            @RequestParam(defaultValue = "0") Integer offset) {

        List<Sujet> sujetsList = sujetService.findByPublier(true).stream()
                .sorted(java.util.Comparator.comparing(Sujet::getId)).toList();
        int start = Math.min(Math.max(0, offset), sujetsList.size());
        int end = start + Math.min(Math.max(0, limit), sujetsList.size() - start);

        List<SujetResponse> responses = sujetsList.subList(start, end)
                .stream().map(dtoMapper::toSujetResponse).collect(Collectors.toList());

        String next = end < sujetsList.size() ? "/api/candidat/get-published-subjects?limit=" + limit + "&offset=" + end : null;
        String previous = start > 0 ? "/api/candidat/get-published-subjects?limit=" + limit + "&offset=" + Math.max(0, start - limit) : null;

        return ResponseEntity.ok(ResultDTO.of(responses, sujetsList.size(), next, previous));
    }

    // --- POSTULATIONS ---

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping("/postules/")
    public ResponseEntity<ResultDTO<PostulerResponse>> getCandidatPostules(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));

            List<Postuler> postules = postulerService.findByCandidat(candidat);
            List<PostulerResponse> responses = postules.stream().map(dtoMapper::toPostulerResponse).collect(Collectors.toList());
            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/postules/")
    public ResponseEntity<PostulerResponse> postuler(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody Map<String, Object> body) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.notFound().build();

            Long sujetId = Long.valueOf(body.get("sujet").toString());
            Sujet sujet = sujetService.findById(sujetId).orElse(null);
            if (sujet == null) return ResponseEntity.notFound().build();

            candidat = candidats.verrouiller(candidat.getId()).orElseThrow();
            if (!Boolean.TRUE.equals(sujet.getPublier()) || !periodes.peutPostuler()) return ResponseEntity.status(403).build();
            List<Postuler> existantes = postulerService.findByCandidat(candidat);
            if (existantes.stream().anyMatch(p -> Boolean.TRUE.equals(p.getConfirmed())) && !periodes.active("MODIFICATION")) return ResponseEntity.status(403).build();
            if (existantes.size() >= 3 || existantes.stream().anyMatch(p -> sujetId.equals(p.getSujet().getId())
                    || Boolean.TRUE.equals(p.getSelected()))) return ResponseEntity.status(409).build();
            Postuler postuler = Postuler.builder().candidat(candidat).sujet(sujet)
                    .selected(false).confirmed(false).build();
            Postuler created = postulerService.create(postuler);
            return new ResponseEntity<>(dtoMapper.toPostulerResponse(created), HttpStatus.CREATED);
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }

    @org.springframework.transaction.annotation.Transactional
    @PatchMapping("/postules/{id}/")
    public ResponseEntity<PostulerResponse> updatePostuler(java.security.Principal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            Candidat titulaire = proprietaire(principal);
            Postuler postuler = postulerService.findById(id).orElse(null);
            if (postuler == null) return ResponseEntity.notFound().build();

            if (postuler.getCandidat()==null || !postuler.getCandidat().getId().equals(titulaire.getId()))
                return ResponseEntity.status(403).build();
            if (!modifiable(titulaire, postuler)) return ResponseEntity.status(403).build();
            if (body.containsKey("pathFile") && !java.util.Objects.equals(body.get("pathFile"), postuler.getPathFile())) {
                return ResponseEntity.badRequest().build();
            }

            Postuler updated = postulerService.update(id, postuler);
            return ResponseEntity.ok(dtoMapper.toPostulerResponse(updated));
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }

    @org.springframework.transaction.annotation.Transactional
    @DeleteMapping("/postules/{id}")
    public ResponseEntity<Void> deletePostuler(@PathVariable Long id, java.security.Principal principal) {
        try {
            Candidat candidat = proprietaire(principal);
            var retrait = postulerService.findById(id).orElse(null);
            if (retrait != null && modifiable(candidat, retrait) && examinerService.findByCandidat(candidat).stream()
                    .anyMatch(e -> e.getSujet().getId().equals(retrait.getSujet().getId()))) return ResponseEntity.status(409).build();
            if (!modifiable(candidat, retrait)) return ResponseEntity.status(403).build();
            postulerService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/postules/confirm")
    public ResponseEntity<ResultDTO<PostulerResponse>> confirmPostulations(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody Map<String, Object> body) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.notFound().build();

            Candidat titulaire = candidats.verrouiller(candidat.getId()).orElseThrow();
            if (!periodes.peutPostuler()) return ResponseEntity.status(403).build();
            if (!(body.get("postulationIds") instanceof List<?> demandes) || demandes.isEmpty()
                    || demandes.size() > 3) return ResponseEntity.badRequest().build();
            List<Long> ids = demandes.stream().map(v -> Long.valueOf(v.toString())).distinct().toList();
            List<Postuler> confirmedPostulations = postulerService.findByCandidat(titulaire).stream()
                    .filter(p -> ids.contains(p.getId()) && Boolean.TRUE.equals(p.getSujet().getPublier())).toList();
            if (confirmedPostulations.size() != ids.size()) return ResponseEntity.status(403).build();
            if (!periodes.active("MODIFICATION") && postulerService.findByCandidat(titulaire).stream()
                    .anyMatch(p -> Boolean.TRUE.equals(p.getConfirmed()))
                    && confirmedPostulations.stream().anyMatch(p -> !Boolean.TRUE.equals(p.getConfirmed()))) return ResponseEntity.status(403).build();
            confirmedPostulations.forEach(p -> p.setConfirmed(true));
            List<PostulerResponse> responses = confirmedPostulations.stream()
                    .map(dtoMapper::toPostulerResponse).collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }

    // --- NOTIFICATIONS ---

    // GET /api/candidat/notifications
    @PostMapping("/depot")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Void> declarerDepot(java.security.Principal principal) {
        periodes.exiger("DEPOT");
        var moi = proprietaire(principal);
        var inscriptions = inscriptionService.findByCandidat(moi);
        if (inscriptions.size()!=1) return ResponseEntity.status(409).build();
        var dossier = inscriptions.getFirst();
        var sujet = dossier.getSujet().getId();
        if (Boolean.TRUE.equals(dossier.getValider()) || postulerService.findByCandidat(moi).stream()
                .noneMatch(p -> Boolean.TRUE.equals(p.getSelected()) && sujet.equals(p.getSujet().getId())))
            return ResponseEntity.status(409).build();
        if (dossier.getDateDiposeDossier()==null)
            dossier.setDateDiposeDossier(java.time.LocalDate.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/suivi")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public Map<String,Object> suivi(java.security.Principal principal) {
        var user = userService.findByUsername(principal.getName()).orElseThrow();
        var moi = candidatService.findByUser(user).orElseThrow();
        var choix = postulerService.findByCandidat(moi);
        var notes = examinerService.findByCandidat(moi);
        var dossier = inscriptionService.findByCandidat(moi);
        Map<String,Object> suivi = new java.util.LinkedHashMap<>();
        suivi.put("total", choix.size());
        suivi.put("confirmes", choix.stream().filter(p -> Boolean.TRUE.equals(p.getConfirmed())).count());
        suivi.put("commentaire", moi.getCommentaireScolarite());
        suivi.put("etat", moi.getEtatDossier());
        suivi.put("inscription", dossier.isEmpty() ? "Aucun choix final" :
                Boolean.TRUE.equals(dossier.getFirst().getValider()) ? "Validée" :
                dossier.getFirst().getDateDiposeDossier() == null ? "En attente de dépôt" : moi.getEtatDossier()==null ? "Dépôt déclaré" : "Dossier à compléter");
        suivi.put("resultats", notes.stream().filter(e -> Boolean.TRUE.equals(e.getPublier()))
                .map(e -> Map.of("reference",e.getId(),"sujet", e.getSujet().getTitre(), "decision", java.util.Objects.toString(e.getDecision(), "-"))).toList());
        suivi.put("convocations", notificationService.findByCandidat(moi).stream()
                .filter(n -> "CONVOCATION".equals(n.getType()) && n.getCommission()!=null && n.getSujet()!=null)
                .map(n -> Map.of("sujet", n.getSujet().getTitre(), "jour", java.util.Objects.toString(n.getCommission().getDateCommission(),"-"),
                        "heure", java.util.Objects.toString(n.getCommission().getHeure(),"-"), "lieu", java.util.Objects.toString(n.getCommission().getLieu(),"-"))).toList());
        return suivi;
    }

    @GetMapping("/notifications")
    public ResponseEntity<ResultDTO<NotificationResponse>> getCandidatNotifications(
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Récupérer le token
            String token = authHeader.replace("Bearer ", "");

            // 2. Récupérer l'utilisateur connecté
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 3. Récupérer le candidat connecté
            Candidat candidat = candidatService.findByUser(user).orElse(null);

            if (candidat == null) {
                return ResponseEntity.ok(
                        ResultDTO.of(Collections.emptyList())
                );
            }

            // 4. Récupérer uniquement ses notifications
            List<Notification> notifications =
                    notificationService.findByCandidat(candidat);

            // 5. Transformer les Entities en DTO
            var evaluations = examinerService.findByCandidat(candidat);
            var inscriptions = inscriptionService.findByCandidat(candidat);
            List<NotificationResponse> responses = notifications.stream()
                    .filter(n -> !"INSCRIPTION_VALIDEE".equals(n.getType()) && !"DOSSIER_INCOMPLET".equals(n.getType())
                            || inscriptions.stream().anyMatch(i -> n.getSujet() != null
                                && i.getSujet().getId().equals(n.getSujet().getId())
                                && Boolean.TRUE.equals(i.getValider()) == "INSCRIPTION_VALIDEE".equals(n.getType())))
                    .filter(n -> n.getType() == null || !n.getType().startsWith("RESULTAT_")
                            || evaluations.stream().anyMatch(e ->
                                Boolean.TRUE.equals(e.getPublier()) && n.getCommission() != null && n.getSujet() != null
                                && e.getCommission().getId().equals(n.getCommission().getId())
                                && e.getSujet().getId().equals(n.getSujet().getId())
                                && n.getType().equals("RESULTAT_" + e.getDecision())))
                    .map(dtoMapper::toNotificationResponse)
                    .collect(Collectors.toList());

            // 6. Retourner les DTO
            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {

            return ResponseEntity.status(401).build();
        }
    }
    // POST /api/candidat/postules/final-choice
    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/postules/final-choice")
    public ResponseEntity<?> chooseFinalSujet(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody Map<String, Object> body) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.notFound().build();

            candidats.verrouiller(candidat.getId()).orElseThrow();
            Long postulationId = Long.valueOf(body.get("postulationId").toString());
            Postuler chosen = postulerService.findById(postulationId).orElse(null);
            if (chosen == null || !chosen.getCandidat().getId().equals(candidat.getId())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Postulation invalide"));
            }

            // 1. Marquer ce sujet comme sélectionné
            boolean admis = examinerService.findByCandidat(candidat).stream()
                    .anyMatch(e -> e.getSujet().getId().equals(chosen.getSujet().getId())
                            && Boolean.TRUE.equals(e.getPublier()) && Boolean.TRUE.equals(e.getValider())
                            && ("LP".equalsIgnoreCase(e.getDecision()) || "accepte".equalsIgnoreCase(e.getDecision())));
            if (!periodes.active("CHOIX")) return ResponseEntity.status(403).build();
            if (!admis || !Boolean.TRUE.equals(chosen.getConfirmed())) return ResponseEntity.status(403).build();
            var inscriptions = inscriptionService.findByCandidat(candidat);
            if (inscriptions.stream().anyMatch(i -> !i.getSujet().getId().equals(chosen.getSujet().getId()))) {
                return ResponseEntity.status(409).build();
            }
            if (postulerService.findByCandidat(candidat).stream().anyMatch(p ->
                    Boolean.TRUE.equals(p.getSelected()) && !p.getId().equals(chosen.getId()))) return ResponseEntity.status(409).build();
            if (inscriptions.isEmpty()) {
                inscriptionService.create(com.tppartdeux.edoctorat.model.professeur.Inscription.builder()
                        .sujet(chosen.getSujet()).candidat(candidat).valider(false).build());
            }
            chosen.setSelected(true);
            chosen.setConfirmed(true);
            postulerService.update(chosen.getId(), chosen);

            // 2. Désélectionner tous les autres
            List<Postuler> allPostulations = postulerService.findByCandidat(candidat);
            for (Postuler p : allPostulations) {
                if (!p.getId().equals(chosen.getId())) {
                    p.setSelected(false);
                    postulerService.update(p.getId(), p);
                }
            }

            return ResponseEntity.ok(Map.of("message", "Choix final enregistré avec succès !"));
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }
}