package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.ScolariteDossierResponse;
import com.tppartdeux.edoctorat.service.candidat.ScolariteService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/**
 * Espace Scolarite (reserve au role SCOLARITE, voir SecurityConfig).
 */
@RestController
@RequestMapping("/api/scolarite")
@RequiredArgsConstructor
public class ScolariteController {

    private final ScolariteService scolariteService;

    // GET /api/scolarite/dossiers/ : les candidats acceptes et l'etat de leur inscription
    @GetMapping("/dossiers/")
    public ResponseEntity<ResultDTO<ScolariteDossierResponse>> getDossiers() {
        List<ScolariteDossierResponse> dossiers = scolariteService.listerDossiers();
        return ResponseEntity.ok(ResultDTO.of(dossiers));
    }

    // POST /api/scolarite/dossiers/recevoir/ : recevoir le dossier { candidatId, sujetId }
    @PostMapping("/dossiers/recevoir/")
    public ResponseEntity<?> recevoirDossier(@RequestBody Map<String, Object> body) {
        try {
            Long candidatId = lireNombre(body, "candidatId");
            Long sujetId = lireNombre(body, "sujetId");
            return ResponseEntity.ok(scolariteService.recevoirDossier(candidatId, sujetId));
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    // PATCH /api/scolarite/inscriptions/{id}/valider/ : { valider: true ou false }
    @PatchMapping("/inscriptions/{id}/valider/")
    public ResponseEntity<?> validerInscription(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            boolean valider = Boolean.parseBoolean(String.valueOf(body.get("valider")));
            return ResponseEntity.ok(scolariteService.validerInscription(id, valider));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    // PATCH /api/scolarite/inscriptions/{id}/commentaire/ : { remarque: "..." }
    @PatchMapping("/inscriptions/{id}/commentaire/")
    public ResponseEntity<?> commenterDossier(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            Object remarque = body.get("remarque");
            return ResponseEntity.ok(scolariteService.commenterDossier(id, remarque == null ? null : remarque.toString()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return erreur(e);
        }
    }

    private Long lireNombre(Map<String, Object> body, String cle) {
        Object valeur = body.get(cle);
        if (valeur == null) {
            throw new IllegalArgumentException("Le champ " + cle + " est obligatoire.");
        }
        return Long.valueOf(valeur.toString());
    }

    private ResponseEntity<Map<String, String>> erreur(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }
}
