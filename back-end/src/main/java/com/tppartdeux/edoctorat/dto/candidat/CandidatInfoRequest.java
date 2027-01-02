package com.tppartdeux.edoctorat.dto.candidat;

import lombok.Data;

import java.time.LocalDate;

// Corps de PUT /api/candidat/info/ : un champ absent (null) n'est pas modifié
@Data
public class CandidatInfoRequest {
    private String nom;
    private String prenom;
    private String nomCandidatAr;
    private String prenomCandidatAr;
    private String cne;
    private String cin;
    private String sexe;
    private LocalDate dateDeNaissance;
    private String villeDeNaissance;
    private String villeDeNaissanceAr;
    private String adresse;
    private String ville;
    private String telCandidat;
    private String pays;
    private String fonctionnaire; // "oui" ou "non"
}
