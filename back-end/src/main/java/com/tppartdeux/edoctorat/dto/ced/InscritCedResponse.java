package com.tppartdeux.edoctorat.dto.ced;
public record InscritCedResponse(
        Long id,
        String nom,
        String prenom,
        String sujet,
        String laboratoire,
        String formationDoctorale
) {}