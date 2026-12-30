package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.candidat.CandidatInfoRequest;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Pays;
import com.tppartdeux.edoctorat.repository.auth.UserRepository;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;
import com.tppartdeux.edoctorat.repository.candidat.PaysRepository;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.auth.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Autowired;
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
public class CandidatService {

    @Autowired
    private final CandidatRepository candidatRepository;
    private final UserRepository userRepository;
    private final PaysRepository paysRepository;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;

    // --- CANDIDAT CONNECTE ---

    private User getCurrentUser(String token) {
        return userService.findByUsername(jwtTokenService.getUsernameFromToken(token))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
    }

    // Vide si l'utilisateur n'a pas encore de profil candidat
    public Optional<Candidat> findCurrentCandidat(String token) {
        return candidatRepository.findByUser(getCurrentUser(token));
    }

    public Candidat getCurrentCandidat(String token) {
        return findCurrentCandidat(token)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil candidat introuvable."));
    }

    // Première connexion : on crée un profil vide, que le candidat complétera
    public Candidat getOrCreateCurrentCandidat(String token) {
        User user = getCurrentUser(token);
        return candidatRepository.findByUser(user).orElseGet(() -> candidatRepository.save(Candidat.builder()
                .user(user).cne("").cin("").villeDeNaissance("").ville("")
                .dateDeNaissance(LocalDate.of(2000, 1, 1))
                .pays(findOrCreatePays("Maroc")).fonctionaire(false).etatDossier(0).build()));
    }

    // pathPhoto et pathCv ne se changent que par l'envoi d'un fichier (CandidatFileService)
    public Candidat updateInfos(String token, CandidatInfoRequest infos) {
        Candidat candidat = getCurrentCandidat(token);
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
        updateNom(candidat.getUser(), infos.getNom(), infos.getPrenom());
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

    // Le nom et le prénom sont dans la table auth_user, pas dans candidat_candidat
    public void updateNom(User user, String nom, String prenom) {
        if (nom != null && !nom.isBlank()) user.setLastName(nom);
        if (prenom != null && !prenom.isBlank()) user.setFirstName(prenom);
        userRepository.save(user);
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
