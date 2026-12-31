package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.ResultDTO;
import com.tppartdeux.edoctorat.dto.ced.CandidatCedResponse;
import com.tppartdeux.edoctorat.dto.ced.ResultatCedResponse;
import com.tppartdeux.edoctorat.dto.ced.InscritCedResponse;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;

import com.tppartdeux.edoctorat.service.professeur.DirecteurCedService;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api")
@org.springframework.security.access.prepost.PreAuthorize("hasRole('DIRECTEUR_CED')")
public class DirecteurCedController {

    private final DirecteurCedService directeurCedService;

    // Constructeur

    public DirecteurCedController(
            DirecteurCedService directeurCedService) {

        this.directeurCedService = directeurCedService;
    }

    // 1. Consulter les candidats

    @GetMapping("/get-ced-candidats/")
    public ResponseEntity<ResultDTO<CandidatCedResponse>>
    getCedCandidats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurCed(authentication);

        List<CandidatCedResponse> candidats =
                directeurCedService.consulterCandidats();

        return ResponseEntity.ok(
                paginer(candidats, limit, offset)
        );
    }

    // 2. Consulter les sujets

    @GetMapping("/get-ced-sujets/")
    public ResponseEntity<ResultDTO<SujetResponse>>
    getCedSujets(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurCed(authentication);

        List<SujetResponse> sujets =
                directeurCedService.consulterSujets();

        return ResponseEntity.ok(
                paginer(sujets, limit, offset)
        );
    }

    // 3. Consulter les résultats publiés

    @GetMapping("/get-ced-resultats/")
    public ResponseEntity<ResultDTO<ResultatCedResponse>>
    getCedResultats(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurCed(authentication);

        List<ResultatCedResponse> resultats =
                directeurCedService.consulterResultats();

        return ResponseEntity.ok(
                paginer(resultats, limit, offset)
        );
    }

    // 4. Consulter les inscrits

    @GetMapping("/get-ced-inscriptions/")
    public ResponseEntity<ResultDTO<InscritCedResponse>>
    getAllInscriptions(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Integer offset,
            Authentication authentication) {

        verifierDirecteurCed(authentication);

        List<InscritCedResponse> inscrits =
                directeurCedService.consulterInscrits();

        return ResponseEntity.ok(
                paginer(inscrits, limit, offset)
        );
    }

    // 5. Télécharger le rapport d'inscription

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping("/download-registration-report")
    public ResponseEntity<byte[]> downloadRegistrationReport(
            @RequestParam(name = "candidats", defaultValue = "false") boolean candidats,
            Authentication authentication) {

        verifierDirecteurCed(authentication);

        byte[] rapport =
                candidats ? directeurCedService.telechargerRapportCandidats()
                        : directeurCedService.telechargerRapportInscription();

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        candidats ? "attachment; filename=rapport-candidats.csv" : "attachment; filename=rapport-inscriptions.csv"
                )
                .contentType(
                        MediaType.parseMediaType(
                                "text/csv;charset=UTF-8"
                        )
                )
                .body(rapport);
    }

    // Vérifier le rôle Directeur de CED
    // (même méthode que DirecteurPoleController)

    private void verifierDirecteurCed(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non authentifié"
            );
        }

        boolean directeurCed =
                authentication.getAuthorities()
                        .stream()
                        .anyMatch(authority ->
                                "ROLE_DIRECTEUR_CED".equals(
                                        authority.getAuthority()
                                )
                        );

        if (!directeurCed) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Action réservée au directeur de CED"
            );
        }
    }

    // Méthode utilitaire : pagination

    private <T> ResultDTO<T> paginer(
            List<T> donnees,
            Integer limit,
            Integer offset) {

        if ((limit != null && limit < 0)
                || (offset != null && offset < 0)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Limit et offset doivent être positifs ou nuls"
            );
        }

        int start = offset != null ? offset : 0;

        start = Math.min(start, donnees.size());

        int end = limit != null
                ? (int) Math.min(
                (long) start + limit,
                donnees.size()
        )
                : donnees.size();

        List<T> resultat = donnees.subList(start, end);

        return ResultDTO.of(
                resultat,
                donnees.size(),
                null,
                null
        );
    }
}