package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.professeur.RapportCommissionResponse;
import com.tppartdeux.edoctorat.service.professeur.RapportCommissionService;
import com.tppartdeux.edoctorat.service.professeur.RapportCommissionPdfService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/pole/rapports-commissions")
@RequiredArgsConstructor
public class RapportCommissionController {

    private final RapportCommissionService rapportCommissionService;

    private final RapportCommissionPdfService rapportCommissionPdfService;

    // ==========================================
    // 1. Consulter tous les rapports
    // ==========================================

    @GetMapping
    public ResponseEntity<List<RapportCommissionResponse>>
    getAllRapports(Authentication authentication) {

        verifierDirecteurPole(authentication);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        rapportCommissionService.getAllRapports()
                );
    }

    // ==========================================
    // 2. Consulter un rapport de commission
    // ==========================================

    @GetMapping("/{commissionId}")
    public ResponseEntity<RapportCommissionResponse>
    getRapportByCommission(
            @PathVariable("commissionId") Long commissionId,
            Authentication authentication
    ) {

        verifierDirecteurPole(authentication);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(
                        rapportCommissionService
                                .getRapportByCommission(commissionId)
                );
    }

    // ==========================================
    // 3. Télécharger le rapport PDF
    // ==========================================

    @GetMapping(
            value = "/{commissionId}/pdf",
            produces = MediaType.APPLICATION_PDF_VALUE
    )
    public ResponseEntity<byte[]> telechargerRapportPdf(
            @PathVariable("commissionId") Long commissionId,
            Authentication authentication
    ) {

        verifierDirecteurPole(authentication);

        try {

            byte[] pdf =
                    rapportCommissionPdfService
                            .genererPdf(commissionId);

            String nomFichier =
                    "Rapport-Commission-"
                            + commissionId
                            + ".pdf";

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .cacheControl(CacheControl.noStore())
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment()
                                    .filename(nomFichier)
                                    .build()
                                    .toString()
                    )
                    .contentLength(pdf.length)
                    .body(pdf);

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Erreur lors de la génération du rapport PDF",
                    e
            );
        }
    }

    // ==========================================
    // 4. Vérifier le rôle Directeur de Pôle
    // ==========================================

    private void verifierDirecteurPole(
            Authentication authentication
    ) {

        if (
                authentication == null
                        || !authentication.isAuthenticated()
        ) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non authentifié"
            );
        }

        boolean directeurPole = authentication
                .getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority()
                                .equals("ROLE_DIRECTEUR_POLE")
                );

        if (!directeurPole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Accès réservé au directeur de Pôle"
            );
        }
    }
}