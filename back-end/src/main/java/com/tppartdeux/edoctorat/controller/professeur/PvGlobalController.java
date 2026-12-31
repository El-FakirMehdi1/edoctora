package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.dto.professeur.PvGlobalResponse;
import com.tppartdeux.edoctorat.service.professeur.PvGlobalPdfService;
import com.tppartdeux.edoctorat.service.professeur.PvGlobalService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

/**
 * PV global des commissions : consultation et téléchargement PDF.
 * Endpoints réservés au Directeur de Pôle.
 */
@RestController
@RequestMapping("/api/pole/pv-global")
@RequiredArgsConstructor
public class PvGlobalController {

    private final PvGlobalService pvGlobalService;

    private final PvGlobalPdfService pvGlobalPdfService;

    // 1. Consulter le PV global

    @GetMapping
    public ResponseEntity<PvGlobalResponse> getPvGlobal(
            Authentication authentication
    ) {

        verifierDirecteurPole(authentication);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(pvGlobalService.getPvGlobal());
    }

    // 2. Télécharger le PV global (tous les résultats, sans filtre)

    @GetMapping(
            value = "/pdf",
            produces = MediaType.APPLICATION_PDF_VALUE
    )
    public ResponseEntity<byte[]> telechargerPvGlobalPdf(
            Authentication authentication
    ) {

        verifierDirecteurPole(authentication);

        try {

            byte[] pdf = pvGlobalPdfService.genererPdf();

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .cacheControl(CacheControl.noStore())
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment()
                                    .filename("PV-global-commissions.pdf")
                                    .build()
                                    .toString()
                    )
                    .contentLength(pdf.length)
                    .body(pdf);

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Erreur lors de la génération du PV global",
                    e
            );
        }
    }

    // 3. Vérifier le rôle Directeur de Pôle

    private void verifierDirecteurPole(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non authentifié"
            );
        }

        boolean directeurPole = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_DIRECTEUR_POLE".equals(authority.getAuthority())
                );

        if (!directeurPole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Accès réservé au directeur de Pôle"
            );
        }
    }
}
