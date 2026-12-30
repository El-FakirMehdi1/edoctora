package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

// Corps de POST /api/candidat/postules/
@Data
public class PostulerRequest {
    private Long sujet; // id du sujet choisi
}
