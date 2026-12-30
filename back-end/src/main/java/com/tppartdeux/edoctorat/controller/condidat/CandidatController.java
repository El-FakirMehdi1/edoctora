package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.professeur.ConfigResponse;
import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatInfoRequest;
import com.tppartdeux.edoctorat.dto.candidat.CandidatResponse;
import com.tppartdeux.edoctorat.dto.candidat.ChoixFinalRequest;
import com.tppartdeux.edoctorat.dto.candidat.ConfirmerPostulationsRequest;
import com.tppartdeux.edoctorat.dto.candidat.ModifierPostulationRequest;
import com.tppartdeux.edoctorat.dto.candidat.PostulerRequest;
import com.tppartdeux.edoctorat.dto.candidat.AnnexeResponse;
import com.tppartdeux.edoctorat.dto.candidat.DiplomeResponse;
import com.tppartdeux.edoctorat.dto.candidat.DiplomeRequest;
import com.tppartdeux.edoctorat.dto.professeur.NotificationResponse;
import com.tppartdeux.edoctorat.dto.professeur.PostulerResponse;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;
import com.tppartdeux.edoctorat.model.candidat.Annexe;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import com.tppartdeux.edoctorat.model.candidat.Notification;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.CandidatService;
import com.tppartdeux.edoctorat.service.candidat.CandidatFileService;
import com.tppartdeux.edoctorat.service.candidat.DiplomeFileService;
import com.tppartdeux.edoctorat.service.candidat.DiplomeService;
import com.tppartdeux.edoctorat.service.candidat.AnnexeService;
import com.tppartdeux.edoctorat.service.candidat.NotificationService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.SujetService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.FileNotFoundException;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@Slf4j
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
    private final SujetService sujetService;
    private final DtoMapperService dtoMapper;
    private final NotificationService notificationService;

    // --- ERREURS : chaque erreur renvoie son vrai code et un message lisible par React ---

    // Règles vérifiées dans les services
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleRegle(ResponseStatusException e) {
        return erreur(e.getStatusCode(), String.valueOf(e.getReason()));
    }

    @ExceptionHandler({ NoSuchElementException.class, FileNotFoundException.class })
    public ResponseEntity<Map<String, String>> handleIntrouvable(Exception e) {
        return erreur(HttpStatus.NOT_FOUND, "Élément introuvable.");
    }

    @ExceptionHandler({ IllegalArgumentException.class, HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class, DataIntegrityViolationException.class })
    public ResponseEntity<Map<String, String>> handleDonneesInvalides(Exception e) {
        return erreur(HttpStatus.BAD_REQUEST, "Données invalides.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleErreurServeur(Exception e) {
        log.error("Erreur dans l'espace candidat", e);
        return erreur(HttpStatus.INTERNAL_SERVER_ERROR, "Une erreur serveur s'est produite.");
    }

    private ResponseEntity<Map<String, String>> erreur(HttpStatusCode code, String message) {
        return ResponseEntity.status(code).body(Map.of("message", message));
    }

    private String getToken(String authHeader) {
        return authHeader.replace("Bearer ", "");
    }

    private Candidat getCurrentCandidat(String authHeader) {
        return candidatService.getCurrentCandidat(getToken(authHeader));
    }

    // --- INFOS PERSONNELLES ---

    @GetMapping("/info/")
    public ResponseEntity<CandidatResponse> getCandidatInfo(@RequestHeader("Authorization") String authHeader) {
        Candidat candidat = candidatService.getOrCreateCurrentCandidat(getToken(authHeader));
        return ResponseEntity.ok(dtoMapper.toCandidatResponse(candidat));
    }

    @PutMapping("/info/")
    public ResponseEntity<CandidatResponse> updateCandidatInfo(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody CandidatInfoRequest request) {
        Candidat updated = candidatService.updateInfos(getToken(authHeader), request);
        return ResponseEntity.ok(dtoMapper.toCandidatResponse(updated));
    }

    @PostMapping(value = "/info/{type}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CandidatResponse> uploadCandidatFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String type,
            @RequestParam("file") MultipartFile file) throws IOException {
        String token = getToken(authHeader);
        Candidat candidat = candidatFileService.saveFile(token, type, file);
        return ResponseEntity.ok(dtoMapper.toCandidatResponse(candidat));
    }

    @GetMapping("/info/{type}/file")
    public ResponseEntity<Resource> getCandidatFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String type) throws IOException {
        String token = getToken(authHeader);
        Resource file = candidatFileService.getFile(token, type);
        MediaType contentType = MediaType.parseMediaType(Files.probeContentType(file.getFile().toPath()));
        String disposition = "cv".equals(type) ? "attachment" : "inline";

        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition + "; filename=\"" + file.getFilename() + "\"")
                .body(file);
    }

    // --- PARCOURS (DIPLOMES) ---

    @GetMapping("/parcours/")
    public ResponseEntity<ResultDTO<DiplomeResponse>> getCandidatParcours(@RequestHeader("Authorization") String authHeader) {
        String token = getToken(authHeader);
        List<Diplome> diplomes = diplomeService.findByCurrentCandidat(token);
        List<DiplomeResponse> responses = diplomes.stream().map(this::toDiplomeResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    @PostMapping("/parcours/")
    public ResponseEntity<ResultDTO<DiplomeResponse>> addDiplome(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody DiplomeRequest diplomeRequest) {
        String token = getToken(authHeader);
        diplomeService.createForCurrentCandidat(token, diplomeRequest);
        List<Diplome> diplomes = diplomeService.findByCurrentCandidat(token);
        List<DiplomeResponse> responses = diplomes.stream().map(this::toDiplomeResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    @PatchMapping("/parcours/{id}/")
    public ResponseEntity<DiplomeResponse> updateDiplome(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @RequestBody DiplomeRequest diplomeData) {
        String token = getToken(authHeader);
        Diplome updated = diplomeService.updateForCurrentCandidat(token, id, diplomeData);
        return ResponseEntity.ok(toDiplomeResponse(updated));
    }

    @DeleteMapping("/parcours/{id}/")
    public ResponseEntity<Void> deleteDiplome(@RequestHeader("Authorization") String authHeader, @PathVariable Long id) {
        String token = getToken(authHeader);
        diplomeService.deleteForCurrentCandidat(token, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/parcours/{id}/annexes/{type}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AnnexeResponse> uploadDiplomeFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @PathVariable String type,
            @RequestParam("file") MultipartFile file) throws IOException {
        String token = getToken(authHeader);
        Annexe annexe = diplomeFileService.saveFile(token, id, type, file);
        return ResponseEntity.ok(dtoMapper.toAnnexeResponse(annexe));
    }

    @GetMapping("/parcours/{id}/annexes/{type}")
    public ResponseEntity<Resource> getDiplomeFile(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @PathVariable String type) throws IOException {
        String token = getToken(authHeader);
        Resource file = diplomeFileService.getFile(token, id, type);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(file.getFilename()).build().toString())
                .body(file);
    }

    private DiplomeResponse toDiplomeResponse(Diplome diplome) {
        return dtoMapper.toDiplomeResponse(diplome, annexeService.findByDiplome(diplome));
    }

    // --- CONFIGURATION ---

    @GetMapping("/get-base-config/")
    public ResponseEntity<ConfigResponse> getBaseConfig(@RequestHeader("Authorization") String authHeader) {
        Candidat candidat = getCurrentCandidat(authHeader);
        DirecteurPoleCalendrier periode = postulerService.findPeriodeCandidature().orElse(null);
        ConfigResponse config = ConfigResponse.builder()
                .maxSujetPostuler(PostulerService.MAX_SUJETS)
                .dateDebutPostulerSujetCandidat(periode != null ? periode.getDateDebut() : null)
                .dateFinPostulerSujetCandidat(periode != null ? periode.getDateFin() : null)
                .dateDebutModifierSujetProf(LocalDate.now().minusMonths(2))
                .dateFinModifierSujetProf(LocalDate.now().plusMonths(1))
                .candidatureOuverte(postulerService.isCandidatureOuverte())
                .parcoursComplet(postulerService.isParcoursComplet(candidat))
                .build();
        return ResponseEntity.ok(config);
    }

    // --- SUJETS PUBLIÉS ---

    @GetMapping("/get-published-subjects")
    public ResponseEntity<ResultDTO<SujetResponse>> getPublishedSubjects(
            @RequestParam(defaultValue = "10") Integer limit,
            @RequestParam(defaultValue = "0") Integer offset) {

        List<Sujet> sujetsList = sujetService.findByPublier(true).orElse(new ArrayList<>());
        int start = Math.min(offset, sujetsList.size());
        int end = Math.min(start + limit, sujetsList.size());

        List<SujetResponse> responses = sujetsList.subList(start, end)
                .stream().map(dtoMapper::toSujetResponse).collect(Collectors.toList());

        String next = end < sujetsList.size() ? "/api/candidat/get-published-subjects?limit=" + limit + "&offset=" + end : null;
        String previous = start > 0 ? "/api/candidat/get-published-subjects?limit=" + limit + "&offset=" + Math.max(0, start - limit) : null;

        return ResponseEntity.ok(ResultDTO.of(responses, sujetsList.size(), next, previous));
    }

    // --- POSTULATIONS ---

    @GetMapping("/postules/")
    public ResponseEntity<ResultDTO<PostulerResponse>> getCandidatPostules(@RequestHeader("Authorization") String authHeader) {
        List<Postuler> postules = candidatService.findCurrentCandidat(getToken(authHeader))
                .map(postulerService::findByCandidat)
                .orElse(Collections.emptyList());
        List<PostulerResponse> responses = postules.stream().map(this::toPostulerAvecResultat).collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    private PostulerResponse toPostulerAvecResultat(Postuler postuler) {
        PostulerResponse response = dtoMapper.toPostulerResponse(postuler);
        response.setSelected(postuler.getSelected());
        response.setResultat(postulerService.getResultat(postuler));
        return response;
    }

    @PostMapping("/postules/")
    public ResponseEntity<PostulerResponse> postuler(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody PostulerRequest request) {
        Candidat candidat = getCurrentCandidat(authHeader);
        if (request.getSujet() == null) return ResponseEntity.badRequest().build();

        Sujet sujet = sujetService.findById(request.getSujet())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sujet introuvable."));

        Postuler created = postulerService.postuler(candidat, sujet);
        return new ResponseEntity<>(dtoMapper.toPostulerResponse(created), HttpStatus.CREATED);
    }

    @PatchMapping("/postules/{id}/")
    public ResponseEntity<PostulerResponse> updatePostuler(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @RequestBody ModifierPostulationRequest request) {
        Candidat candidat = getCurrentCandidat(authHeader);
        if (request.getPathFile() == null) return ResponseEntity.badRequest().build();

        Postuler updated = postulerService.modifierFichier(candidat, id, request.getPathFile());
        return ResponseEntity.ok(dtoMapper.toPostulerResponse(updated));
    }

    @DeleteMapping("/postules/{id}")
    public ResponseEntity<Void> deletePostuler(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id) {
        postulerService.retirer(getCurrentCandidat(authHeader), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/postules/confirm")
    public ResponseEntity<ResultDTO<PostulerResponse>> confirmPostulations(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody ConfirmerPostulationsRequest request) {
        Candidat candidat = getCurrentCandidat(authHeader);
        List<Long> postulationIds = request.getPostulationIds();
        if (postulationIds == null || postulationIds.isEmpty()) return ResponseEntity.badRequest().build();

        List<PostulerResponse> responses = postulerService.confirmer(candidat, postulationIds).stream()
                .map(dtoMapper::toPostulerResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    // --- NOTIFICATIONS ---

    @GetMapping("/notifications")
    // synchronized : évite de créer deux fois la même notification si React envoie deux requêtes en même temps
    public synchronized ResponseEntity<ResultDTO<NotificationResponse>> getCandidatNotifications(
            @RequestHeader("Authorization") String authHeader) {
        List<Notification> notifications = notificationService.findOrCreateForCandidat(getCurrentCandidat(authHeader));
        List<NotificationResponse> responses = notifications.stream()
                .map(this::toNotificationResponse).collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    private NotificationResponse toNotificationResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .type(notification.getType())
                .commission(dtoMapper.toCommissionResponse(notification.getCommission(), null, null))
                .sujet(dtoMapper.toSujetResponse(notification.getSujet()))
                .build();
    }

    // POST /api/candidat/postules/final-choice
    @PostMapping("/postules/final-choice")
    public ResponseEntity<Map<String, String>> chooseFinalSujet(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody ChoixFinalRequest request) {
        Candidat candidat = getCurrentCandidat(authHeader);
        if (request.getPostulationId() == null) return ResponseEntity.badRequest().build();

        postulerService.choisirFinal(candidat, request.getPostulationId());
        return ResponseEntity.ok(Map.of("message", "Choix final enregistré avec succès !"));
    }
}
