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
import com.tppartdeux.edoctorat.service.professeur.ProcesVerbal;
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
@org.springframework.security.access.prepost.PreAuthorize("hasRole('PROFESSEUR')")
public class ProfesseurController {
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission fenetres;


    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager persistence;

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
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('PROFESSEUR', 'DIRECTEUR_LABO')")
    @GetMapping("/get-professeurs/")
    public ResponseEntity<ResultDTO<ProfesseurResponse>> getProfesseurs() {
        List<Professeur> professeurs = professeurService.findAll();
        List<ProfesseurResponse> responses = professeurs.stream()
                .map(dtoMapper::toProfesseurResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    @org.springframework.transaction.annotation.Transactional(
            isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    @PostMapping("/commissions/{commissionId}/sujets/{sujetId}/convocations/")
    public ResponseEntity<ResultDTO<NotificationResponse>> sendConvocations(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @RequestBody SendConvocationRequest request,
            @RequestHeader("Authorization") String authHeader) {
        fenetres.exiger("CONVOCATIONS");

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
            Commission commission = commissionService.verrouiller(commissionId).orElse(null);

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
            boolean sujetDansCommission = commissionService.sujets(commission, examinerService.findByCommission(commission))
                    .stream().anyMatch(s -> sujetId.equals(s.getId()));

            if (!sujetDansCommission) {
                return ResponseEntity.status(403).build();
            }

            // 8. Vérifier que le professeur est responsable du sujet
            if (sujet.getProfesseur() == null
                    || !sujet.getProfesseur().getId().equals(professeur.getId())) {
                return ResponseEntity.status(403).build();
            }

            // 9. Créer une notification pour chaque candidat sélectionné

            persistence.refresh(commission);
            if (commission.getStatut() != StatutCommission.VALIDEE
                    || !fenetres.contient("ENTRETIENS", commission.getDateCommission(), commission.getHeure())
                    || java.time.LocalDateTime.of(commission.getDateCommission(), commission.getHeure()).isBefore(java.time.LocalDateTime.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE))) {
                return ResponseEntity.status(409).build();
            }
            List<Notification> notifications = new ArrayList<>();
            var candidats = new java.util.HashSet<>(notificationService.candidatsConvoques(commissionId, sujetId));
            List<Examiner> examens = examinerService.findByCommissionAndSujet(commission, sujet);
            if (examens.stream().anyMatch(e -> e.getTransmisProf()!=null || Boolean.TRUE.equals(e.getValider())
                    || Boolean.TRUE.equals(e.getPublier()))) return ResponseEntity.status(409).build();
            for (Long id : request.getPostulerIds()) {
                if (id == null) return ResponseEntity.badRequest().build();
                Postuler postuler = postulerService.findById(id).orElse(null);
                if (postuler == null || postuler.getSujet() == null || !sujetId.equals(postuler.getSujet().getId())
                        || !Boolean.TRUE.equals(postuler.getConfirmed()) || postuler.getCandidat() == null) return ResponseEntity.status(403).build();
                var candidat = postuler.getCandidat();
                if (!candidats.add(candidat.getId())) continue;
                notifications.add(Notification.builder().type("CONVOCATION")
                        .candidat(candidat).commission(commission).sujet(sujet).build());
            }
            for (Notification notification : notifications) {
                if (examens.stream().noneMatch(e -> e.getCandidat().getId().equals(notification.getCandidat().getId()))) {
                    examinerService.create(Examiner.builder().commission(commission).sujet(sujet)
                            .candidat(notification.getCandidat()).noteDossier(0f).noteEntretien(0)
                            .notesEnAttente(true).valider(false).publier(false).build());
                }
                notificationService.create(notification);
            }

            List<NotificationResponse> responses = notifications.stream()
                    .map(dtoMapper::toNotificationResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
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
        fenetres.exiger("PROPOSITION");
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
        fenetres.exiger("PROPOSITION");
        try {
            Sujet existing = sujetService.findById(id).orElse(null);
            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
            if (Boolean.TRUE.equals(existing.getPublier()) || !postulerService.findBySujet(existing).isEmpty()) {
                return ResponseEntity.status(409).build();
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
        fenetres.exiger("PROPOSITION");
        if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
        try {
            return sujetService.supprimerBrouillon(id)
                    ? ResponseEntity.noContent().build() : ResponseEntity.status(409).build();
        } catch (org.springframework.dao.DataIntegrityViolationException linked) {
            return ResponseEntity.status(409).build();
        } catch (java.util.NoSuchElementException missing) {
            return ResponseEntity.notFound().build();
        }
    }

    private Sujet buildSujetFromMap(Map<String, Object> body, Professeur professeur) {
        Sujet sujet = new Sujet();
        sujet.setProfesseur(professeur);
        sujet.setTitre((String) body.get("titre"));
        sujet.setDescription((String) body.get("description"));
        sujet.setPublier(false);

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
        sujet.setPublier(false);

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
            boolean sujetDansCommission = commissionService.sujets(commission, examinerService.findByCommission(commission))
                    .stream().anyMatch(s -> sujetId.equals(s.getId()));

            if (!sujetDansCommission) {
                return ResponseEntity.status(403).build();
            }

            // 7. Vérifier que le professeur est responsable du sujet
            if (sujet.getProfesseur() == null
                    || !sujet.getProfesseur().getId().equals(professeur.getId())) {
                return ResponseEntity.status(403).build();
            }

            // 8. Récupérer les candidats qui ont postulé à ce sujet
            List<Postuler> postulers = postulerService.findBySujet(sujet).stream()
                    .filter(p -> Boolean.TRUE.equals(p.getConfirmed())).toList();

            var convoques = notificationService.candidatsConvoques(commissionId, sujetId);
            List<PostulerCandidateResponse> responses = postulers.stream()
                    .map(p -> {
                        var dto = dtoMapper.toPostulerCandidateResponse(p);
                        dto.setConvoque(convoques.contains(p.getCandidat().getId()));
                        return dto;
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {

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
            if (sujet.getProfesseur() == null || !professeur.getId().equals(sujet.getProfesseur().getId())
                    || commissionService.sujets(commission, examinerService.findByCommission(commission)).stream()
                        .noneMatch(s -> sujetId.equals(s.getId()))) return ResponseEntity.status(403).build();
            List<Examiner> examiners =
                    examinerService.findByCommissionAndSujet(commission, sujet);

            // 7. Transformer en DTO
            List<ExaminerResponse> responses = examiners.stream()
                    .map(dtoMapper::toExaminerResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {

            return ResponseEntity.status(500).build();
        }
    }


    @org.springframework.transaction.annotation.Transactional
    @PutMapping("/commissions/{commissionId}/sujets/{sujetId}/examiner/{examinerId}/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> updateEvaluation(
            @PathVariable Long commissionId,
            @PathVariable Long sujetId,
            @PathVariable Long examinerId,
            @RequestBody EvaluationRequest request,
            @RequestHeader("Authorization") String authHeader) {
        fenetres.exiger("NOTES");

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
            if (request == null) return ResponseEntity.badRequest().build();
            String decision = request.getDecision();
            if (decision != null && !List.of("REJECT", "NOT_ADMIS", "LP", "LA", "ABSENT").contains(decision)) {
                return ResponseEntity.badRequest().build();
            }
            Float dossier = request.getNoteDossier();
            Integer entretien = request.getNoteEntretien();
            boolean sansNotes = dossier == null && entretien == null;
            if ((sansNotes && !"ABSENT".equals(decision)) || (!sansNotes &&
                    (dossier == null || entretien == null || !Float.isFinite(dossier)
                    || dossier < 0 || dossier > 20 || entretien < 0 || entretien > 20))) {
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
            if (examiner.getSujet().getProfesseur() == null
                    || !professeur.getId().equals(examiner.getSujet().getProfesseur().getId())) {
                return ResponseEntity.status(403).build();
            }
            if (!fenetres.contient("ENTRETIENS", commission.getDateCommission(), commission.getHeure())
                    || java.time.LocalDateTime.of(commission.getDateCommission(),commission.getHeure()).isAfter(
                    java.time.LocalDateTime.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE)))
                return ResponseEntity.status(409).build();
            persistence.refresh(examiner, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
            if (examiner.getTransmisProf() != null) return ResponseEntity.status(409).build();
            if (examiner.getCommission().getStatut() != StatutCommission.VALIDEE
                    || Boolean.TRUE.equals(examiner.getPublier()) || Boolean.TRUE.equals(examiner.getValider())) {
                return ResponseEntity.status(409).build();
            }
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

                        var examens = examinerService.findByCommission(commission);
                        List<Sujet> sujets = commissionService.sujets(commission, examens);

                        CommissionResponse response = dtoMapper.toCommissionResponse(commission, participants, sujets);
                        response.setSujetsResponsable(sujets.stream()
                                .filter(s -> s.getProfesseur() != null && s.getProfesseur().getId().equals(professeur.getId()))
                                .map(Sujet::getId).toList());
                        response.setCandidatsResponsable((int) examens.stream()
                                .filter(e -> response.getSujetsResponsable().contains(e.getSujet().getId()))
                                .map(e -> e.getCandidat().getId()).distinct().count());
                        if (commission.getDateCommission() != null && commission.getHeure() != null) {
                            boolean future = java.time.LocalDateTime.of(commission.getDateCommission(), commission.getHeure())
                                    .isAfter(java.time.LocalDateTime.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE));
                            response.setConvocationOuverte(future && fenetres.active("CONVOCATIONS")
                                    && fenetres.contient("ENTRETIENS", commission.getDateCommission(), commission.getHeure()));
                            response.setNotationOuverte(!future && fenetres.active("NOTES")
                                    && fenetres.contient("ENTRETIENS", commission.getDateCommission(), commission.getHeure()));
                        }
                        return response;
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));

        } catch (Exception e) {

            return ResponseEntity.status(500).build();
        }
    }

    // Télécharger le PV PDF d'un sujet pour une commission
    @GetMapping(
            value = "/commissions/{commissionId}/sujets/{sujetId}/pv/",
            produces = MediaType.APPLICATION_PDF_VALUE
    )
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadSujetPV(@PathVariable Long commissionId,
            @PathVariable Long sujetId, java.security.Principal principal) throws java.io.IOException {
        if (principal == null) return ResponseEntity.status(401).build();
        Professeur professeur = userService.findByUsername(principal.getName())
                .flatMap(professeurService::findByUser).orElse(null);
        if (professeur == null) return ResponseEntity.status(403).build();
        Commission commission = commissionService.findById(commissionId).orElse(null);
        if (commission == null) return ResponseEntity.notFound().build();
        List<Professeur> membres = commissionProfesseurRepository.findByCommission(commission).stream()
                .map(CommissionProfesseurs::getProfesseur).toList();
        if (membres.stream().noneMatch(p -> professeur.getId().equals(p.getId()))) {
            return ResponseEntity.status(403).build();
        }
        Sujet sujet = commissionService.sujets(commission, examinerService.findByCommission(commission)).stream()
                .filter(s -> sujetId.equals(s.getId())).findFirst().orElse(null);
        if (sujet == null || sujet.getProfesseur() == null || !professeur.getId().equals(sujet.getProfesseur().getId())) {
            return ResponseEntity.status(403).build();
        }
        List<Examiner> examens = examinerService.findByCommissionAndSujet(commission, sujet);
        var section = new ProcesVerbal.Section(commission, sujet, membres, examens);
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore()).header("Content-Disposition", "attachment; filename=PV-" + commissionId + "-" + sujetId + ".pdf")
                .body(com.tppartdeux.edoctorat.service.professeur.PvIndividuel.generer(section));
    }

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
                    .filter(i -> Boolean.TRUE.equals(i.getValider()))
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
            List<Sujet> consultables = new ArrayList<>(sujets);
            for (Commission commission : commissionService.findByProfesseur(professeur)) {
                consultables.addAll(commissionService.sujets(commission, examinerService.findByCommission(commission)));
            }
            List<Postuler> allPostulers = consultables.stream()
                    .flatMap(s -> postulerService.findBySujet(s).stream())
                    .collect(Collectors.toMap(Postuler::getId, p -> p, (a, autre) -> a, java.util.LinkedHashMap::new))
                    .values().stream().toList();

            List<PostulerResponse> responses = allPostulers.stream()
                    .map(dtoMapper::toPostulerResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }
}
