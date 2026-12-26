package com.tppartdeux.edoctorat.dto.ced;

public record SujetCedResponse(
        Long id,
        String titre,
        String professeur,
        String laboratoire
) {}