package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.professeur.CandidatPostulerDTO;
import com.tppartdeux.edoctorat.dto.professeur.PostulerJoinedResponse;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Postuler;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.candidat.PostulerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PostulerService {

    private final PostulerRepository postulerRepository;

    // Les résultats historiques peuvent concerner plusieurs commissions du même sujet.
    public static String resultatPublie(Long sujetId, List<com.tppartdeux.edoctorat.model.professeur.Examiner> examens) {
        var decisions = examens.stream()
                .filter(e -> Boolean.TRUE.equals(e.getPublier()) && Boolean.TRUE.equals(e.getValider())
                        && sujetId.equals(e.getSujet().getId()))
                .map(e -> java.util.Objects.toString(e.getDecision(), "").toUpperCase(java.util.Locale.ROOT))
                .map(code -> switch (code) {
                    case "LP", "ACCEPTE" -> "ACCEPTE";
                    case "LA" -> "LISTE_ATTENTE";
                    case "ABSENT", "NOT_ADMIS", "REJECT", "REFUS" -> "REFUSE";
                    default -> "EN_COURS";
                }).distinct().toList();
        return decisions.size() == 1 ? decisions.getFirst() : "EN_COURS";
    }

    public Postuler create(Postuler postuler) {
        return postulerRepository.save(postuler);
    }

    public List<Postuler> findAll() {
        return postulerRepository.findAll();
    }

    public Optional<Postuler> findById(Long id) {
        return postulerRepository.findById(id);
    }
    public List<Postuler> findAllByCandidatCne(String cne) {
        return postulerRepository.findAllByCandidat_Cne(cne);
    }
    public Optional<Postuler> findByCandidatCneAndSujetId(
            String cne,
            Long sujetId
    ) {
        return postulerRepository.findByCandidat_CneAndSujet_Id(cne, sujetId);
    }

    public List<PostulerJoinedResponse> getCandidatsJoinedData(java.util.function.Predicate<com.tppartdeux.edoctorat.model.professeur.Sujet> autorise) {
        List<PostulerJoinedResponse> result = postulerRepository.findAll().stream()
                .filter(p -> p.getSujet() != null && autorise.test(p.getSujet()))
                .map(postuler -> {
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
                    .sujetId(postuler.getSujet().getId())
                    .sujetPostule(sujetTitre)
                    .directeurNom(directeurNom)
                    .directeurPrenom(directeurPrenom)
                    .codirecteurNom(codirecteurNom)
                    .codirecteurPrenom(codirecteurPrenom)
                    .formationDoctorale(formationDoctorale)
                    .build();
        }).collect(Collectors.toList());

        return result;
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

    // ⚠️ CORRECTION ICI : On ajoute setSelected et setConfirmed
    public Postuler update(Long id, Postuler postulerDetails) {
        Postuler postuler = postulerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Postuler not found with id: " + id));

        postuler.setPathFile(postulerDetails.getPathFile());
        postuler.setCandidat(postulerDetails.getCandidat());
        postuler.setSujet(postulerDetails.getSujet());
        postuler.setSelected(postulerDetails.getSelected());   // <-- AJOUTÉ
        postuler.setConfirmed(postulerDetails.getConfirmed()); // <-- AJOUTÉ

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