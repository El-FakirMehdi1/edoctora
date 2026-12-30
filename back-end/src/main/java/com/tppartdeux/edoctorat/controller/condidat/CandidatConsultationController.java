package com.tppartdeux.edoctorat.controller.condidat;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.candidat.CandidatDTO;
import com.tppartdeux.edoctorat.dto.candidat.DiplomeResponse;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import com.tppartdeux.edoctorat.service.candidat.CandidatService;
import com.tppartdeux.edoctorat.service.candidat.DiplomeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Consultation d'un candidat par son CNE.
 * Ces 2 routes sont appelées par la page du Directeur de Labo : ne pas changer leur adresse.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CandidatConsultationController {

    private final CandidatService candidatService;
    private final DiplomeService diplomeService;
    private final DtoMapperService dtoMapper;

    // GET candidat by CNE
    @GetMapping("/get-candidat-by-cne/{cne}")
    public ResponseEntity<CandidatDTO> getCandidatByCne(@PathVariable String cne) {
        Candidat candidat = candidatService.findByCne(cne).orElse(null);
        if (candidat == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(dtoMapper.toCandidatDTO(candidat));
    }

    // GET candidat diplome by cne
    @GetMapping("/get-candidat-diplome-by-cne/{cne}")
    public ResponseEntity<ResultDTO<DiplomeResponse>> getCandidatDiplomeByCne(
            @PathVariable String cne,
            @RequestParam(defaultValue = "10") Integer limit,
            @RequestParam(defaultValue = "0") Integer offset) {

        Candidat candidat = candidatService.findByCne(cne).orElse(null);
        if (candidat == null) {
            return ResponseEntity.notFound().build();
        }

        List<Diplome> diplomes = diplomeService.findByCandidat(candidat);

        // Apply pagination
        int start = Math.min(offset, diplomes.size());
        int end = Math.min(start + limit, diplomes.size());

        List<Diplome> paginatedDiplomes = diplomes.subList(start, end);
        List<DiplomeResponse> responses = paginatedDiplomes.stream()
                .map(d -> dtoMapper.toDiplomeResponse(d, Collections.emptyList()))
                .collect(Collectors.toList());

        String next = end < diplomes.size()
                ? "/api/get-candidat-diplome-by-cne/" + cne + "?limit=" + limit + "&offset=" + end
                : null;

        String previous = start > 0
                ? "/api/get-candidat-diplome-by-cne/" + cne + "?limit=" + limit + "&offset="
                        + Math.max(0, start - limit)
                : null;

        return ResponseEntity.ok(ResultDTO.of(responses, diplomes.size(), next, previous));
    }
}
