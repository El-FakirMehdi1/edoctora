package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CommenterDossierRequest;
import com.tppartdeux.edoctorat.dto.candidat.RecevoirDossierRequest;
import com.tppartdeux.edoctorat.dto.candidat.ScolariteDossierResponse;
import com.tppartdeux.edoctorat.dto.candidat.ValiderInscriptionRequest;
import com.tppartdeux.edoctorat.service.candidat.ScolariteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import com.tppartdeux.edoctorat.dto.candidat.CandidatResponse;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Espace Scolarite (reserve au role SCOLARITE, voir SecurityConfig).
 */
@RestController
@PreAuthorize("hasRole('SCOLARITE')")
@RequestMapping("/api/scolarite")
@RequiredArgsConstructor
public class ScolariteController {

    private final ScolariteService scolariteService;
    private final DtoMapperService dtoMapper;

    @GetMapping("/")
    public ResponseEntity<ResultDTO<CandidatResponse>> getScolariteCandidats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset) {
        var candidats = scolariteService.candidatsEligibles();
        int start = offset == null ? 0 : Math.max(0, Math.min(offset, candidats.size()));
        int end = limit == null ? candidats.size() : start + Math.min(Math.max(0, limit), candidats.size() - start);
        var rows = candidats.subList(start, end).stream().map(dtoMapper::toCandidatResponse).toList();
        return ResponseEntity.ok(ResultDTO.of(rows, candidats.size(), null, null));
    }

    @PatchMapping("/{id}/")
    public ResponseEntity<CandidatResponse> updateCandidatDossier(@PathVariable Long id,
                                                                  @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(dtoMapper.toCandidatResponse(scolariteService.mettreAJour(id, body)));
    }

    // GET /api/scolarite/dossiers/ : les candidats acceptes et l'etat de leur inscription
    @GetMapping("/dossiers/")
    public ResponseEntity<ResultDTO<ScolariteDossierResponse>> getDossiers() {
        List<ScolariteDossierResponse> dossiers = scolariteService.listerDossiers();
        return ResponseEntity.ok(ResultDTO.of(dossiers));
    }

    // POST /api/scolarite/dossiers/recevoir/ : recevoir le dossier { candidatId, sujetId }
    @PostMapping("/dossiers/recevoir/")
    public ResponseEntity<?> recevoirDossier(@RequestBody RecevoirDossierRequest request) {
        try {
            return ResponseEntity.ok(scolariteService.recevoirDossier(request.getCandidatId(), request.getSujetId()));
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    // PATCH /api/scolarite/inscriptions/{id}/valider/ : { valider: true ou false }
    @PatchMapping("/inscriptions/{id}/valider/")
    public ResponseEntity<?> validerInscription(@PathVariable Long id, @RequestBody ValiderInscriptionRequest request) {
        try {
            return ResponseEntity.ok(scolariteService.validerInscription(id, request.getValider()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    // PATCH /api/scolarite/inscriptions/{id}/commentaire/ : { remarque: "..." }
    @PatchMapping("/inscriptions/{id}/commentaire/")
    public ResponseEntity<?> commenterDossier(@PathVariable Long id, @RequestBody CommenterDossierRequest request) {
        try {
            return ResponseEntity.ok(scolariteService.commenterDossier(id, request.getRemarque()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    private ResponseEntity<Map<String, String>> erreur(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }
}
