package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.professeur.CreateSujetRequest;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;
import com.tppartdeux.edoctorat.service.professeur.SujetService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@org.springframework.security.access.prepost.PreAuthorize("hasRole('PROFESSEUR')")
public class SujetController {
    private final com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission fenetres;


    private final SujetService sujetService;
    private final com.tppartdeux.edoctorat.service.candidat.PostulerService postulerService;

    // ============== Legacy REST Endpoints ==============

    // GET /api/get-sujet-by-id/{id} - Get sujet by ID
    @GetMapping("/get-sujet-by-id/{id}")
    public ResponseEntity<SujetResponse> getSujetById(@PathVariable Long id) {
        if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
        return sujetService.findById(id)
                .map(sujetService::mapSujet).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Create
    @PostMapping("/professeur/sujets")
    public ResponseEntity<SujetResponse> create(
            @RequestBody CreateSujetRequest request) {
        fenetres.exiger("PROPOSITION");

        Sujet created = sujetService.createSujetForProfesseur(request);

        return new ResponseEntity<>(sujetService.mapSujet(created), HttpStatus.CREATED);
    }

    // Read All
    @GetMapping("/professeur/sujets")
    public ResponseEntity<List<SujetResponse>> findAll() {
        List<SujetResponse> sujets = sujetService.findAllForProfesseur();
        return ResponseEntity.ok(sujets);
    }

    // Read By ID
    @GetMapping("/professeur/sujets/{id}")
    public ResponseEntity<SujetResponse> findById(@PathVariable Long id) {
        if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
        return sujetService.findById(id)
                .map(sujetService::mapSujet).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Read By Professeur
    @GetMapping("/professeur/sujets/professeur/{professeurId}")
    public ResponseEntity<List<SujetResponse>> findByProfesseur(@PathVariable Long professeurId) {
        List<Sujet> sujets = sujetService.findByProfesseur(
                Professeur.builder().id(professeurId).build()
        );
        return ResponseEntity.ok(sujets.stream().filter(s -> sujetService.appartientAuProfesseur(s.getId()))
                .map(sujetService::mapSujet).toList());
    }

    // Read By Formation Doctorale
    @GetMapping("/professeur/sujets/formation/{formationId}")
    public ResponseEntity<List<SujetResponse>> findByFormationDoctorale(@PathVariable Long formationId) {
        List<Sujet> sujets = sujetService.findByFormationDoctorale(
                FormationDoctorale.builder().id(formationId).build()
        );
        return ResponseEntity.ok(sujets.stream().filter(s -> sujetService.appartientAuProfesseur(s.getId()))
                .map(sujetService::mapSujet).toList());
    }

    // Read By Publier
    @GetMapping("/professeur/sujets/publier/{publier}")
    public ResponseEntity<List<SujetResponse>> findByPublier(@PathVariable Boolean publier) {

        List<Sujet> sujets = sujetService.findByPublier(publier);

        return ResponseEntity.ok(sujets.stream().filter(s -> sujetService.appartientAuProfesseur(s.getId()))
                .map(sujetService::mapSujet).toList());
    }

    // Read By Co-Directeur
    @GetMapping("/professeur/sujets/codirecteur/{coDirecteurId}")
    public ResponseEntity<List<SujetResponse>> findByCoDirecteur(@PathVariable Long coDirecteurId) {
        List<Sujet> sujets = sujetService.findByCoDirecteur(
                Professeur.builder().id(coDirecteurId).build()
        );
        return ResponseEntity.ok(sujets.stream().filter(s -> sujetService.appartientAuProfesseur(s.getId()))
                .map(sujetService::mapSujet).toList());
    }

    // Update
    @PutMapping({"/professeur/sujets/{id}", "/professeur/sujets/{id}/"})
    public ResponseEntity<SujetResponse> update(@PathVariable Long id, @RequestBody CreateSujetRequest sujet) {
        fenetres.exiger("PROPOSITION");
        if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
        return sujetService.findById(id)
                .map(existing -> {
                    if (Boolean.TRUE.equals(existing.getPublier()) || !postulerService.findBySujet(existing).isEmpty()) {
                        return ResponseEntity.status(409).<SujetResponse>build();
                    }
                    return ResponseEntity.ok(sujetService.mapSujet(sujetService.modifierBrouillon(existing, sujet)));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Delete
    @DeleteMapping({"/professeur/sujets/{id}", "/professeur/sujets/{id}/"})
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!sujetService.appartientAuProfesseur(id)) return ResponseEntity.status(403).build();
        return sujetService.findById(id)
                .map(existing -> {
                    if (Boolean.TRUE.equals(existing.getPublier()) || !postulerService.findBySujet(existing).isEmpty()) {
                        return ResponseEntity.status(409).<Void>build();
                    }
                    try {
                        sujetService.delete(id);
                    } catch (org.springframework.dao.DataIntegrityViolationException linked) {
                        // Une commission ou un autre dossier référence toujours ce sujet.
                        return ResponseEntity.status(HttpStatus.CONFLICT).<Void>build();
                    }
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
