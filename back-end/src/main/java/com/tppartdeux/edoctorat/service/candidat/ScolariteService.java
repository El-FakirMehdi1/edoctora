package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.candidat.ScolariteDossierResponse;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.model.professeur.Inscription;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository;
import com.tppartdeux.edoctorat.repository.professeur.InscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Regles de la Scolarite :
 * 1. recevoir le dossier d'un candidat accepte  -> on cree une Inscription
 * 2. valider l'inscription                      -> Inscription.valider = true
 * 3. commenter le dossier                       -> Inscription.remarque
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ScolariteService {

    private final ExaminerRepository examinerRepository;
    private final InscriptionRepository inscriptionRepository;

    // Les candidats acceptes (resultat publie), avec leur inscription s'ils en ont une
    @Transactional(readOnly = true)
    public List<ScolariteDossierResponse> listerDossiers() {
        List<ScolariteDossierResponse> dossiers = new ArrayList<>();
        for (Examiner examiner : examinerRepository.findByPublier(true)) {
            if (!estAccepte(examiner)) {
                continue;
            }
            Inscription inscription = inscriptionRepository
                    .findByCandidatAndSujet(examiner.getCandidat(), examiner.getSujet())
                    .orElse(null);
            dossiers.add(versReponse(examiner.getCandidat(), examiner.getSujet(), inscription));
        }
        return dossiers;
    }

    // 1. Recevoir le dossier
    public ScolariteDossierResponse recevoirDossier(Long candidatId, Long sujetId) {
        if (candidatId == null || sujetId == null) {
            throw new IllegalArgumentException("Les champs candidatId et sujetId sont obligatoires.");
        }
        Examiner examiner = examinerRepository.findByPublier(true).stream()
                .filter(e -> estAccepte(e)
                        && e.getCandidat().getId().equals(candidatId)
                        && e.getSujet().getId().equals(sujetId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Ce candidat n'est pas accepté pour ce sujet."));

        if (inscriptionRepository.findByCandidatAndSujet(examiner.getCandidat(), examiner.getSujet()).isPresent()) {
            throw new IllegalArgumentException("Le dossier a déjà été reçu.");
        }

        Inscription inscription = Inscription.builder()
                .candidat(examiner.getCandidat())
                .sujet(examiner.getSujet())
                .dateDiposeDossier(LocalDate.now())
                .valider(false)
                .build();
        inscription = inscriptionRepository.save(inscription);
        return versReponse(inscription.getCandidat(), inscription.getSujet(), inscription);
    }

    // 2. Valider (ou annuler la validation de) l'inscription
    public ScolariteDossierResponse validerInscription(Long inscriptionId, Boolean valider) {
        if (valider == null) {
            throw new IllegalArgumentException("Le champ valider est obligatoire.");
        }
        Inscription inscription = trouverInscription(inscriptionId);
        inscription.setValider(valider);
        inscription = inscriptionRepository.save(inscription);
        return versReponse(inscription.getCandidat(), inscription.getSujet(), inscription);
    }

    // 3. Commenter le dossier
    public ScolariteDossierResponse commenterDossier(Long inscriptionId, String remarque) {
        String texte = remarque == null ? "" : remarque.trim();
        if (texte.length() > 255) {
            throw new IllegalArgumentException("Le commentaire ne doit pas dépasser 255 caractères.");
        }
        Inscription inscription = trouverInscription(inscriptionId);
        inscription.setRemarque(texte.isEmpty() ? null : texte);
        inscription = inscriptionRepository.save(inscription);
        return versReponse(inscription.getCandidat(), inscription.getSujet(), inscription);
    }

    private Inscription trouverInscription(Long id) {
        return inscriptionRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Inscription introuvable."));
    }

    private boolean estAccepte(Examiner examiner) {
        return "accepte".equalsIgnoreCase(examiner.getDecision());
    }

    private ScolariteDossierResponse versReponse(Candidat candidat, Sujet sujet, Inscription inscription) {
        ScolariteDossierResponse.ScolariteDossierResponseBuilder reponse = ScolariteDossierResponse.builder()
                .candidatId(candidat.getId())
                .cne(candidat.getCne())
                .telCandidat(candidat.getTelCandidat())
                .sujetId(sujet.getId())
                .sujetTitre(sujet.getTitre());

        if (candidat.getUser() != null) {
            reponse.nom(candidat.getUser().getLastName())
                    .prenom(candidat.getUser().getFirstName())
                    .email(candidat.getUser().getEmail());
        }
        if (sujet.getFormationDoctorale() != null) {
            reponse.formationDoctorale(sujet.getFormationDoctorale().getTitre());
        }
        if (sujet.getProfesseur() != null && sujet.getProfesseur().getUser() != null) {
            reponse.directeurNom(sujet.getProfesseur().getUser().getLastName())
                    .directeurPrenom(sujet.getProfesseur().getUser().getFirstName());
        }

        String statut = "A_RECEVOIR";
        if (inscription != null) {
            statut = Boolean.TRUE.equals(inscription.getValider()) ? "VALIDEE" : "RECU";
            reponse.inscriptionId(inscription.getId())
                    .dateDiposeDossier(inscription.getDateDiposeDossier() != null
                            ? inscription.getDateDiposeDossier().toString() : null)
                    .valider(inscription.getValider())
                    .remarque(inscription.getRemarque());
        }
        return reponse.statut(statut).build();
    }
}
