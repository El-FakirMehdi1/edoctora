package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.auth.UserInfoResponse;
import com.tppartdeux.edoctorat.dto.professeur.*;

import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.professeur.CommissionProfesseurRepository;
import com.tppartdeux.edoctorat.repository.professeur.ProfesseurRepository;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.auth.UserService;
import com.tppartdeux.edoctorat.service.candidat.PostulerService;
import com.tppartdeux.edoctorat.service.professeur.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller for Directeur Labo specific Angular endpoints
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = { "http://localhost:8081", "http://localhost:3000" })
@org.springframework.security.access.prepost.PreAuthorize("hasRole('DIRECTEUR_LABO')")
public class DirecteurLaboController {
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission fenetres;


    private final SujetService sujetService;
    private final com.tppartdeux.edoctorat.service.professeur.ImportSujets importSujets;
    private final com.tppartdeux.edoctorat.service.professeur.InscriptionService inscriptionService;

    @PostMapping(value = "/directeur-labo/sujets/import/", consumes = "multipart/form-data")
    public ResponseEntity<?> importerSujets(java.security.Principal principal,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(defaultValue = "false") boolean confirmer) throws java.io.IOException {
        fenetres.exiger("PROPOSITION");
        Professeur directeur = currentProfessor(principal);
        if (directeur == null || laboratoireService.findByDirecteur(directeur).isEmpty()) {
            return ResponseEntity.status(403).build();
        }
        if (file.getSize() > 1048576) return ResponseEntity.status(413).build();
        try {
            return ResponseEntity.ok(importSujets.importer(directeur, file.getBytes(), confirmer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/directeur-labo/inscrits/")
    public ResponseEntity<?> inscritsLabo(java.security.Principal principal) {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null || laboratoireService.findByDirecteur(directeur).isEmpty()) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(inscriptionService.findAll().stream()
                .filter(i -> i.getSujet() != null && dirige(directeur, i.getSujet().getProfesseur().getLabo()))
                .map(dtoMapper::toInscriptionResponse).toList());
    }
    private final CommissionService commissionService;
    private final ProfesseurService professeurService;
    private final LaboratoireService laboratoireService;
    private final ExaminerService examinerService;
    private final DtoMapperService dtoMapper;
    private final PostulerService postulerService;
    private final FormationDoctoraleService formationDoctoraleService;
    private final CommissionProfesseurRepository commissionProfesseurRepository;
    private final JwtTokenService jwtTokenService;
    private final UserService userService;

    // GET /api/directeur-labo-info/ - Get current directeur labo information including laboratory
    @GetMapping("/directeur-labo-info/")
    public ResponseEntity<?> getDirecteurLaboInfo(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            String username = jwtTokenService.getUsernameFromToken(token);
            User user = userService.findByUsername(username).orElse(null);
            if (user == null) {
                return ResponseEntity.status(401).body(Map.of(
                    "error", "Unauthorized",
                    "message", "Invalid authentication token"
                ));
            }

            Professeur professeur = professeurService.findByUser(user).orElse(null);
            if (professeur == null) {
                return ResponseEntity.status(404).body(Map.of(
                    "error", "Not Found",
                    "message", "Professeur profile not found for this user"
                ));
            }

            if (laboratoireService.findByDirecteur(professeur).isEmpty()) return ResponseEntity.status(403).build();
            DirecteurLaboResponse response = dtoMapper.toDirecteurLaboResponse(professeur);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "error", "Internal Server Error",
                "message", "Error retrieving directeur labo information: "
            ));
        }
    }

