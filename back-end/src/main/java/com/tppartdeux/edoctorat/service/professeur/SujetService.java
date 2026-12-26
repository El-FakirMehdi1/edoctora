package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;
import com.tppartdeux.edoctorat.repository.professeur.SujetRepository;
import lombok.RequiredArgsConstructor;

import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.dto.professeur.CreateSujetRequest;

import com.tppartdeux.edoctorat.dto.professeur.CreateSujetRequest;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;
import com.tppartdeux.edoctorat.model.professeur.Professeur;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.auth.User;

import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;
import com.tppartdeux.edoctorat.repository.professeur.ProfesseurRepository;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.dto.professeur.SujetResponse;
import com.tppartdeux.edoctorat.dto.professeur.ProfesseurResponse;
import com.tppartdeux.edoctorat.dto.professeur.FormationDoctoraleResponse;

import org.springframework.security.core.context.SecurityContextHolder;

import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.professeur.ProfesseurRepository;
import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    //CRUD Functions
    // Create
    public Sujet create(Sujet sujet) {
        return sujetRepository.save(sujet);
    }
    public Sujet createSujetForProfesseur(CreateSujetRequest request) {

        // 1. Récupérer le username de l'utilisateur connecté
        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        // 2. Récupérer User depuis la base de données
        User user = userRepository.findByUsername(username);

        if (user == null) {
            throw new RuntimeException("Utilisateur introuvable");
        }

        // 3. Récupérer le profil Professeur
        Professeur professeur = professeurRepository.findByUser(user)
                .orElseThrow(() ->
                        new RuntimeException("Profil professeur introuvable"));

        // 4. Récupérer la Formation Doctorale avec son ID
        if (request.getFormationDoctoraleId() == null) {
            throw new RuntimeException("Formation doctorale obligatoire");
        }

        FormationDoctorale formation = formationRepository
                .findById(request.getFormationDoctoraleId())
                .orElseThrow(() ->
                        new RuntimeException("Formation doctorale introuvable"));

        // 5. Récupérer le Co-directeur (optionnel)
        Professeur coDirecteur = null;

        if (request.getCoDirecteurId() != null) {
            coDirecteur = professeurRepository
                    .findById(request.getCoDirecteurId())
                    .orElseThrow(() ->
                            new RuntimeException("Co-directeur introuvable"));
        }

        // 6. Créer le Sujet
        Sujet sujet = Sujet.builder()
                .titre(request.getTitre())
                .description(request.getDescription())
                .publier(false)
                .formationDoctorale(formation)
                .coDirecteur(coDirecteur)
                .professeur(professeur)
                .build();

        // 7. Enregistrer dans la base de données
        return sujetRepository.save(sujet);
    }
    private ProfesseurResponse mapProfesseur(Professeur professeur) {
        if (professeur == null) {
            return null;
        }

        return ProfesseurResponse.builder()
                .id(professeur.getId())
                .nom(professeur.getUser().getLastName())
                .prenom(professeur.getUser().getFirstName())
                .build();
    }
    private FormationDoctoraleResponse mapFormation(FormationDoctorale formation) {
        if (formation == null) {
            return null;
        }

        return FormationDoctoraleResponse.builder()
                .id(formation.getId())
                .titre(formation.getTitre())
                .initiale(formation.getInitiale())
                .axeDeRecherche(formation.getAxeDeRecherche())
                .pathImage(formation.getPathImage())
                .dateAccreditation(
                        formation.getDateAccreditation() != null
                                ? formation.getDateAccreditation().toString()
                                : null
                )
                .build();
    }
    private SujetResponse mapSujet(Sujet sujet) {
        return SujetResponse.builder()
                .id(sujet.getId())
                .titre(sujet.getTitre())
                .description(sujet.getDescription())
                .publier(sujet.getPublier())
                .professeur(mapProfesseur(sujet.getProfesseur()))
                .coDirecteur(mapProfesseur(sujet.getCoDirecteur()))
                .formationDoctorale(mapFormation(sujet.getFormationDoctorale()))
                .build();
    }
    public List<SujetResponse> findAllForProfesseur() {

        String username = SecurityContextHolder
                .getContext()
                .getAuthentication()
                .getName();

        User user = userRepository.findByUsername(username);

        if (user == null) {
            throw new RuntimeException("Utilisateur introuvable");
        }

        Professeur professeur = professeurRepository.findByUser(user)
                .orElseThrow(() ->
                        new RuntimeException("Profil professeur introuvable"));

        return sujetRepository.findByProfesseur(professeur)
                .stream()
                .map(this::mapSujet)
                .toList();
    }

    // Read
    public List<Sujet> findAll() {
        return sujetRepository.findAll();
    }

    public Optional<Sujet> findById(Long id) {
        return sujetRepository.findById(id);
    }

    public List<Sujet> findByProfesseur(Professeur professeur) {
        return sujetRepository.findByProfesseur(professeur);
    }

    public List<Sujet> findByFormationDoctorale(FormationDoctorale formationDoctorale) {
        return sujetRepository.findByFormationDoctorale(formationDoctorale);
    }

    public List<Sujet> findByPublier(Boolean publier) {
        return sujetRepository.findByPublier(publier);
    }

    public List<Sujet> findByCoDirecteur(Professeur coDirecteur) {
        return sujetRepository.findByCoDirecteur(coDirecteur);
    }

    // Update
    public boolean appartientAuProfesseur(Long id) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username);
        if (user == null) return false;
        return professeurRepository.findByUser(user)
                .flatMap(p -> sujetRepository.findById(id)
                        .map(s -> s.getProfesseur() != null && p.getId().equals(s.getProfesseur().getId())))
                .orElse(false);
    }

    public Sujet update(Long id, Sujet sujetDetails) {
        Sujet sujet = sujetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Sujet not found with id: " + id));
        
        sujet.setTitre(sujetDetails.getTitre());
        sujet.setDescription(sujetDetails.getDescription());
        sujet.setPublier(sujetDetails.getPublier());
        sujet.setCoDirecteur(sujetDetails.getCoDirecteur());
        sujet.setFormationDoctorale(sujetDetails.getFormationDoctorale());
        sujet.setProfesseur(sujetDetails.getProfesseur());
        
        return sujetRepository.save(sujet);
    }

    // Delete
    public void delete(Long id) {
        if (!sujetRepository.existsById(id)) {
            throw new RuntimeException("Sujet not found with id: " + id);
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
