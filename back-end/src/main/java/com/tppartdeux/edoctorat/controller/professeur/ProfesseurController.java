package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.professeur.*;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.candidat.Notification;
import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.repository.professeur.CommissionProfesseurRepository;
import com.tppartdeux.edoctorat.service.auth.UserService;
import com.tppartdeux.edoctorat.service.candidat.NotificationService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller for Professeur-specific Angular endpoints
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:3000", "http://127.0.0.1:4200"})
public class ProfesseurController {

    private final ProfesseurService professeurService;
    private final SujetService sujetService;
    private final FormationDoctoraleService formationDoctoraleService;
    private final CommissionService commissionService;
    private final ExaminerService examinerService;
    private final InscriptionService inscriptionService;
    private final PostulerService postulerService;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;
    private final DtoMapperService dtoMapper;
    private final CommissionProfesseurRepository commissionProfesseurRepository;
    private final NotificationService notificationService;

    // GET /api/get-professeurs/ - Get all professeurs
    @GetMapping("/get-professeurs/")
    public ResponseEntity<ResultDTO<ProfesseurResponse>> getProfesseurs() {
        List<Professeur> professeurs = professeurService.findAll();
        List<ProfesseurResponse> responses = professeurs.stream()
                .map(dtoMapper::toProfesseurResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    @PostMapping("/commissions/{commissionId}/sujets/{sujetId}/convocations/")
    public ResponseEntity<ResultDTO<NotificationResponse>> sendConvocations(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @RequestBody SendConvocationRequest request,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Vérifier le token
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Récupérer le professeur connecté
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            // 3. Vérifier la requête
            if (request == null
                    || request.getPostulerIds() == null
                    || request.getPostulerIds().isEmpty()) {
                return ResponseEntity.badRequest().build();
            }

            // 4. Récupérer la commission
            Commission commission = commissionService.findById(commissionId).orElse(null);

            if (commission == null) {
                return ResponseEntity.notFound().build();
            }

            // 5. Vérifier que le professeur participe à cette commission
            boolean participe = commissionProfesseurRepository
                    .findByProfesseur(professeur)
                    .stream()
                    .anyMatch(cp ->
                            cp.getCommission() != null
                                    && cp.getCommission().getId().equals(commissionId)
                    );

            if (!participe) {
                return ResponseEntity.status(403).build();
            }

            // 6. Récupérer le sujet
            Sujet sujet = sujetService.findById(sujetId).orElse(null);

            if (sujet == null) {
                return ResponseEntity.notFound().build();
            }

            // 7. Vérifier que le sujet appartient à la commission
            boolean sujetDansCommission = examinerService
                    .findByCommission(commission)
                    .stream()
                    .anyMatch(examiner ->
                            examiner.getSujet() != null
                                    && examiner.getSujet().getId().equals(sujetId)
                    );

            if (!sujetDansCommission) {
                return ResponseEntity.status(403).build();
            }

            // 8. Vérifier que le professeur est responsable du sujet
            if (sujet.getProfesseur() == null
                    || !sujet.getProfesseur().getId().equals(professeur.getId())) {
                return ResponseEntity.status(403).build();
            }

            // 9. Créer une notification pour chaque candidat sélectionné
            List<Notification> notifications = new ArrayList<>();

            for (Long postulerId : request.getPostulerIds()) {

                Postuler postuler = postulerService.findById(postulerId).orElse(null);

                if (postuler == null) {
                    return ResponseEntity.badRequest().build();
                }

                // Vérifier que le candidat a postulé à ce sujet
                if (postuler.getSujet() == null
                        || !postuler.getSujet().getId().equals(sujetId)) {
                    return ResponseEntity.status(403).build();
                }

                Notification notification = Notification.builder()
                        .type("CONVOCATION")
                        .candidat(postuler.getCandidat())
                        .commission(commission)
                        .sujet(sujet)
                        .build();

                notifications.add(notificationService.create(notification));
            }

            // 10. Transformer les notifications en réponses DTO
            List<NotificationResponse> responses = notifications.stream()
                    .map(dtoMapper::toNotificationResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }


    // GET /api/sujets/ - Get sujets for current professeur
    @GetMapping("/sujets/")
    public ResponseEntity<ResultDTO<SujetResponse>> getSujets(
            @RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);
            if (professeur == null) {
                return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));
            }

            List<Sujet> sujets = sujetService.findByProfesseur(professeur);
            List<SujetResponse> responses = sujets.stream()
                    .map(dtoMapper::toSujetResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }

    // GET /api/sujets/{id}/ - Get sujet by ID
    @GetMapping("/sujets/{id}/")
    public ResponseEntity<SujetResponse> getSujetById(@PathVariable Long id) {
        return sujetService.findById(id)
                .map(sujet -> ResponseEntity.ok(dtoMapper.toSujetResponse(sujet)))
                .orElse(ResponseEntity.notFound().build());
    }

    // POST /api/sujets/ - Create sujet
    @PostMapping("/sujets/")
    public ResponseEntity<SujetResponse> createSujet(
            @RequestHeader("Authorization") String authHeader,
            @RequestBody Map<String, Object> body) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);
            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            Sujet sujet = buildSujetFromMap(body, professeur);
            Sujet created = sujetService.create(sujet);
            return new ResponseEntity<>(dtoMapper.toSujetResponse(created), HttpStatus.CREATED);
        } catch (Exception e) {
            return ResponseEntity.status(400).build();
        }
    }

    // PUT /api/sujets/{id}/ - Update sujet
    @PutMapping("/sujets/{id}/")
    public ResponseEntity<SujetResponse> updateSujet(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            Sujet existing = sujetService.findById(id).orElse(null);
            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            updateSujetFromMap(existing, body);
            Sujet updated = sujetService.update(id, existing);
            return ResponseEntity.ok(dtoMapper.toSujetResponse(updated));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // DELETE /api/sujets/{id}/ - Delete sujet
    @DeleteMapping("/sujets/{id}/")
    public ResponseEntity<Void> deleteSujet(@PathVariable Long id) {
        try {
            sujetService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    private Sujet buildSujetFromMap(Map<String, Object> body, Professeur professeur) {
        Sujet sujet = new Sujet();
        sujet.setProfesseur(professeur);
        sujet.setTitre((String) body.get("titre"));
        sujet.setDescription((String) body.get("description"));
        sujet.setPublier(body.get("publier") != null ? (Boolean) body.get("publier") : false);

        if (body.get("formationDoctorale") != null) {
            Long fdId = Long.valueOf(body.get("formationDoctorale").toString());
            formationDoctoraleService.findById(fdId).ifPresent(sujet::setFormationDoctorale);
        }

        if (body.get("coDirecteur") != null) {
            Long coDirecteurId = Long.valueOf(body.get("coDirecteur").toString());
            professeurService.findById(coDirecteurId).ifPresent(sujet::setCoDirecteur);
        }

        return sujet;
    }

    private void updateSujetFromMap(Sujet sujet, Map<String, Object> body) {
        if (body.containsKey("titre")) sujet.setTitre((String) body.get("titre"));
        if (body.containsKey("description")) sujet.setDescription((String) body.get("description"));
        if (body.containsKey("publier")) sujet.setPublier((Boolean) body.get("publier"));

        if (body.get("formationDoctorale") != null) {
            Long fdId = Long.valueOf(body.get("formationDoctorale").toString());
            formationDoctoraleService.findById(fdId).ifPresent(sujet::setFormationDoctorale);
        }

        if (body.get("coDirecteur") != null) {
            Long coDirecteurId = Long.valueOf(body.get("coDirecteur").toString());
            professeurService.findById(coDirecteurId).ifPresent(sujet::setCoDirecteur);
        }
    }

    // GET /api/commissions/{commissionId}/sujets/{sujetId}/candidats/
    @GetMapping("/commissions/{commissionId}/sujets/{sujetId}/candidats/")
    public ResponseEntity<ResultDTO<PostulerCandidateResponse>> getCandidatsBySujetAndCommission(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Récupérer l'utilisateur connecté
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Récupérer le professeur
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            // 3. Vérifier que la commission existe
            Commission commission = commissionService.findById(commissionId)
                    .orElse(null);

            if (commission == null) {
                return ResponseEntity.notFound().build();
            }

            // 4. Vérifier que le professeur participe à cette commission
            boolean participe = commissionProfesseurRepository
                    .findByProfesseur(professeur)
                    .stream()
                    .anyMatch(cp ->
                            cp.getCommission() != null
                                    && cp.getCommission().getId().equals(commissionId)
                    );

            if (!participe) {
                return ResponseEntity.status(403).build();
            }

            // 5. Vérifier que le sujet existe
            Sujet sujet = sujetService.findById(sujetId).orElse(null);

            if (sujet == null) {
                return ResponseEntity.notFound().build();
            }

            // 6. Vérifier que le sujet appartient à cette commission
            boolean sujetDansCommission = examinerService
                    .findByCommission(commission)
                    .stream()
                    .anyMatch(examiner ->
                            examiner.getSujet() != null
                                    && examiner.getSujet().getId().equals(sujetId)
                    );

            if (!sujetDansCommission) {
                return ResponseEntity.status(403).build();
            }

            // 7. Vérifier que le professeur est responsable du sujet
            if (sujet.getProfesseur() == null
                    || !sujet.getProfesseur().getId().equals(professeur.getId())) {
                return ResponseEntity.status(403).build();
            }

            // 8. Récupérer les candidats qui ont postulé à ce sujet
            List<Postuler> postulers = postulerService.findBySujet(sujet);

            List<PostulerCandidateResponse> responses = postulers.stream()
                    .map(dtoMapper::toPostulerCandidateResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }

    // GET /api/commissions/{commissionId}/sujets/{sujetId}/examiner/
    @GetMapping("/commissions/{commissionId}/sujets/{sujetId}/examiner/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> getExaminersByCommissionAndSujet(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Récupérer l'utilisateur connecté
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Récupérer le professeur
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            // 3. Vérifier la commission
            Commission commission = commissionService.findById(commissionId)
                    .orElse(null);

            if (commission == null) {
                return ResponseEntity.notFound().build();
            }

            // 4. Vérifier que le professeur participe à la commission
            boolean participe = commissionProfesseurRepository
                    .findByProfesseur(professeur)
                    .stream()
                    .anyMatch(cp ->
                            cp.getCommission() != null
                                    && cp.getCommission().getId().equals(commissionId)
                    );

            if (!participe) {
                return ResponseEntity.status(403).build();
            }

            // 5. Vérifier le sujet
            Sujet sujet = sujetService.findById(sujetId).orElse(null);

            if (sujet == null) {
                return ResponseEntity.notFound().build();
            }

            // 6. Récupérer les évaluations de ce sujet dans cette commission
            List<Examiner> examiners =
                    examinerService.findByCommissionAndSujet(commission, sujet);

            // 7. Transformer en DTO
            List<ExaminerResponse> responses = examiners.stream()
                    .map(dtoMapper::toExaminerResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }


    @PutMapping("/commissions/{commissionId}/sujets/{sujetId}/examiner/{examinerId}/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> updateEvaluation(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @PathVariable Long examinerId,
            @RequestBody EvaluationRequest request,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Vérifier l'utilisateur connecté
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Vérifier le professeur
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            // 3. Vérifier la commission
            Commission commission = commissionService.findById(commissionId)
                    .orElse(null);

            if (commission == null) {
                return ResponseEntity.notFound().build();
            }

            // 4. Vérifier la participation du professeur
            boolean participe = commissionProfesseurRepository
                    .findByProfesseur(professeur)
                    .stream()
                    .anyMatch(cp ->
                            cp.getCommission() != null
                                    && cp.getCommission().getId().equals(commissionId)
                    );

            if (!participe) {
                return ResponseEntity.status(403).build();
            }

            // 5. Vérifier la requête
            if (request == null
                    || request.getNoteDossier() == null
                    || request.getNoteEntretien() == null
                    || request.getDecision() == null) {
                return ResponseEntity.badRequest().build();
            }

            if (!Float.isFinite(request.getNoteDossier())
                    || request.getNoteDossier() < 0
                    || request.getNoteDossier() > 20
                    || request.getNoteEntretien() < 0
                    || request.getNoteEntretien() > 20) {
                return ResponseEntity.badRequest().build();
            }

            List<String> decisions = List.of(
                    "REJECT", "NOT_ADMIS", "LP", "LA", "ABSENT"
            );

            if (!decisions.contains(request.getDecision())) {
                return ResponseEntity.badRequest().build();
            }

            // 6. Vérifier que l'examiner appartient à cette commission et ce sujet
            Examiner examiner = examinerService.findById(examinerId).orElse(null);

            if (examiner == null) {
                return ResponseEntity.notFound().build();
            }

            if (examiner.getCommission() == null
                    || examiner.getSujet() == null
                    || !examiner.getCommission().getId().equals(commissionId)
                    || !examiner.getSujet().getId().equals(sujetId)) {
                return ResponseEntity.status(403).build();
            }

            // 7. Enregistrer les notes et la décision
            Examiner updated = examinerService.updateEvaluation(
                    examinerId,
                    request.getNoteDossier(),
                    request.getNoteEntretien(),
                    request.getDecision()
            );

            ExaminerResponse response = dtoMapper.toExaminerResponse(updated);

            return ResponseEntity.ok(
                    ResultDTO.of(Collections.singletonList(response))
            );

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }


    // GET /api/participant/

    @GetMapping("/participant/")
    public ResponseEntity<ResultDTO<CommissionResponse>> getCommissions(
            @RequestHeader("Authorization") String authHeader) {

        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            List<Commission> commissions =
                    commissionService.findByProfesseur(professeur);

            List<CommissionResponse> responses = commissions.stream()
                    .map(commission -> {
                        List<Professeur> participants =
                                commissionProfesseurRepository
                                        .findByCommission(commission)
                                        .stream()
                                        .map(CommissionProfesseurs::getProfesseur)
                                        .collect(Collectors.toList());

                        List<Sujet> sujets = examinerService
                                .findByCommission(commission)
                                .stream()
                                .map(Examiner::getSujet)
                                .filter(sujet -> sujet != null)
                                .distinct()
                                .collect(Collectors.toList());

                        return dtoMapper.toCommissionResponse(
                                commission, participants, sujets
                        );
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }

    // Télécharger le PV PDF d'un sujet pour une commission
    @GetMapping(
            value = "/commissions/{commissionId}/sujets/{sujetId}/pv/",
            produces = MediaType.APPLICATION_PDF_VALUE
    )
    public ResponseEntity<byte[]> downloadSujetPV(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Vérifier l'utilisateur connecté
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Récupérer le professeur
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.status(403).build();
            }

            // 3. Vérifier la commission
            Commission commission = commissionService.findById(commissionId)
                    .orElse(null);

            if (commission == null) {
                return ResponseEntity.notFound().build();
            }

            // 4. Vérifier que le professeur participe à cette commission
            boolean participe = commissionProfesseurRepository
                    .findByProfesseur(professeur)
                    .stream()
                    .anyMatch(cp ->
                            cp.getCommission() != null
                                    && cp.getCommission().getId().equals(commissionId)
                    );

            if (!participe) {
                return ResponseEntity.status(403).build();
            }

            // 5. Vérifier le sujet
            Sujet sujet = sujetService.findById(sujetId).orElse(null);

            if (sujet == null) {
                return ResponseEntity.notFound().build();
            }

            // 6. Vérifier que le sujet appartient à ce professeur
            if (sujet.getProfesseur() == null
                    || !sujet.getProfesseur().getId().equals(professeur.getId())) {
                return ResponseEntity.status(403).build();
            }

            // 7. Récupérer TOUS les candidats de ce sujet dans cette commission
            List<Examiner> examiners =
                    examinerService.findByCommissionAndSujet(commission, sujet);

            if (examiners.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            // 8. Générer le PDF
            ByteArrayOutputStream output = new ByteArrayOutputStream();

            try (PDDocument document = new PDDocument()) {

                final int rowsPerPage = 25;

                for (int start = 0; start < examiners.size(); start += rowsPerPage) {

                    int end = Math.min(start + rowsPerPage, examiners.size());

                    PDPage page = new PDPage(PDRectangle.A4);
                    document.addPage(page);

                    try (PDPageContentStream content =
                                 new PDPageContentStream(document, page)) {

                        float y = 780;

                        y = writePVText(content,
                                "PROCES VERBAL - COMMISSION", 16, true, 50, y);

                        y -= 15;

                        y = writePVText(content,
                                "Sujet : " + safePdfText(sujet.getTitre()),
                                11, true, 50, y);

                        y = writePVText(content,
                                "Commission : " + commission.getId(),
                                10, false, 50, y);

                        y = writePVText(content,
                                "Date : " + commission.getDateCommission(),
                                10, false, 50, y);

                        y = writePVText(content,
                                "Heure : " + commission.getHeure(),
                                10, false, 50, y);

                        y = writePVText(content,
                                "Lieu : " + safePdfText(commission.getLieu()),
                                10, false, 50, y);

                        y = writePVText(content,
                                "Nombre total de candidats : " + examiners.size(),
                                10, false, 50, y);

                        y -= 15;

                        y = writePVText(content,
                                "CNE                 DOSSIER       ENTRETIEN       DECISION",
                                9, true, 50, y);

                        y = writePVText(content,
                                "---------------------------------------------------------------",
                                9, false, 50, y);

                        // Afficher tous les candidats, même ceux en attente
                        for (int i = start; i < end; i++) {

                            Examiner examiner = examiners.get(i);

                            String cne = examiner.getCandidat() != null
                                    ? examiner.getCandidat().getCne()
                                    : "-";

                            String noteDossier = examiner.getNoteDossier() != null
                                    ? examiner.getNoteDossier() + "/20"
                                    : "-";

                            String noteEntretien = examiner.getNoteEntretien() != null
                                    ? examiner.getNoteEntretien() + "/20"
                                    : "-";

                            String decision = examiner.getDecision();

                            if (decision == null || decision.trim().isEmpty()) {
                                decision = "EN ATTENTE";
                            }

                            String line = String.format(
                                    "%-20s %-14s %-16s %s",
                                    safePdfText(cne),
                                    noteDossier,
                                    noteEntretien,
                                    safePdfText(decision)
                            );

                            y = writePVText(content, line, 9, false, 50, y);
                        }

                        y -= 20;

                        writePVText(content,
                                "Page " + ((start / rowsPerPage) + 1),
                                9, false, 50, y);
                    }
                }

                document.save(output);
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);

            headers.setContentDispositionFormData(
                    "attachment",
                    "PV_Sujet_" + sujetId + "_Commission_" + commissionId + ".pdf"
            );

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(output.toByteArray());

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }


    // Helper pour écrire une ligne dans le PDF
    private float writePVText(
            PDPageContentStream content,
            String text,
            int fontSize,
            boolean bold,
            float x,
            float y
    ) throws IOException {

        content.beginText();

        content.setFont(
                bold ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA,
                fontSize
        );

        content.newLineAtOffset(x, y);
        content.showText(safePdfText(text));
        content.endText();

        return y - 18;
    }


    // Conversion des caractères non supportés par Helvetica
    private String safePdfText(String value) {

        if (value == null) {
            return "-";
        }

        return value
                .replaceAll("[^\\x20-\\x7E]", "?")
                .replace("\n", " ")
                .replace("\r", " ");
    }

    // GET /api/examiner/ - Get examiner results for current professeur
    @GetMapping("/examiner/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> getExaminerResults(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            @RequestHeader("Authorization") String authHeader) {

        try {
            // 1. Récupérer l'utilisateur connecté
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);

            User user = userService.findByUsername(username).orElse(null);

            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            // 2. Récupérer le professeur connecté
            Professeur professeur = professeurService.findByUser(user).orElse(null);

            if (professeur == null) {
                return ResponseEntity.ok(
                        ResultDTO.of(Collections.emptyList())
                );
            }

            // 3. Récupérer les sujets du professeur
            List<Sujet> sujets = sujetService.findByProfesseur(professeur);

            // 4. Récupérer uniquement les Examومنiners associés à une commission
            List<Examiner> allExaminers = sujets.stream()
                    .flatMap(s -> examinerService.findBySujet(s).stream())
                    .filter(examiner -> examiner.getCommission() != null)
                    .collect(Collectors.toList());

            // 5. Appliquer la pagination
            int start = offset != null ? Math.max(0, offset) : 0;

            if (start > allExaminers.size()) {
                start = allExaminers.size();
            }

            int end = limit != null
                    ? Math.min(start + Math.max(0, limit), allExaminers.size())
                    : allExaminers.size();

            // 6. Transformer en DTO
            List<ExaminerResponse> responses = allExaminers.subList(start, end)
                    .stream()
                    .map(dtoMapper::toExaminerResponse)
                    .collect(Collectors.toList());

            // 7. Retourner les résultats
            return ResponseEntity.ok(
                    ResultDTO.of(responses, allExaminers.size(), null, null)
            );

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).build();
        }
    }


    // GET /api/inscrits/ - Get inscriptions for current professeur's sujets
    @GetMapping("/inscrits/")
    public ResponseEntity<ResultDTO<InscriptionResponse>> getInscrits(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            @RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);
            if (professeur == null) {
                return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));
            }

            List<Sujet> sujets = sujetService.findByProfesseur(professeur);
            List<Inscription> allInscriptions = sujets.stream()
                    .flatMap(s -> inscriptionService.findBySujet(s).stream())
                    .collect(Collectors.toList());

            // Apply pagination
            int start = offset != null ? offset : 0;
            int end = limit != null ? Math.min(start + limit, allInscriptions.size()) : allInscriptions.size();

            List<InscriptionResponse> responses = allInscriptions.subList(start, end).stream()
                    .map(dtoMapper::toInscriptionResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses, allInscriptions.size(), null, null));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }

    // GET /api/get-professeur-candidats/ - Get candidats who applied to professeur's sujets
    @GetMapping("/get-professeur-candidats/")
    public ResponseEntity<ResultDTO<PostulerResponse>> getProfesseurCandidats(
            @RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).build();
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);
            if (professeur == null) {
                return ResponseEntity.ok(ResultDTO.of(Collections.emptyList()));
            }

            List<Sujet> sujets = sujetService.findByProfesseur(professeur);
            List<Postuler> allPostulers = sujets.stream()
                    .flatMap(s -> postulerService.findBySujet(s).stream())
                    .collect(Collectors.toList());

            List<PostulerResponse> responses = allPostulers.stream()
                    .map(dtoMapper::toPostulerResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }
}
