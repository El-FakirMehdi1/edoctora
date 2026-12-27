package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.professeur.ConfigResponse;
import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatResponse;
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
import com.tppartdeux.edoctorat.model.candidat.Pays;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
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
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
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
    private final SujetService sujetService;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;
    private final DtoMapperService dtoMapper;
    private final PaysRepository paysRepository;
    private final NotificationService notificationService;

    // Renvoie à React le message des règles vérifiées dans le service
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleRegle(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", String.valueOf(e.getReason())));
    }

    private Candidat getCurrentCandidat(String authHeader) {
        String username = jwtTokenService.getUsernameFromToken(authHeader.replace("Bearer ", ""));
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        return candidatService.findByUser(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil candidat introuvable."));
    }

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
            e.printStackTrace();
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
            candidatService.updateNom(updated.getUser(), (String) candidatData.get("nom"), (String) candidatData.get("prenom"));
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
        if (data.containsKey("nomCandidatAr")) candidat.setNomCandidatAr((String) data.get("nomCandidatAr"));
        if (data.containsKey("prenomCandidatAr")) candidat.setPrenomCandidatAr((String) data.get("prenomCandidatAr"));
        if (data.containsKey("villeDeNaissance")) candidat.setVilleDeNaissance((String) data.get("villeDeNaissance"));
        if (data.containsKey("villeDeNaissanceAr")) candidat.setVilleDeNaissanceAr((String) data.get("villeDeNaissanceAr"));
        if (data.containsKey("dateDeNaissance")) candidat.setDateDeNaissance(LocalDate.parse((String) data.get("dateDeNaissance")));
        if (data.containsKey("fonctionnaire")) candidat.setFonctionaire("oui".equals(data.get("fonctionnaire")));
        if (data.containsKey("pays")) candidat.setPays(findOrCreatePays((String) data.get("pays")));
        // pathPhoto et pathCv ne se changent que par l'envoi d'un fichier (POST /info/{type})
    }

    private Pays findOrCreatePays(String nom) {
        return paysRepository.findByNom(nom)
                .orElseGet(() -> paysRepository.save(Pays.builder().nom(nom).build()));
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
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) return ResponseEntity.status(401).build();

            Candidat candidat = candidatService.findByUser(user).orElse(null);
            if (candidat == null) return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));

            List<Postuler> postules = postulerService.findByCandidat(candidat);
            List<PostulerResponse> responses = postules.stream().map(this::toPostulerAvecResultat).collect(Collectors.toList());
            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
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
            @RequestBody Map<String, Object> body) {
        Candidat candidat = getCurrentCandidat(authHeader);
        if (body.get("sujet") == null) return ResponseEntity.badRequest().build();

        Sujet sujet = sujetService.findById(Long.valueOf(body.get("sujet").toString()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sujet introuvable."));

        Postuler created = postulerService.postuler(candidat, sujet);
        return new ResponseEntity<>(dtoMapper.toPostulerResponse(created), HttpStatus.CREATED);
    }

    @PatchMapping("/postules/{id}/")
    public ResponseEntity<PostulerResponse> updatePostuler(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        Candidat candidat = getCurrentCandidat(authHeader);
        if (!body.containsKey("pathFile")) return ResponseEntity.badRequest().build();

        Postuler updated = postulerService.modifierFichier(candidat, id, (String) body.get("pathFile"));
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
            @RequestBody Map<String, List<Long>> body) {
        Candidat candidat = getCurrentCandidat(authHeader);
        List<Long> postulationIds = body.get("postulationIds");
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

            Long postulationId = Long.valueOf(body.get("postulationId").toString());
            Postuler chosen = postulerService.findById(postulationId).orElse(null);
            if (chosen == null || !chosen.getCandidat().getId().equals(candidat.getId())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Postulation invalide"));
            }

            if (!"ACCEPTE".equals(postulerService.getResultat(chosen))) {
                return ResponseEntity.badRequest().body(Map.of("message", "Vous n'êtes pas accepté pour ce sujet."));
            }

            // 1. Marquer ce sujet comme sélectionné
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
            e.printStackTrace();
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }
}