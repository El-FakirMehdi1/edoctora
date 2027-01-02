package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.candidat.Pays;
import com.tppartdeux.edoctorat.repository.candidat.PaysRepository;
import com.tppartdeux.edoctorat.dto.candidat.CandidatInfoRequest;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class CandidatService {

    @Autowired
    private final CandidatRepository candidatRepository;

    private final PaysRepository paysRepository;

    public Candidat updateInfos(Long id, CandidatInfoRequest infos) {
        Candidat candidat = candidatRepository.verrouiller(id).orElseThrow();
        if (infos.getCne() != null && !infos.getCne().equals(candidat.getCne())
                && candidatRepository.existsByCne(infos.getCne())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.CONFLICT, "CNE déjà utilisé.");
        }
        if (infos.getCne() != null) candidat.setCne(infos.getCne());
        if (infos.getCin() != null) candidat.setCin(infos.getCin());
        if (infos.getAdresse() != null) candidat.setAdresse(infos.getAdresse());
        if (infos.getVille() != null) candidat.setVille(infos.getVille());
        if (infos.getTelCandidat() != null) candidat.setTelCandidat(infos.getTelCandidat());
        if (infos.getSexe() != null) candidat.setSexe(infos.getSexe());
        if (infos.getNomCandidatAr() != null) candidat.setNomCandidatAr(infos.getNomCandidatAr());
        if (infos.getPrenomCandidatAr() != null) candidat.setPrenomCandidatAr(infos.getPrenomCandidatAr());
        if (infos.getVilleDeNaissance() != null) candidat.setVilleDeNaissance(infos.getVilleDeNaissance());
        if (infos.getVilleDeNaissanceAr() != null) candidat.setVilleDeNaissanceAr(infos.getVilleDeNaissanceAr());
        if (infos.getDateDeNaissance() != null) candidat.setDateDeNaissance(infos.getDateDeNaissance());
        if (infos.getFonctionnaire() != null) candidat.setFonctionaire("oui".equals(infos.getFonctionnaire()));
        if (infos.getPays() != null) candidat.setPays(findOrCreatePays(infos.getPays()));
        if (infos.getNom() != null && !infos.getNom().isBlank()) candidat.getUser().setLastName(infos.getNom());
        if (infos.getPrenom() != null && !infos.getPrenom().isBlank()) candidat.getUser().setFirstName(infos.getPrenom());
        return candidatRepository.save(candidat);
    }

    private Pays findOrCreatePays(String nom) {
        return paysRepository.findByNom(nom)
                .orElseGet(() -> paysRepository.save(Pays.builder().nom(nom).build()));
    }

    //CRUD Functions
    // Create
    public Candidat create(Candidat candidat) {
        return candidatRepository.save(candidat);
    }

    // Read
    public List<Candidat> findAll() {
        return candidatRepository.findAll();
    }

    public Optional<Candidat> findById(Long id) {
        return candidatRepository.findById(id);
    }

    public Optional<Candidat> findByCin(String cin) {
        return candidatRepository.findByCin(cin);
    }

    public Optional<Candidat> findByCne(String cne) {
        return candidatRepository.findByCneWithUserAndPays(cne);
    }

    public Optional<Candidat> findByUser(User user) {
        return candidatRepository.findByUser(user);
    }

    public List<Candidat> findByEtatDossier(Integer etatDossier) {
        return candidatRepository.findByEtatDossier(etatDossier);
    }

    public boolean existsByCin(String cin) {
        return candidatRepository.existsByCin(cin);
    }

    public boolean existsByCne(String cne) {
        return candidatRepository.existsByCne(cne);
    }

    // Update
    public Candidat update(Long id, Candidat candidatDetails) {
        Candidat candidat = candidatRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Candidat not found with id: " + id));
        
        candidat.setCne(candidatDetails.getCne());
        candidat.setCin(candidatDetails.getCin());
        candidat.setNomCandidatAr(candidatDetails.getNomCandidatAr());
        candidat.setPrenomCandidatAr(candidatDetails.getPrenomCandidatAr());
        candidat.setAdresse(candidatDetails.getAdresse());
        candidat.setAdresseAr(candidatDetails.getAdresseAr());
        candidat.setSexe(candidatDetails.getSexe());
        candidat.setVilleDeNaissance(candidatDetails.getVilleDeNaissance());
        candidat.setVilleDeNaissanceAr(candidatDetails.getVilleDeNaissanceAr());
        candidat.setVille(candidatDetails.getVille());
        candidat.setDateDeNaissance(candidatDetails.getDateDeNaissance());
        candidat.setTypeDeHandiCape(candidatDetails.getTypeDeHandiCape());
        candidat.setAcademie(candidatDetails.getAcademie());
        candidat.setTelCandidat(candidatDetails.getTelCandidat());
        candidat.setPathCv(candidatDetails.getPathCv());
        candidat.setPathPhoto(candidatDetails.getPathPhoto());
        candidat.setEtatDossier(candidatDetails.getEtatDossier());
        candidat.setSituationFamiliale(candidatDetails.getSituationFamiliale());
        candidat.setPays(candidatDetails.getPays());
        candidat.setUser(candidatDetails.getUser());
        candidat.setFonctionaire(candidatDetails.getFonctionaire());
        
        return candidatRepository.save(candidat);
    }

    // Delete
    public void delete(Long id) {
        if (!candidatRepository.existsById(id)) {
            throw new RuntimeException("Candidat not found with id: " + id);
        }
        candidatRepository.deleteById(id);
    }

    public void deleteAll() {
        candidatRepository.deleteAll();
    }

    public long count() {
        return candidatRepository.count();
    }
}
