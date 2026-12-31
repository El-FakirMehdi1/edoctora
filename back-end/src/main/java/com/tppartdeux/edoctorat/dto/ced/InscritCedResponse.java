package com.tppartdeux.edoctorat.dto.ced;
public record InscritCedResponse(
        Long id,
        String nom,
        String prenom,
        String sujet,
        String laboratoire,
        Long sujetId,
        String formationDoctorale,
        java.time.LocalDate dateDiposeDossier,
        String remarque,
        Boolean valider
) {}