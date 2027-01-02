package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.candidat.ScolariteDossierResponse;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Notification;
import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.Inscription;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;
import com.tppartdeux.edoctorat.repository.professeur.InscriptionRepository;
import com.tppartdeux.edoctorat.service.professeur.PeriodesAdmission;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(isolation = Isolation.READ_COMMITTED)
public class ScolariteService {
    private final InscriptionRepository inscriptions;
    private final CandidatRepository candidats;
    private final NotificationService notifications;
    private final PeriodesAdmission periodes;

    @Transactional(readOnly = true)
    public List<ScolariteDossierResponse> listerDossiers() {
        return inscriptions.dossiersEligibles(null).stream().map(this::versReponse).toList();
    }

    @Transactional(readOnly = true)
    public List<Candidat> candidatsEligibles() {
        return inscriptions.dossiersEligibles(null).stream().map(Inscription::getCandidat).toList();
    }

    private Inscription dossier(Long candidatId) {
        if (candidatId == null) throw new IllegalArgumentException("Candidat manquant.");
        candidats.verrouiller(candidatId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return inscriptions.dossiersEligibles(candidatId).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Choix final non éligible."));
    }

    private Inscription inscription(Long id) {
        periodes.exiger("INSCRIPTION");
        var candidatId = inscriptions.candidatDe(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var i = dossier(candidatId);
        if (!i.getId().equals(id) || !recu(i)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Réception du dossier requise.");
        }
        return i;
    }

    private boolean recu(Inscription i) {
        return i.getDateDiposeDossier() != null && (Boolean.TRUE.equals(i.getValider())
                || notifications.existe(i, "DOSSIER_RECU") || notifications.existe(i, "DOSSIER_INCOMPLET"));
    }

    private void notifier(Inscription i, String type) {
        if (!notifications.existe(i, type)) {
            notifications.create(Notification.builder().candidat(i.getCandidat()).sujet(i.getSujet()).type(type).build());
        }
    }

    private void recevoir(Inscription i) {
        periodes.exiger("DEPOT");
        if (i.getDateDiposeDossier() == null) {
            i.setDateDiposeDossier(LocalDate.now(DirecteurPoleCalendrier.ZONE));
        }
        notifier(i, "DOSSIER_RECU");
    }

    public ScolariteDossierResponse recevoirDossier(Long candidatId, Long sujetId) {
        var i = dossier(candidatId);
        if (!i.getSujet().getId().equals(sujetId)) throw new IllegalArgumentException("Sujet différent du choix final.");
        if (recu(i)) throw new IllegalArgumentException("Dossier déjà reçu.");
        recevoir(i);
        return versReponse(i);
    }

    private void valider(Inscription i, boolean etat) {
        i.setValider(etat);
        i.getCandidat().setEtatDossier(etat ? 1 : 0);
        notifier(i, etat ? "INSCRIPTION_VALIDEE" : "DOSSIER_INCOMPLET");
    }

    public ScolariteDossierResponse validerInscription(Long id, Boolean etat) {
        if (etat == null) throw new IllegalArgumentException("Décision manquante.");
        var i = inscription(id);
        valider(i, etat);
        return versReponse(i);
    }

    private void commenter(Inscription i, String remarque) {
        String texte = remarque == null ? "" : remarque.trim();
        if (texte.length() > 255) throw new IllegalArgumentException("Commentaire limité à 255 caractères.");
        i.setRemarque(texte.isEmpty() ? null : texte);
        i.getCandidat().setCommentaireScolarite(i.getRemarque());
    }

    public ScolariteDossierResponse commenterDossier(Long id, String remarque) {
        var i = inscription(id);
        commenter(i, remarque);
        return versReponse(i);
    }

    // Compatibilité avec la route historique combinant réception et décision.
    public Candidat mettreAJour(Long candidatId, Map<String,Object> body) {
        periodes.exiger("INSCRIPTION");
        if (body.isEmpty() || !Set.of("etatDossier", "commentaireScolarite").containsAll(body.keySet())
                || (body.containsKey("etatDossier") && !Set.of("0","1").contains(String.valueOf(body.get("etatDossier"))))
                || (body.get("commentaireScolarite") != null && !(body.get("commentaireScolarite") instanceof String))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        var i = dossier(candidatId);
        if (!recu(i)) recevoir(i);
        if (body.containsKey("commentaireScolarite")) commenter(i, (String) body.get("commentaireScolarite"));
        if (body.containsKey("etatDossier")) valider(i, "1".equals(body.get("etatDossier").toString()));
        return i.getCandidat();
    }

    private ScolariteDossierResponse versReponse(Inscription inscription) {
        Candidat candidat = inscription.getCandidat();
        Sujet sujet = inscription.getSujet();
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
        if (recu(inscription)) {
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
