package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.professeur.PostulerJoinedResponse;
import com.tppartdeux.edoctorat.model.candidat.Annexe;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.candidat.PostulerRepository;
import com.tppartdeux.edoctorat.service.professeur.DirecteurPoleCalendrierService;
import com.tppartdeux.edoctorat.service.professeur.ExaminerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PostulerService {

    public static final int MAX_SUJETS = 3;

    // Ligne de la table directeur_pole_calendrier qui contient la période de candidature
    private static final String ACTION_CANDIDATURE = "Postuler aux sujets";
    private static final String POUR_CANDIDAT = "candidat";

    private final PostulerRepository postulerRepository;
    private final DirecteurPoleCalendrierService calendrierService;
    private final DiplomeService diplomeService;
    private final AnnexeService annexeService;
    private final ExaminerService examinerService;

    // --- REGLES DE CANDIDATURE ---

    // Cherche la période de candidature (s'il y en a plusieurs, on garde la plus récente)
    public Optional<DirecteurPoleCalendrier> findPeriodeCandidature() {
        return calendrierService.findByPour(POUR_CANDIDAT).stream()
                .filter(c -> ACTION_CANDIDATURE.equalsIgnoreCase(c.getAction()))
                .max(Comparator.comparing(DirecteurPoleCalendrier::getDateFin));
    }

    // Le jour d'ouverture et le jour de fermeture sont inclus
    public boolean isCandidatureOuverte() {
        DirecteurPoleCalendrier periode = findPeriodeCandidature().orElse(null);
        if (periode == null) return false;
        LocalDate today = LocalDate.now();
        return !today.isBefore(periode.getDateDebut()) && !today.isAfter(periode.getDateFin());
    }

    // Bac + Cycle ingénieur, OU Bac + Bac+2 + Licence + Master
    public boolean isParcoursComplet(Candidat candidat) {
        List<Diplome> diplomes = diplomeService.findByCandidat(candidat);
        boolean ingenieur = hasDiplomeComplet(diplomes, "INGENIEUR");
        boolean universitaire = hasDiplomeComplet(diplomes, "BAC+2")
                && hasDiplomeComplet(diplomes, "LICENCE")
                && hasDiplomeComplet(diplomes, "MASTER");
        return hasDiplomeComplet(diplomes, "BAC") && (ingenieur || universitaire);
    }

    // Un diplôme est complet si le diplôme ET le relevé de notes sont joints
    private boolean hasDiplomeComplet(List<Diplome> diplomes, String type) {
        for (Diplome diplome : diplomes) {
            if (type.equalsIgnoreCase(diplome.getType())) {
                List<Annexe> annexes = annexeService.findByDiplome(diplome);
                boolean diplomeJoint = annexes.stream().anyMatch(a -> "DIPLOME".equals(a.getTypeAnnexe()));
                boolean releveJoint = annexes.stream().anyMatch(a -> "RELEVE".equals(a.getTypeAnnexe()));
                if (diplomeJoint && releveJoint) return true;
            }
        }
        return false;
    }

    private void verifierPeriodeOuverte() {
        if (!isCandidatureOuverte()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les candidatures sont fermées.");
        }
    }

    private void verifierParcoursComplet(Candidat candidat) {
        if (!isParcoursComplet(candidat)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Complétez votre parcours (diplôme et relevé de notes pour chaque étape) avant de postuler.");
        }
    }

    // Renvoie la postulation seulement si elle appartient au candidat connecté
    private Postuler findOwned(Candidat candidat, Long id) {
        Postuler postuler = postulerRepository.findById(id).orElse(null);
        if (postuler == null || !postuler.getCandidat().getId().equals(candidat.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Candidature introuvable.");
        }
        return postuler;
    }

    public Postuler postuler(Candidat candidat, Sujet sujet) {
        verifierPeriodeOuverte();
        verifierParcoursComplet(candidat);

        if (!Boolean.TRUE.equals(sujet.getPublier())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce sujet n'est pas publié.");
        }

        List<Postuler> postulations = postulerRepository.findByCandidat(candidat);
        for (Postuler p : postulations) {
            if (p.getSujet().getId().equals(sujet.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Vous avez déjà choisi ce sujet.");
            }
        }
        if (postulations.size() >= MAX_SUJETS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Vous avez déjà choisi " + MAX_SUJETS + " sujets. Retirez-en un pour le remplacer.");
        }

        return postulerRepository.save(Postuler.builder().candidat(candidat).sujet(sujet).build());
    }

    public Postuler modifierFichier(Candidat candidat, Long id, String pathFile) {
        verifierPeriodeOuverte();
        Postuler postuler = findOwned(candidat, id);
        postuler.setPathFile(pathFile);
        return postulerRepository.save(postuler);
    }

    public void retirer(Candidat candidat, Long id) {
        verifierPeriodeOuverte();
        postulerRepository.delete(findOwned(candidat, id));
    }

    public List<Postuler> confirmer(Candidat candidat, List<Long> ids) {
        verifierPeriodeOuverte();
        verifierParcoursComplet(candidat);
        List<Postuler> confirmed = new ArrayList<>();
        for (Long id : ids) {
            Postuler postuler = findOwned(candidat, id);
            postuler.setConfirmed(true);
            confirmed.add(postulerRepository.save(postuler));
        }
        return confirmed;
    }

    // Choix final parmi les sujets où le candidat est accepté : un seul sujet reste sélectionné
    public void choisirFinal(Candidat candidat, Long postulationId) {
        Postuler choisi = postulerRepository.findById(postulationId).orElse(null);
        if (choisi == null || !choisi.getCandidat().getId().equals(candidat.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Postulation invalide");
        }
        if (!"ACCEPTE".equals(getResultat(choisi))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vous n'êtes pas accepté pour ce sujet.");
        }

        choisi.setConfirmed(true);
        for (Postuler postuler : postulerRepository.findByCandidat(candidat)) {
            postuler.setSelected(postuler.getId().equals(choisi.getId()));
            postulerRepository.save(postuler);
        }
    }

    // Résultat visible par le candidat : seulement si la commission l'a publié
    public String getResultat(Postuler postuler) {
        String resultat = "EN_COURS";
        for (Examiner examiner : examinerService.findByCandidat(postuler.getCandidat())) {
            boolean memeSujet = examiner.getSujet().getId().equals(postuler.getSujet().getId());
            if (memeSujet && Boolean.TRUE.equals(examiner.getPublier())) {
                resultat = traduireDecision(examiner.getDecision());
            }
        }
        return resultat;
    }

    private String traduireDecision(String decision) {
        if (decision == null) return "EN_COURS";
        switch (decision.toLowerCase()) {
            case "accepte", "accepté", "admis": return "ACCEPTE";
            case "refuse", "refusé", "rejeté": return "REFUSE";
            case "attente", "en attente": return "LISTE_ATTENTE";
            default: return "EN_COURS";
        }
    }

    // --- CRUD ---

    public Postuler create(Postuler postuler) {
        return postulerRepository.save(postuler);
    }

    public List<Postuler> findAll() {
        return postulerRepository.findAll();
    }

    public Optional<Postuler> findById(Long id) {
        return postulerRepository.findById(id);
    }

    public List<PostulerJoinedResponse> getCandidatsJoinedData() {
        return postulerRepository.findAll().stream().map(postuler -> {
            String cne = postuler.getCandidat().getCne();
            String nom = (postuler.getCandidat().getUser() != null) ? postuler.getCandidat().getUser().getLastName() : null;
            String prenom = (postuler.getCandidat().getUser() != null) ? postuler.getCandidat().getUser().getFirstName() : null;
            String sujetTitre = postuler.getSujet().getTitre();
            
            String directeurNom = null;
            String directeurPrenom = null;
            if (postuler.getSujet().getProfesseur() != null && postuler.getSujet().getProfesseur().getUser() != null) {
                directeurNom = postuler.getSujet().getProfesseur().getUser().getLastName();
                directeurPrenom = postuler.getSujet().getProfesseur().getUser().getFirstName();
            }
            
            String codirecteurNom = null;
            String codirecteurPrenom = null;
            if (postuler.getSujet().getCoDirecteur() != null && postuler.getSujet().getCoDirecteur().getUser() != null) {
                codirecteurNom = postuler.getSujet().getCoDirecteur().getUser().getLastName();
                codirecteurPrenom = postuler.getSujet().getCoDirecteur().getUser().getFirstName();
            }
            
            String formationDoctorale = postuler.getSujet().getFormationDoctorale() != null
                ? postuler.getSujet().getFormationDoctorale().getTitre() : null;

            return PostulerJoinedResponse.builder()
                .id(postuler.getId())
                .cne(cne)
                .nom(nom)
                .prenom(prenom)
                .sujetPostule(sujetTitre)
                .directeurNom(directeurNom)
                .directeurPrenom(directeurPrenom)
                .codirecteurNom(codirecteurNom)
                .codirecteurPrenom(codirecteurPrenom)
                .formationDoctorale(formationDoctorale)
                .build();
        }).collect(Collectors.toList());
    }
    
    public List<Postuler> findByCandidat(Candidat candidat) {
        return postulerRepository.findByCandidat(candidat);
    }

    public List<Postuler> findBySujet(Sujet sujet) {
        return postulerRepository.findBySujet(sujet);
    }

    public Optional<Postuler> findByCandidatAndSujet(Candidat candidat, Sujet sujet) {
        return postulerRepository.findByCandidatAndSujet(candidat, sujet);
    }

    public Optional<Postuler> findByCandidatCne(String cne) {
        return postulerRepository.findByCandidat_Cne(cne);
    }

    public Postuler update(Long id, Postuler postulerDetails) {
        Postuler postuler = postulerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Postuler not found with id: " + id));
        
        postuler.setPathFile(postulerDetails.getPathFile());
        postuler.setCandidat(postulerDetails.getCandidat());
        postuler.setSujet(postulerDetails.getSujet());
        postuler.setSelected(postulerDetails.getSelected());
        postuler.setConfirmed(postulerDetails.getConfirmed());
        
        return postulerRepository.save(postuler);
    }

    public void delete(Long id) {
        if (!postulerRepository.existsById(id)) {
            throw new RuntimeException("Postuler not found with id: " + id);
        }
        postulerRepository.deleteById(id);
    }

    public void deleteAll() {
        postulerRepository.deleteAll();
    }

    public long count() {
        return postulerRepository.count();
    }
}