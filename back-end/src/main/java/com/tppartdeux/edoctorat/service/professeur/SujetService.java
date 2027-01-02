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
    private final com.tppartdeux.edoctorat.repository.candidat.PostulerRepository postulations;
    private final FormationDoctoraleRepository formationRepository;
    private final ProfesseurRepository professeurRepository;
    private final UserRepository userRepository;

    //CRUD Functions
    // Create
    public Sujet create(Sujet sujet) {
        return sujetRepository.save(sujet);
    }
    private void verifierEncadrement(Professeur professeur, FormationDoctorale formation, Professeur co) {
        if (professeur == null || professeur.getLabo() == null || professeur.getLabo().getCed() == null
                || formation == null || formation.getCed() == null
                || !professeur.getLabo().getCed().getId().equals(formation.getCed().getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Formation hors perimetre");
        }
        if (co != null && (co.getId().equals(professeur.getId()) || co.getLabo() == null
                || !professeur.getLabo().getId().equals(co.getLabo().getId()))) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Codirecteur hors laboratoire");
        }
    }

    public Sujet modifierBrouillon(Sujet sujet, CreateSujetRequest demande) {
        if (demande.getTitre() == null || demande.getTitre().isBlank() || demande.getTitre().length() > 255
                || demande.getFormationDoctoraleId() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Titre ou formation invalide");
        }
        var formation = formationRepository.findById(demande.getFormationDoctoraleId()).orElseThrow(() ->
                new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
        Professeur co = demande.getCoDirecteurId() == null ? null
                : professeurRepository.findById(demande.getCoDirecteurId()).orElseThrow(() ->
                    new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
        verifierEncadrement(sujet.getProfesseur(), formation, co);
        sujet.setTitre(demande.getTitre().strip());
        sujet.setDescription(demande.getDescription());
        sujet.setFormationDoctorale(formation);
        sujet.setCoDirecteur(co);
        sujet.setPublier(false);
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

        Sujet sujet = new Sujet();
        sujet.setProfesseur(professeur);
        return modifierBrouillon(sujet, request);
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
    public SujetResponse mapSujet(Sujet sujet) {
        var labo = sujet.getProfesseur() == null ? null : sujet.getProfesseur().getLabo();
        return SujetResponse.builder()
                .laboratoire(labo == null ? null : labo.getNomLaboratoire())
                .cedTitre(labo == null || labo.getCed() == null ? null : labo.getCed().getTitre())
                .dateDepot(sujet.getDateDepot())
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

        var enCommission = sujetRepository.sujetsEnCommission(professeur);
        return sujetRepository.findByProfesseur(professeur)
                .stream()
                .map(sujet -> {
                    var response = mapSujet(sujet);
                    response.setEnCommission(enCommission.contains(sujet.getId()));
                    return response;
                })
                .toList();
    }

    // Read
    public List<Sujet> findAll() {
        return sujetRepository.findAll();
    }

    public Optional<Sujet> verrouillerPourCandidature(Long id) {
        return sujetRepository.pourPublication(java.util.Set.of(id)).stream().findFirst();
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
        verifierEncadrement(sujetDetails.getProfesseur(), sujetDetails.getFormationDoctorale(), sujetDetails.getCoDirecteur());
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

    // Les deux routes Professeur partagent les mêmes règles de suppression.
    public boolean supprimerBrouillon(Long id) {
        var sujet = verrouillerPourCandidature(id).orElseThrow();
        if (!appartientAuProfesseur(id)) throw new org.springframework.security.access.AccessDeniedException("Sujet hors périmètre");
        if (Boolean.TRUE.equals(sujet.getPublier()) || !postulations.findBySujet(sujet).isEmpty()
                || sujetRepository.sujetsEnCommission(sujet.getProfesseur()).contains(id)) return false;
        sujetRepository.delete(sujet);
        sujetRepository.flush();
        return true;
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
