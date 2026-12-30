package com.tppartdeux.edoctorat.dto.candidat;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Une ligne de la page Scolarite : un candidat accepte pour un sujet,
 * avec l'etat de son inscription.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScolariteDossierResponse {
    private Long candidatId;
    private String cne;
    private String nom;
    private String prenom;
    private String email;
    private String telCandidat;

    private Long sujetId;
    private String sujetTitre;
    private String formationDoctorale;
    private String directeurNom;
    private String directeurPrenom;

    // Vide tant que la scolarite n'a pas recu le dossier
    private Long inscriptionId;
    private String dateDiposeDossier;
    private Boolean valider;
    private String remarque;

    // A_RECEVOIR, RECU ou VALIDEE
    private String statut;
}
