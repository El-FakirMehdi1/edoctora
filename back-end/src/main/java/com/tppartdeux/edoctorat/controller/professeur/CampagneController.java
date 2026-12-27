package com.tppartdeux.edoctorat.controller.professeur;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import com.tppartdeux.edoctorat.service.professeur.DirecteurPoleCalendrierService;
import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;

@RestController
@RequiredArgsConstructor
public class CampagneController {
    private final DirecteurPoleCalendrierService service;

    public record Etape(String action,java.time.Instant debut,java.time.Instant fin,String etat) {}

    @GetMapping("/api/public/campagne")
    public java.util.List<Etape> calendrierPublic() {
        return campagne().stream().map(p -> new Etape(p.getAction(),p.debut().toInstant(),p.fin().toInstant(),p.getEtat()))
                .sorted(java.util.Comparator.comparing(Etape::debut)).toList();
    }

    @GetMapping("/api/campagne")
    @org.springframework.security.access.prepost.PreAuthorize("isAuthenticated()")
    public java.util.List<DirecteurPoleCalendrier> campagne() {
        return service.findAll().stream().filter(p -> Boolean.TRUE.equals(p.getDiffuse())).toList();
    }
}