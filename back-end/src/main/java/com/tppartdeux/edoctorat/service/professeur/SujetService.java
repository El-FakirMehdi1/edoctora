package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.professeur.CreateSujetRequest;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;
import com.tppartdeux.edoctorat.dto.professeur.ProfesseurResponse;
import com.tppartdeux.edoctorat.dto.professeur.FormationDoctoraleResponse;

import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;

import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.professeur.SujetRepository;
import com.tppartdeux.edoctorat.repository.professeur.ProfesseurRepository;
import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class SujetService {

    private final SujetRepository sujetRepository;
    private final FormationDoctoraleRepository formationRepository;
    private final ProfesseurRepository professeurRepository;
    private final UserRepository userRepository;


    // =========================================
    // 1. CREER UN SUJET
    // =========================================

    public Sujet create(Sujet sujet) {

        return sujetRepository.save(sujet);
    }


    // =========================================
    // 2. PROPOSITION D'UN SUJET PAR UN PROFESSEUR
    // =========================================

    public Sujet createSujetForProfesseur(
            CreateSujetRequest request) {

        // Récupérer le professeur connecté

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        User user = userRepository.findByUsername(username);

        if (user == null) {
            throw new RuntimeException(
                    "Utilisateur introuvable"
            );
        }

        Professeur professeur =
                professeurRepository.findByUser(user)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Profil professeur introuvable"
                                )
                        );

        // Récupérer la formation doctorale

        if (request.getFormationDoctoraleId() == null) {

            throw new RuntimeException(
                    "Formation doctorale obligatoire"
            );
        }

        FormationDoctorale formation =
                formationRepository
                        .findById(
                                request.getFormationDoctoraleId()
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Formation doctorale introuvable"
                                )
                        );

        // Récupérer le co-directeur si présent

        Professeur coDirecteur = null;

        if (request.getCoDirecteurId() != null) {

            coDirecteur = professeurRepository
                    .findById(request.getCoDirecteurId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Co-directeur introuvable"
                            )
                    );
        }

        // Création du sujet non publié

        Sujet sujet = Sujet.builder()
                .titre(request.getTitre())
                .description(request.getDescription())
                .publier(false)
                .formationDoctorale(formation)
                .coDirecteur(coDirecteur)
                .professeur(professeur)
                .build();

        return sujetRepository.save(sujet);
    }


    // =========================================
    // 3. MAPPING DU PROFESSEUR
    // =========================================

    private ProfesseurResponse mapProfesseur(
            Professeur professeur) {

        if (professeur == null) {
            return null;
        }

        return ProfesseurResponse.builder()
                .id(professeur.getId())
                .nom(professeur.getUser().getLastName())
                .prenom(professeur.getUser().getFirstName())
                .build();
    }


    // =========================================
    // 4. MAPPING DE LA FORMATION DOCTORALE
    // =========================================

    private FormationDoctoraleResponse mapFormation(
            FormationDoctorale formation) {

        if (formation == null) {
            return null;
        }

        return FormationDoctoraleResponse.builder()
                .id(formation.getId())
                .titre(formation.getTitre())
                .initiale(formation.getInitiale())
                .axeDeRecherche(
                        formation.getAxeDeRecherche()
                )
                .pathImage(formation.getPathImage())
                .dateAccreditation(
                        formation.getDateAccreditation() != null
                                ? formation.getDateAccreditation()
                                .toString()
                                : null
                )
                .build();
    }


    // =========================================
    // 5. MAPPING DU SUJET
    // =========================================

    private SujetResponse mapSujet(Sujet sujet) {

        return SujetResponse.builder()
                .id(sujet.getId())
                .titre(sujet.getTitre())
                .description(sujet.getDescription())
                .publier(sujet.getPublier())
                .professeur(
                        mapProfesseur(
                                sujet.getProfesseur()
                        )
                )
                .coDirecteur(
                        mapProfesseur(
                                sujet.getCoDirecteur()
                        )
                )
                .formationDoctorale(
                        mapFormation(
                                sujet.getFormationDoctorale()
                        )
                )
                .build();
    }


    // =========================================
    // 6. CONSULTER LES SUJETS DU PROFESSEUR
    // =========================================

    public List<SujetResponse> findAllForProfesseur() {

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        User user = userRepository.findByUsername(username);

        if (user == null) {

            throw new RuntimeException(
                    "Utilisateur introuvable"
            );
        }

        Professeur professeur =
                professeurRepository.findByUser(user)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Profil professeur introuvable"
                                )
                        );

        return sujetRepository.findByProfesseur(professeur)
                .stream()
                .map(this::mapSujet)
                .toList();
    }


    // =========================================
    // 7. CONSULTER LES SUJETS
    // =========================================

    public List<Sujet> findAll() {

        return sujetRepository.findAll();
    }


    public Optional<Sujet> findById(Long id) {

        return sujetRepository.findById(id);
    }


    public List<Sujet> findByProfesseur(
            Professeur professeur) {

        return sujetRepository.findByProfesseur(professeur);
    }


    public List<Sujet> findByFormationDoctorale(
            FormationDoctorale formationDoctorale) {

        return sujetRepository.findByFormationDoctorale(
                formationDoctorale
        );
    }


    public List<Sujet> findByPublier(Boolean publier) {

        return sujetRepository.findByPublier(publier);
    }


    public List<Sujet> findByCoDirecteur(
            Professeur coDirecteur) {

        return sujetRepository.findByCoDirecteur(coDirecteur);
    }


    // =========================================
    // 8. MODIFIER UN SUJET
    // =========================================

    public Sujet update(
            Long id,
            Sujet sujetDetails) {

        Sujet sujet = sujetRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Sujet not found with id: " + id
                        )
                );

        sujet.setTitre(sujetDetails.getTitre());

        sujet.setDescription(
                sujetDetails.getDescription()
        );

        sujet.setPublier(sujetDetails.getPublier());

        sujet.setCoDirecteur(
                sujetDetails.getCoDirecteur()
        );

        sujet.setFormationDoctorale(
                sujetDetails.getFormationDoctorale()
        );

        sujet.setProfesseur(
                sujetDetails.getProfesseur()
        );

        return sujetRepository.save(sujet);
    }


    // =========================================
    // 9. DIRECTEUR DE POLE :
    // PUBLIER OU DEPUBLIER UN SUJET
    // NOUVELLE FONCTIONNALITE
    // =========================================

    public Sujet changerPublication(
            Long id,
            boolean publier) {

        Sujet sujet = sujetRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Sujet introuvable avec l'identifiant : "
                                        + id
                        )
                );

        // Modifier uniquement le statut de publication

        sujet.setPublier(publier);

        return sujetRepository.save(sujet);
    }


    // =========================================
    // 10. SUPPRIMER UN SUJET
    // =========================================

    public void delete(Long id) {

        if (!sujetRepository.existsById(id)) {

            throw new RuntimeException(
                    "Sujet not found with id: " + id
            );
        }

        sujetRepository.deleteById(id);
    }


    public void deleteAll() {

        sujetRepository.deleteAll();
    }


    public long count() {

        return sujetRepository.count();
    }
}