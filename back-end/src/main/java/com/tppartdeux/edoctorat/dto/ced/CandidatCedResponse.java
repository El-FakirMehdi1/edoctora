package com.tppartdeux.edoctorat.dto.ced;

public record CandidatCedResponse(
        Long id,
        String nom,
        String prenom,
        String email
) {}
