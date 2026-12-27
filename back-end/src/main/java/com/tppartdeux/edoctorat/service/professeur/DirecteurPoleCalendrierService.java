package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.repository.professeur.DirecteurPoleCalendrierRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class DirecteurPoleCalendrierService {

    private final DirecteurPoleCalendrierRepository
            directeurPoleCalendrierRepository;

    private static final java.util.Map<String, List<String>> APRES = java.util.Map.ofEntries(
            java.util.Map.entry("SUJETS", List.of("PROPOSITION")),
            java.util.Map.entry("CANDIDATURES", List.of("SUJETS")),
            java.util.Map.entry("CONVOCATIONS", List.of("CANDIDATURES")),
            java.util.Map.entry("ENTRETIENS", List.of("CONVOCATIONS")),
            java.util.Map.entry("NOTES", List.of("CANDIDATURES","CONVOCATIONS")),
            java.util.Map.entry("LP", List.of("NOTES","ENTRETIENS")),
            java.util.Map.entry("LA", List.of("NOTES","ENTRETIENS")),
            java.util.Map.entry("CHOIX", List.of("LP")),
            java.util.Map.entry("DEPOT", List.of("LP")),
            java.util.Map.entry("INSCRIPTION", List.of("LP","CHOIX")));

    public void diffuser() {
        var lignes = findAll().stream().filter(p -> reconnue(p.getAction())).toList();
        if (lignes.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Calendrier vide");
        if (lignes.stream().anyMatch(p -> "MODIFICATION".equals(p.getAction()))
                && lignes.stream().noneMatch(p -> "CANDIDATURES".equals(p.getAction())))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Définissez la fenêtre de candidature avant diffusion");
        lignes.forEach(this::verifierCalendrier);
        lignes.forEach(p -> p.setDiffuse(true));
    }

    private boolean reconnue(String code) {
        return java.util.Arrays.stream(PeriodesAdmission.Etape.values()).anyMatch(e -> e.name().equals(code));
    }

    private void verifierOrdre(DirecteurPoleCalendrier p) {
        if (!reconnue(p.getAction()) || p.getHeureDebut() == null || p.getHeureFin() == null
                || !p.debut().isBefore(p.fin())
                || DirecteurPoleCalendrier.ZONE.getRules().getValidOffsets(p.getDateDebut().atTime(p.getHeureDebut())).size()!=1
                || DirecteurPoleCalendrier.ZONE.getRules().getValidOffsets(p.getDateFin().atTime(p.getHeureFin())).size()!=1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code ou horaires invalides, ambigus ou absents");
        for (var autre : findAll()) {
            if (java.util.Objects.equals(autre.getId(), p.getId())) continue;
            String a = autre.getAction(), b = p.getAction();
            if (a.equals(b)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Période déjà renseignée : " + a);
            if (APRES.getOrDefault(b,List.of()).contains(a) && p.debut().isBefore(autre.fin())
                    || APRES.getOrDefault(a,List.of()).contains(b) && autre.debut().isBefore(p.fin()))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Chevauchement interdit : " + a + " / " + b);
            if (a.equals("MODIFICATION") && b.equals("CANDIDATURES") || b.equals("MODIFICATION") && a.equals("CANDIDATURES")) {
                var modif = a.equals("MODIFICATION") ? autre : p;
                var depot = a.equals("MODIFICATION") ? p : autre;
                if (modif.debut().isBefore(depot.debut()) || modif.fin().isAfter(depot.fin()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Modification hors candidatures");
            }
        }
    }

    // Ajouter une période

    public DirecteurPoleCalendrier create(
            DirecteurPoleCalendrier calendrier) {

        calendrier.setId(null);
        verifierCalendrier(calendrier);
        calendrier.setDiffuse(false);

        return directeurPoleCalendrierRepository.save(calendrier);
    }

    // Consulter toutes les périodes

    @Transactional(readOnly = true)
    public List<DirecteurPoleCalendrier> findAll() {

        return directeurPoleCalendrierRepository.findAll();
    }

    // Rechercher par ID

    @Transactional(readOnly = true)
    public Optional<DirecteurPoleCalendrier> findById(Integer id) {

        return directeurPoleCalendrierRepository.findById(id);
    }

    // Rechercher par destinataire

    @Transactional(readOnly = true)
    public List<DirecteurPoleCalendrier> findByPour(String pour) {

        return directeurPoleCalendrierRepository.findByPour(pour);
    }

    // Rechercher par date de début

    @Transactional(readOnly = true)
    public List<DirecteurPoleCalendrier> findByDateDebutBetween(
            LocalDate startDate,
            LocalDate endDate) {

        return directeurPoleCalendrierRepository
                .findByDateDebutBetween(startDate, endDate);
    }

    // Rechercher par date de fin

    @Transactional(readOnly = true)
    public List<DirecteurPoleCalendrier> findByDateFinBetween(
            LocalDate startDate,
            LocalDate endDate) {

        return directeurPoleCalendrierRepository
                .findByDateFinBetween(startDate, endDate);
    }

    // Modifier une période

    public DirecteurPoleCalendrier update(
            Integer id,
            DirecteurPoleCalendrier calendrier) {

        DirecteurPoleCalendrier ancien =
                directeurPoleCalendrierRepository.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Calendrier introuvable : " + id
                                ));

        calendrier.setId(id);
        verifierCalendrier(calendrier);

        ancien.setHeureDebut(calendrier.getHeureDebut());
        ancien.setHeureFin(calendrier.getHeureFin());
        ancien.setDiffuse(false);
        ancien.setAction(calendrier.getAction());
        ancien.setDateDebut(calendrier.getDateDebut());
        ancien.setDateFin(calendrier.getDateFin());
        ancien.setPour(calendrier.getPour());

        return directeurPoleCalendrierRepository.save(ancien);
    }

    // Supprimer une période

    public void delete(Integer id) {

        if (!directeurPoleCalendrierRepository.existsById(id)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Calendrier introuvable : " + id
            );
        }

        directeurPoleCalendrierRepository.deleteById(id);
    }

    // Méthodes existantes conservées

    public void deleteAll() {

        directeurPoleCalendrierRepository.deleteAll();
    }

    @Transactional(readOnly = true)
    public long count() {

        return directeurPoleCalendrierRepository.count();
    }

    // Validation des données

    private void verifierCalendrier(
            DirecteurPoleCalendrier calendrier) {

        if (calendrier == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les données du calendrier sont obligatoires"
            );
        }

        if (calendrier.getAction() == null
                || calendrier.getAction().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "L'action est obligatoire"
            );
        }

        if (calendrier.getAction().length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "L'action ne doit pas dépasser 500 caractères"
            );
        }

        if (calendrier.getPour() == null
                || calendrier.getPour().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le destinataire est obligatoire"
            );
        }

        if (calendrier.getPour().length() > 50) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le destinataire ne doit pas dépasser 50 caractères"
            );
        }

        if (calendrier.getDateDebut() == null
                || calendrier.getDateFin() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les dates sont obligatoires"
            );
        }

        if (calendrier.getDateDebut()
                .isAfter(calendrier.getDateFin())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La date de début ne peut pas dépasser la date de fin"
            );
        }
        verifierOrdre(calendrier);
    }
}
