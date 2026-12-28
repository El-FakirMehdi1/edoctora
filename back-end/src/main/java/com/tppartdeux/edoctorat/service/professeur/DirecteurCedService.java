package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.ced.CandidatCedResponse;
import com.tppartdeux.edoctorat.dto.ced.InscritCedResponse;
import com.tppartdeux.edoctorat.dto.ced.ResultatCedResponse;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;

import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.professeur.DirecteurCedRepository;
import com.tppartdeux.edoctorat.service.DtoMapperService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class DirecteurCedService {

    private final DirecteurCedRepository directeurCedRepository;
    private final DtoMapperService dtoMapper;

    // Constructeur

    public DirecteurCedService(
            DirecteurCedRepository directeurCedRepository,
            DtoMapperService dtoMapper) {

        this.directeurCedRepository = directeurCedRepository;
        this.dtoMapper = dtoMapper;
    }

    // Récupérer l'identifiant du CED du directeur connecté

    private Long getCedIdConnecte() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new AccessDeniedException(
                    "Utilisateur non authentifié"
            );
        }

        String email = authentication.getName();

        return directeurCedRepository
                .findCedIdByDirecteurEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Aucun CED associé à ce directeur"
                        )
                );
    }

    // 1. Consulter les candidats

    public List<CandidatCedResponse> consulterCandidats() {

        Long cedId = getCedIdConnecte();

        return directeurCedRepository
                .findCandidatsByCedId(cedId)
                .stream()
                .map(c -> new CandidatCedResponse(
                        c.getId(),
                        c.getUser().getLastName(),
                        c.getUser().getFirstName(),
                        c.getUser().getEmail()
                ))
                .toList();
    }

    // 2. Consulter les sujets

    public List<SujetResponse> consulterSujets() {

        Long cedId = getCedIdConnecte();

        return directeurCedRepository
                .findSujetsByCedId(cedId)
                .stream()
                .map(dtoMapper::toSujetResponse)
                .toList();
    }

    // 3. Consulter les résultats

    public List<ResultatCedResponse> consulterResultats() {

        Long cedId = getCedIdConnecte();

        return directeurCedRepository
                .findResultatsByCedId(cedId)
                .stream()
                .filter(e -> e.valideLabo())
                .map(e -> new ResultatCedResponse(
                        e.getCandidat().getId(),
                        e.getCandidat().getUser().getLastName(),
                        e.getCandidat().getUser().getFirstName(),
                        e.getSujet().getTitre(),
                        e.getNoteDossier(),
                        e.getNoteEntretien(),
                        e.getDecision(),
                        e.getPublier(),
                        e.getValider()
                ))
                .toList();
    }

    // 4. Consulter les inscrits

    public List<InscritCedResponse> consulterInscrits() {

        Long cedId = getCedIdConnecte();

        return directeurCedRepository
                .findInscritsValidesByCedId(cedId)
                .stream()
                .map(i -> new InscritCedResponse(
                        i.getId(),
                        i.getCandidat().getUser().getLastName(),
                        i.getCandidat().getUser().getFirstName(),
                        i.getSujet().getTitre(),
                        getNomLaboratoire(i.getSujet()),
                        i.getSujet().getId(),
                        i.getSujet()
                                .getFormationDoctorale()
                                .getTitre()
                ))
                .toList();
    }

    // 5. Télécharger le rapport d'inscription

    public byte[] telechargerRapportInscription() {

        List<InscritCedResponse> inscrits =
                consulterInscrits();

        StringBuilder rapport = new StringBuilder();
        rapport.append("Centre doctoral;") .append(csv(directeurCedRepository.nomCentre(getCedIdConnecte()))).append("\n");
        rapport.append("Date de generation;").append(java.time.LocalDate.now()).append("\n");
        rapport.append("Inscriptions validees;").append(inscrits.size()).append("\n\n");

        rapport.append(
                "Nom;Prenom;Sujet;Laboratoire;Formation doctorale\n"
        );

        for (InscritCedResponse inscrit : inscrits) {

            rapport.append(csv(inscrit.nom())).append(";")
                    .append(csv(inscrit.prenom())).append(";")
                    .append(csv(inscrit.sujet())).append(";")
                    .append(csv(inscrit.laboratoire())).append(";")
                    .append(csv(inscrit.formationDoctorale()))
                    .append("\n");
        }

        rapport.append("\nFormation;Nombre\n");
        inscrits.stream().collect(java.util.stream.Collectors.groupingBy(
                i -> java.util.Objects.toString(i.formationDoctorale(), "-"), java.util.TreeMap::new,
                java.util.stream.Collectors.counting()))
                .forEach((formation, total) -> rapport.append(csv(formation)).append(";").append(total).append("\n"));
        return rapport.toString()
                .getBytes(StandardCharsets.UTF_8);
    }

    // Méthode utilitaire : récupérer le nom du laboratoire

    private String getNomLaboratoire(Sujet sujet) {

        if (sujet.getProfesseur() == null
                || sujet.getProfesseur().getLabo() == null) {

            return "";
        }

        return sujet.getProfesseur()
                .getLabo()
                .getNomLaboratoire();
    }

    // Méthode utilitaire : sécuriser les valeurs CSV

    private String csv(String valeur) {

        if (valeur == null) {
            return "\"\"";
        }

        String debut = valeur.stripLeading();

        if (debut.matches("(?s)^[=+\\-@＝＋－＠].*")
                || valeur.startsWith("\t")
                || valeur.startsWith("\r")
                || valeur.startsWith("\n")) {

            valeur = "'" + valeur;
        }

        return "\"" + valeur.replace("\"", "\"\"") + "\"";
    }
}