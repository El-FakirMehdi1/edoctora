package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatResponse;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.CandidatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ScolariteController {
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission fenetres;


    private final CandidatService candidatService;
    private final com.tppartdeux.edoctorat.service.candidat.PostulerService postulerService;
    private final com.tppartdeux.edoctorat.service.candidat.NotificationService notificationService;
    private final com.tppartdeux.edoctorat.service.professeur.InscriptionService inscriptionService;
    private final com.tppartdeux.edoctorat.repository.candidat.CandidatRepository candidatsRepository;
    private final DtoMapperService dtoMapper;

    // GET /api/scolarite/ - Get all candidats for scolarite validation
    @GetMapping("/scolarite/")
    public ResponseEntity<ResultDTO<CandidatResponse>> getScolariteCandidats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        List<Candidat> candidats = inscriptionService.findAll().stream()
                .map(i -> i.getCandidat()).collect(Collectors.toMap(Candidat::getId, c -> c, (a, b) -> a,
                        java.util.LinkedHashMap::new)).values().stream().toList();
        
        int start = offset == null ? 0 : Math.max(0, Math.min(offset, candidats.size()));
        int end = limit == null ? candidats.size() : start + Math.min(Math.max(0, limit), candidats.size() - start);
        
        List<CandidatResponse> responses = candidats.subList(start, end).stream()
                .map(dtoMapper::toCandidatResponse)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(ResultDTO.of(responses, candidats.size(), null, null));
    }

    // PATCH /api/scolarite/{id}/ - Update candidat dossier status
    @org.springframework.transaction.annotation.Transactional
    @PatchMapping("/scolarite/{id}/")
    public ResponseEntity<CandidatResponse> updateCandidatDossier(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        fenetres.exiger("INSCRIPTION");
        try {
            if (body.keySet().stream().anyMatch(k -> !java.util.Set.of("commentaireScolarite", "etatDossier").contains(k))) {
                return ResponseEntity.badRequest().build();
            }
            Candidat candidat = candidatsRepository.verrouiller(id).orElse(null);
            if (candidat == null) {
                return ResponseEntity.notFound().build();
            }
            
            var inscriptions = inscriptionService.findByCandidat(candidat);
            if (inscriptions.size() != 1) return ResponseEntity.status(409).build();
            var inscription = inscriptions.getFirst();
            boolean choix = postulerService.findByCandidat(candidat).stream().anyMatch(p ->
                    Boolean.TRUE.equals(p.getSelected()) && p.getSujet().getId().equals(inscription.getSujet().getId()));
            if (inscription.getDateDiposeDossier()==null && !fenetres.active("DEPOT")) return ResponseEntity.status(409).build();
            if (!choix) return ResponseEntity.status(409).build();
            if (body.containsKey("etatDossier")) {
                if (body.get("etatDossier") == null) return ResponseEntity.badRequest().build();
                candidat.setEtatDossier(Integer.valueOf(body.get("etatDossier").toString()));
            }
            
            if (body.containsKey("commentaireScolarite")) {
                Object comment = body.get("commentaireScolarite");
                candidat.setCommentaireScolarite(comment != null ? comment.toString() : null);
            }
            
            if (candidat.getEtatDossier() != null && candidat.getEtatDossier() != 0 && candidat.getEtatDossier() != 1) {
                org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
                return ResponseEntity.badRequest().build();
            }
            inscription.setRemarque(candidat.getCommentaireScolarite());
            inscription.setValider(Integer.valueOf(1).equals(candidat.getEtatDossier()));
            if (inscription.getDateDiposeDossier() == null) inscription.setDateDiposeDossier(java.time.LocalDate.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE));
            inscriptionService.update(inscription.getId(), inscription);
            if (body.containsKey("etatDossier")) {
                String type = Boolean.TRUE.equals(inscription.getValider()) ? "INSCRIPTION_VALIDEE" : "DOSSIER_INCOMPLET";
                var deja = notificationService.findByCandidat(candidat).stream().anyMatch(n -> type.equals(n.getType())
                        && n.getSujet() != null && n.getSujet().getId().equals(inscription.getSujet().getId()));
                if (!deja) notificationService.create(com.tppartdeux.edoctorat.model.candidat.Notification.builder()
                        .type(type).candidat(candidat).sujet(inscription.getSujet()).build());
            }
            Candidat updated = candidatService.update(id, candidat);
            return ResponseEntity.ok(dtoMapper.toCandidatResponse(updated));
        } catch (Exception e) {
            org.springframework.transaction.interceptor.TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.badRequest().build();
        }
    }
}