    @GetMapping("/labo-candidats-joined/")
    public ResponseEntity<List<PostulerJoinedResponse>> getCandidatsJoined(java.security.Principal principal,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        try {
            Professeur directeur = currentProfessor(principal);
            if (directeur == null) return ResponseEntity.status(403).build();
            List<PostulerJoinedResponse> candidatsJoined = postulerService.getCandidatsJoinedData(
                    sujet -> dirige(directeur, sujet.getProfesseur().getLabo()));

            int start = offset != null ? offset : 0;
            int end = limit != null ? Math.min(start + limit, candidatsJoined.size()) : candidatsJoined.size();

            List<PostulerJoinedResponse> responses = candidatsJoined.subList(start, end);

            return ResponseEntity.ok(responses); // <-- tableau direct
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }
    // GET /api/sujetslabo/ - Get sujets for labo
    @GetMapping("/sujetslabo/")
    public ResponseEntity<ResultDTO<SujetResponse>> getSujetsLabo(java.security.Principal principal,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        try {
            Professeur directeur = currentProfessor(principal);
            if (directeur == null) return ResponseEntity.status(403).build();
            List<Sujet> sujets = sujetService.findAll().stream()
                    .filter(sujet -> dirige(directeur, sujet.getProfesseur().getLabo())).toList();

            int start = offset != null ? offset : 0;
            int end = limit != null ? Math.min(start + limit, sujets.size()) : sujets.size();

            List<SujetResponse> responses = sujets.subList(start, end).stream()
                    .map(dtoMapper::toSujetResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses, sujets.size(), null, null));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }

    // POST /api/sujetslabo/ - Create sujet for labo
    @PostMapping("/sujetslabo/")
    public ResponseEntity<SujetResponse> createSujetLabo(java.security.Principal principal,
            @RequestBody Sujet sujet) {
        fenetres.exiger("PROPOSITION");
        try {
            if (!autoriserSujet(currentProfessor(principal), sujet)) return ResponseEntity.status(403).build();
            sujet.setId(null);
            sujet.setPublier(false);
            Sujet created = sujetService.create(sujet);
            return new ResponseEntity<>(dtoMapper.toSujetResponse(created), HttpStatus.CREATED);
        } catch (Exception e) {
            return ResponseEntity.status(400).build();
        }
    }

    private boolean autoriserSujet(Professeur directeur, Sujet sujet) {
        if (sujet.getProfesseur() == null || sujet.getFormationDoctorale() == null
                || sujet.getTitre() == null || sujet.getTitre().isBlank() || sujet.getTitre().length() > 255) return false;
        Professeur prof = professeurService.findById(sujet.getProfesseur().getId()).orElseThrow();
        if (!dirige(directeur, prof.getLabo())) return false;
        sujet.setProfesseur(prof);
        sujet.setFormationDoctorale(formationDoctoraleService.findById(sujet.getFormationDoctorale().getId()).orElseThrow());
        if (sujet.getFormationDoctorale().getCed() == null || prof.getLabo().getCed() == null
                || !sujet.getFormationDoctorale().getCed().getId().equals(prof.getLabo().getCed().getId())) return false;
        if (sujet.getCoDirecteur() != null) {
            Professeur co = professeurService.findById(sujet.getCoDirecteur().getId()).orElseThrow();
            if (co.getId().equals(prof.getId()) || co.getLabo() == null || !prof.getLabo().getId().equals(co.getLabo().getId())) return false;
            sujet.setCoDirecteur(co);
        }
        return true;
    }

    // GET /api/sujetslabo/{id}/ - Get sujet for labo
    @GetMapping("/sujetslabo/{id}/")
    public ResponseEntity<SujetResponse> getSujetLabo(@PathVariable Long id, java.security.Principal principal) {
        try {
            Sujet sujet = sujetService.findById(id).orElse(null);
            if (sujet == null) {
                return ResponseEntity.notFound().build();
            }
            if (!dirige(currentProfessor(principal), sujet.getProfesseur().getLabo())) return ResponseEntity.status(403).build();
            return ResponseEntity.ok(dtoMapper.toSujetResponse(sujet));
        } catch (Exception e) {
            return ResponseEntity.status(401).build();
        }
    }
    // PUT /api/sujetslabo/{id}/ - Update sujet for labo
    @PutMapping("/sujetslabo/{id}/")
    public ResponseEntity<SujetResponse> updateSujetLabo(java.security.Principal principal,
            @PathVariable Long id,
            @RequestBody Sujet sujetData) {
        fenetres.exiger("PROPOSITION");
        try {
            Professeur directeur = currentProfessor(principal);
            Sujet avant = sujetService.findById(id).orElseThrow();
            if (!dirige(directeur, avant.getProfesseur().getLabo()) || !autoriserSujet(directeur, sujetData)) {
                return ResponseEntity.status(403).build();
            }
            if (Boolean.TRUE.equals(avant.getPublier()) || !postulerService.findBySujet(avant).isEmpty()) {
                return ResponseEntity.status(409).build();
            }
            sujetData.setPublier(false);
            Sujet updated = sujetService.update(id, sujetData);
            return ResponseEntity.ok(dtoMapper.toSujetResponse(updated));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // DELETE /api/sujetslabo/{id}/ - Delete sujet for labo
    @DeleteMapping("/sujetslabo/{id}/")
    public ResponseEntity<Void> deleteSujetLabo(@PathVariable Long id, java.security.Principal principal) {
        fenetres.exiger("PROPOSITION");
        try {
            Sujet avant = sujetService.findById(id).orElseThrow();
            if (!dirige(currentProfessor(principal), avant.getProfesseur().getLabo())) return ResponseEntity.status(403).build();
            if (Boolean.TRUE.equals(avant.getPublier()) || !postulerService.findBySujet(avant).isEmpty()) {
                return ResponseEntity.status(409).build();
            }
            sujetService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // GET /api/commission/ - Get commissions for labo
    @GetMapping("/commission/")
    public ResponseEntity<ResultDTO<CommissionResponse>> getCommissions(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset, java.security.Principal principal) {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null) return ResponseEntity.status(403).build();
        List<Commission> commissions = laboratoireService.findByDirecteur(directeur).stream()
                .flatMap(labo -> commissionService.findByLabo(labo).stream()).toList();

        int start = offset == null ? 0 : Math.min(Math.max(0, offset), commissions.size());
        int end = limit == null ? commissions.size() : start + Math.min(Math.max(0, limit), commissions.size() - start);

        List<CommissionResponse> responses = commissions.subList(start, end).stream()
                .map(this::commissionResponse)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ResultDTO.of(responses, commissions.size(), null, null));
    }


    @GetMapping("/commission/{id}/")
    public ResponseEntity<?> getCommissionById(@PathVariable Long id, java.security.Principal principal) {

        Commission commission = commissionService.findById(id).orElse(null);
        if (commission == null) {
            return ResponseEntity.notFound().build();
        }
        Professeur directeur = currentProfessor(principal);
        if (directeur == null || commission.getLabo() == null || commission.getLabo().getDirecteur() == null
                || !directeur.getId().equals(commission.getLabo().getDirecteur().getId())) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(commissionResponse(commission));
    }

    private Professeur currentProfessor(java.security.Principal principal) {
        if (principal == null) return null;
        return userService.findByUsername(principal.getName())
                .flatMap(professeurService::findByUser).orElse(null);
    }

    private CommissionResponse commissionResponse(Commission commission) {

        List<Professeur> participants =
                commissionProfesseurRepository.findByCommission(commission)
                        .stream()
                        .map(CommissionProfesseurs::getProfesseur)
                        .collect(Collectors.toList());

        List<Sujet> sujets = commissionService.sujets(commission, examinerService.findByCommission(commission));

        return dtoMapper.toCommissionResponse(commission, participants, sujets);
    }



    @PutMapping("/commission/{id}/valider/")
    public ResponseEntity<?> validerCommission(@PathVariable Long id, java.security.Principal principal) {

        try {
            if (principal == null) return ResponseEntity.status(401).build();
            Professeur directeur = currentProfessor(principal);
            if (directeur == null) return ResponseEntity.status(403).build();
            Commission commission = commissionService.valider(id, directeur.getId());

            return ResponseEntity.ok(commissionResponse(commission));

        } catch (RuntimeException e) {
            if (e instanceof SecurityException) return ResponseEntity.status(403).build();

            return ResponseEntity.badRequest().body(
                    Map.of("error", e.getMessage())
            );
        }
    }


    private List<Long> ids(Map<String, Object> body, String key) {
        if (!(body.getOrDefault(key, List.of()) instanceof List<?> values)) {
            throw new IllegalArgumentException("Liste invalide");
        }
        return values.stream().map(value -> Long.valueOf(value.toString())).distinct().toList();
    }

    private boolean dirige(Professeur directeur, Laboratoire labo) {
        return directeur != null && labo != null && labo.getDirecteur() != null
                && directeur.getId().equals(labo.getDirecteur().getId());
    }

    private record Composition(List<Professeur> participants, List<Sujet> sujets) {}

    private Composition composition(Map<String, Object> body, Laboratoire labo) {
        List<Sujet> sujets = new java.util.ArrayList<>();
        List<Long> membres = new java.util.ArrayList<>(ids(body, "participantIds"));
        for (Long id : ids(body, "sujetIds")) {
            Sujet sujet = sujetService.findById(id).orElseThrow();
            Professeur responsable = sujet.getProfesseur();
            if (responsable.getLabo() == null || !labo.getId().equals(responsable.getLabo().getId())) {
                throw new SecurityException();
            }
            sujets.add(sujet);
            if (!membres.contains(responsable.getId())) membres.add(responsable.getId());
        }
        List<Professeur> participants = new java.util.ArrayList<>();
        for (Long id : membres) {
            Professeur membre = professeurService.findById(id).orElseThrow();
            if (membre.getLabo() == null || !labo.getId().equals(membre.getLabo().getId())) {
                throw new SecurityException();
            }
            participants.add(membre);
        }
        if (sujets.isEmpty() || participants.isEmpty()) throw new IllegalArgumentException("Composition vide");
        return new Composition(participants, sujets);
    }

    @PostMapping({"/commission/", "/commission-with-details/"})
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> createCommission(@RequestBody Map<String, Object> body,
                                               java.security.Principal principal) {
        try {
            Laboratoire labo = laboratoireService.findById(Long.valueOf(body.get("labo").toString())).orElse(null);
            if (!dirige(currentProfessor(principal), labo)) return ResponseEntity.status(403).build();
            Commission commission = new Commission();
            commission.setLabo(labo);
            commission.setDateCommission(LocalDate.parse(body.get("dateCommission").toString()));
            commission.setHeure(LocalTime.parse(body.get("heure").toString()));
            commission.setLieu(body.get("lieu").toString().trim());
            if (commission.getLieu().isBlank()) return ResponseEntity.badRequest().build();

            Composition selection = composition(body, labo);
            commission.getSujets().addAll(selection.sujets());
            List<Professeur> participants = selection.participants();
            Commission created = commissionService.create(commission);
            for (Professeur membre : participants) {
                commissionProfesseurRepository.save(CommissionProfesseurs.builder()
                        .commission(created).professeur(membre).build());
            }
            return ResponseEntity.status(201).body(dtoMapper.toCommissionResponse(
                    created, participants, created.getSujets()));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).build();
        } catch (java.time.DateTimeException | IllegalArgumentException | java.util.NoSuchElementException | NullPointerException e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().body(Map.of("message", "Données de commission invalides"));
        }
    }

    // PUT /api/commission/{id}/ - Update commission
    @org.springframework.transaction.annotation.Transactional
    @PutMapping("/commission/{id}/")
    public ResponseEntity<CommissionResponse> updateCommission(java.security.Principal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            Commission existing = commissionService.verrouiller(id).orElse(null);
            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            if (!dirige(currentProfessor(principal), existing.getLabo())) return ResponseEntity.status(403).build();
            if (existing.getStatut() != StatutCommission.EN_ATTENTE) return ResponseEntity.status(409).build();
            if (body.containsKey("dateCommission")) {
                existing.setDateCommission(LocalDate.parse(body.get("dateCommission").toString()));
            }
            if (body.containsKey("heure")) {
                existing.setHeure(LocalTime.parse(body.get("heure").toString()));
            }
            if (body.containsKey("lieu")) {
                existing.setLieu((String) body.get("lieu"));
            }

            if (existing.getLieu() == null || existing.getLieu().isBlank()) throw new IllegalArgumentException();
            if (body.containsKey("participantIds") || body.containsKey("sujetIds")) {
                if (!body.containsKey("participantIds") || !body.containsKey("sujetIds")) throw new IllegalArgumentException();
                if (!examinerService.findByCommission(existing).isEmpty()) {
                    org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
                    return ResponseEntity.status(409).build();
                }
                Composition selection = composition(body, existing.getLabo());
                existing.getSujets().clear();
                existing.getSujets().addAll(selection.sujets());
                var anciens = commissionProfesseurRepository.findByCommission(existing);
                commissionProfesseurRepository.deleteAll(anciens);
                commissionProfesseurRepository.flush();
                for (Professeur p : selection.participants()) {
                    commissionProfesseurRepository.save(CommissionProfesseurs.builder()
                            .commission(existing).professeur(p).build());
                }
            }
            Commission updated = commissionService.update(id, existing);
            return ResponseEntity
                    .ok(commissionResponse(updated));
        } catch (RuntimeException e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            if (e instanceof SecurityException) return ResponseEntity.status(403).build();
            if (e instanceof java.util.NoSuchElementException) return ResponseEntity.notFound().build();
            if (e instanceof java.time.DateTimeException || e instanceof IllegalArgumentException) return ResponseEntity.badRequest().build();
            throw e;
        }
    }

    // DELETE /api/commission/{id}/ - Delete commission
    @org.springframework.transaction.annotation.Transactional
    @DeleteMapping("/commission/{id}/")
    public ResponseEntity<Void> deleteCommission(@PathVariable Long id, java.security.Principal principal) {
        try {
            Commission target = commissionService.verrouiller(id).orElseThrow();
            if (!dirige(currentProfessor(principal), target.getLabo())) return ResponseEntity.status(403).build();
            if (target.getStatut() != StatutCommission.EN_ATTENTE || !examinerService.findByCommission(target).isEmpty()) {
                return ResponseEntity.status(409).build();
            }
            commissionService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            if (e instanceof SecurityException) return ResponseEntity.status(403).build();
            if (e instanceof java.util.NoSuchElementException) return ResponseEntity.notFound().build();
            if (e instanceof java.time.DateTimeException || e instanceof IllegalArgumentException) return ResponseEntity.badRequest().build();
            throw e;
        }
    }

    // GET /api/labo_professeur/ - Get professeurs in labo
    @GetMapping("/labo_professeur/")
    public ResponseEntity<ResultDTO<ProfesseurResponse>> getLaboProfesseurs(
            java.security.Principal principal,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null) return ResponseEntity.status(403).build();
        List<Professeur> professeurs = professeurService.findAll().stream()
                .filter(p -> dirige(directeur, p.getLabo())).toList();

        int start = offset != null ? offset : 0;
        int end = limit != null ? Math.min(start + limit, professeurs.size()) : professeurs.size();

        List<ProfesseurResponse> responses = professeurs.subList(start, end).stream()
                .map(dtoMapper::toProfesseurResponse)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ResultDTO.of(responses, professeurs.size(), null, null));
    }

    @GetMapping("/labo/pv/laboratoires/")
    public ResponseEntity<?> laboratoiresPv(java.security.Principal principal) {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null) return ResponseEntity.status(403).build();
        var labos = laboratoireService.findByDirecteur(directeur);
        if (labos.isEmpty()) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(labos.stream().map(l -> java.util.Map.of(
                "id", l.getId(), "nom", l.getNomLaboratoire())).toList());
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping(value = {"/labo/pv/", "/directeur-labo/pv-global/"}, produces = "application/pdf")
    public ResponseEntity<byte[]> pvGlobal(java.security.Principal principal, @RequestParam(required = false) Long laboId) throws java.io.IOException {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null) return ResponseEntity.status(403).build();
        List<com.tppartdeux.edoctorat.service.professeur.ProcesVerbal.Section> sections = new java.util.ArrayList<>();
        var labos = laboratoireService.findByDirecteur(directeur);
        if (laboId != null) labos = labos.stream().filter(l -> laboId.equals(l.getId())).toList();
        if (labos.isEmpty()) return ResponseEntity.status(403).build();
        if (labos.size() != 1) return ResponseEntity.status(409).build();
        java.util.Set<Long> inclus = new java.util.HashSet<>();
        for (Laboratoire labo : labos) {
            for (Commission commission : commissionService.findByLabo(labo)) {
                var membres = commissionProfesseurRepository.findByCommission(commission).stream()
                        .map(CommissionProfesseurs::getProfesseur).toList();
                var examens = examinerService.findByCommission(commission);
                for (Sujet sujet : commissionService.sujets(commission, examens)) {
                    if (!dirige(directeur, sujet.getProfesseur().getLabo())) continue;
                    sections.add(new com.tppartdeux.edoctorat.service.professeur.ProcesVerbal.Section(commission, sujet, membres,
                            examens.stream().filter(e -> e.getCommission() != null && commission.getId().equals(e.getCommission().getId()))
                                    .filter(e -> e.getSujet() != null && sujet.getId().equals(e.getSujet().getId()))
                                    .filter(e -> inclus.add(e.getId())).toList()));
                }
            }
        }
        if (sections.isEmpty()) return ResponseEntity.noContent().build();
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore()).header("Content-Disposition", "attachment; filename=PV-laboratoire.pdf")
                .body(com.tppartdeux.edoctorat.service.professeur.ProcesVerbal.generer(sections, labos.getFirst()));
    }

    private List<Examiner> examensLabo(Professeur directeur) {
        return laboratoireService.findByDirecteur(directeur).stream()
                .flatMap(labo -> commissionService.findByLabo(labo).stream())
                .flatMap(commission -> examinerService.findByCommission(commission).stream())
                .filter(examen -> examen.getSujet() != null && examen.getSujet().getProfesseur() != null
                        && dirige(directeur, examen.getSujet().getProfesseur().getLabo()))
                .toList();
    }

    // GET /api/labo_candidat/ - Get candidats in labo examiners
    @GetMapping("/labo_candidat/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> getLaboCandidats(java.security.Principal principal,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        Professeur directeur = currentProfessor(principal);
        if (directeur == null) return ResponseEntity.status(403).build();
        List<Examiner> examiners = examensLabo(directeur);

        int start = offset != null ? offset : 0;
        int end = limit != null ? Math.min(start + limit, examiners.size()) : examiners.size();

        List<ExaminerResponse> responses = examiners.subList(start, end).stream()
                .map(dtoMapper::toExaminerResponse)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ResultDTO.of(responses, examiners.size(), null, null));
    }

    // GET /api/get-sujet-candidat/{id}/ - Get candidats for a sujet

    @GetMapping("/get-sujet-candidat/{id}/")
    public ResponseEntity<ResultDTO<ExaminerResponse>> getSujetCandidats(@PathVariable Long id, java.security.Principal principal) {

        Sujet sujet = sujetService.findById(id).orElse(null);

        if (sujet == null) {
            return ResponseEntity.notFound().build();
        }

        if (!dirige(currentProfessor(principal), sujet.getProfesseur().getLabo())) return ResponseEntity.status(403).build();
        List<Postuler> postulations = postulerService.findBySujet(sujet);

        // Convert Postuler to ExaminerResponse
        List<ExaminerResponse> responses = postulations.stream()
                .map(postuler -> ExaminerResponse.builder()
                        .id(null)
                        .sujet(dtoMapper.toSujetResponse(postuler.getSujet()))
                        .cne(postuler.getCandidat().getCne())
                        .candidat(dtoMapper.toCandidatResponse(postuler.getCandidat()))
                        .noteDossier(null)
                        .noteEntretien(null)
                        .decision(null)
                        .commission(null)
                        .publier(false)
                        .build())
                .collect(Collectors.toList());

        return ResponseEntity.ok(ResultDTO.of(responses));
    }

    // PUT /api/labo_valider_examiner/{id}/ - Validate examiner
    @PutMapping("/labo_valider_examiner/{id}/")
    public ResponseEntity<ExaminerResponse> validerExaminer(java.security.Principal principal,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            Examiner examiner = examinerService.findById(id).orElse(null);
            if (examiner == null) {
                return ResponseEntity.notFound().build();
            }

            if (!dirige(currentProfessor(principal), examiner.getCommission().getLabo())) {
                return ResponseEntity.status(403).build();
            }
            if (body.containsKey("decision") || Boolean.TRUE.equals(examiner.getPublier())) {
                return ResponseEntity.status(409).build();
            }
            if (!(body.get("valider") instanceof Boolean) || examiner.getDecision() == null
                    || examiner.getDecision().isBlank() || examiner.getCommission().getStatut() != StatutCommission.VALIDEE
                    || !dirige(currentProfessor(principal), examiner.getSujet().getProfesseur().getLabo())) {
                return ResponseEntity.status(409).build();
            }
            if (body.containsKey("valider")) {
                examiner.setValider((Boolean) body.get("valider"));
            }


            Examiner updated = examinerService.update(id, examiner);
            return ResponseEntity.ok(dtoMapper.toExaminerResponse(updated));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }


    // GET /api/getAllFormations/ - Get all formations sous form table
    @org.springframework.security.access.prepost.PreAuthorize("isAuthenticated()")
    @GetMapping("/formations/")
    public ResponseEntity<ResultDTO<FormationDoctoraleResponse>> getAllFormations(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        try {
            List<FormationDoctorale> formations = formationDoctoraleService.findAll();

            int start = offset != null ? offset : 0;
            int end = limit != null ? Math.min(start + limit, formations.size()) : formations.size();

            List<FormationDoctoraleResponse> responses = formations.subList(start, end).stream()
                    .map(dtoMapper::toFormationDoctoraleResponse)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(ResultDTO.of(responses, formations.size(), null, null));
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }
}
