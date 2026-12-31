package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.service.professeur.InscriptionService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class CoordonnateurController {
    private final InscriptionService inscriptionService;

    @PreAuthorize("hasRole('COORDONNATEUR')")
    @GetMapping("/api/coordonnateur/inscrits/")
    public List<InscriptionService.Inscrit> inscrits(java.security.Principal principal) {
        return inscriptionService.inscritsCoordonnateur(principal.getName());
    }
}
