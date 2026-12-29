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

    // Ajouter une période

    public DirecteurPoleCalendrier create(
            DirecteurPoleCalendrier calendrier) {

        verifierCalendrier(calendrier);

        calendrier.setId(null);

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

        verifierCalendrier(calendrier);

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
                    "La date de fin ne peut pas être antérieure à la date de début"
            );
        }
    }
}