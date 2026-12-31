package com.tppartdeux.edoctorat.service.candidat;

import com.tppartdeux.edoctorat.dto.candidat.DiplomeRequest;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.candidat.Candidat;
import com.tppartdeux.edoctorat.model.candidat.Diplome;
import com.tppartdeux.edoctorat.repository.candidat.CandidatRepository;
import com.tppartdeux.edoctorat.repository.candidat.DiplomeRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.tppartdeux.edoctorat.security.JwtTokenService;
import com.tppartdeux.edoctorat.service.auth.UserService;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class DiplomeService {

    @Autowired
    private final DiplomeRepository diplomeRepository;
    private final CandidatRepository candidatRepository;
    private final UserService userService;
    private final JwtTokenService jwtTokenService;

    //CRUD Functions
    // Create
    public Diplome create(Diplome diplome) {
        return diplomeRepository.save(diplome);
    }

    // Read
    public List<Diplome> findAll() {
        return diplomeRepository.findAll();
    }

    public Optional<Diplome> findById(Long id) {
        return diplomeRepository.findById(id);
    }

    public List<Diplome> findByCandidat(Candidat candidat) {
        return diplomeRepository.findByCandidat(candidat);
    }

    /** Les deux parcours proposés par le formulaire de candidature. */
    public boolean parcoursComplet(Candidat candidat) {
        var types = findByCandidat(candidat).stream()
                .map(Diplome::getType)
                .collect(java.util.stream.Collectors.toSet());
        return types.contains("BAC") && (types.contains("INGENIEUR")
                || types.containsAll(java.util.Set.of("BAC+2", "LICENCE", "MASTER")));
    }

    public List<Diplome> findByCurrentCandidat(String token) {
        return diplomeRepository.findByCandidat(getCurrentCandidat(token));
    }

    public Diplome findOwnedByCurrentCandidat(String token, Long diplomeId) {
        Candidat candidat = getCurrentCandidat(token);
        return diplomeRepository.findByIdAndCandidat(diplomeId, candidat)
                .orElseThrow(() -> new NoSuchElementException("Diplome not found"));
    }

    public Diplome createForCurrentCandidat(String token, DiplomeRequest request) {
        Diplome diplome = createDiplome(request);
        diplome.setCandidat(getCurrentCandidat(token));
        return diplomeRepository.save(diplome);
    }

    public Diplome updateForCurrentCandidat(String token, Long diplomeId, DiplomeRequest request) {
        Diplome diplome = findOwnedByCurrentCandidat(token, diplomeId);
        applyRequest(diplome, request);
        return diplomeRepository.save(diplome);
    }

    public void deleteForCurrentCandidat(String token, Long diplomeId) {
        Diplome diplome = findOwnedByCurrentCandidat(token, diplomeId);
        diplomeRepository.delete(diplome);
    }

    public List<Diplome> findByType(String type) {
        return diplomeRepository.findByType(type);
    }

    public List<Diplome> findByPays(String pays) {
        return diplomeRepository.findByPays(pays);
    }

    // Update
    public Diplome update(Long id, Diplome diplomeDetails) {
        Diplome diplome = diplomeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Diplome not found with id: " + id));

        diplome.setIntitule(diplomeDetails.getIntitule());
        diplome.setType(diplomeDetails.getType());
        diplome.setDateCommission(diplomeDetails.getDateCommission());
        diplome.setMention(diplomeDetails.getMention());
        diplome.setPays(diplomeDetails.getPays());
        diplome.setEtablissement(diplomeDetails.getEtablissement());
        diplome.setSpecialite(diplomeDetails.getSpecialite());
        diplome.setVille(diplomeDetails.getVille());
        diplome.setProvince(diplomeDetails.getProvince());
        diplome.setMoyenGenerale(diplomeDetails.getMoyenGenerale());
        diplome.setCandidat(diplomeDetails.getCandidat());

        return diplomeRepository.save(diplome);
    }

    // Delete
    public void delete(Long id) {
        if (!diplomeRepository.existsById(id)) {
            throw new RuntimeException("Diplome not found with id: " + id);
        }
        diplomeRepository.deleteById(id);
    }

    public void deleteAll() {
        diplomeRepository.deleteAll();
    }

    public long count() {
        return diplomeRepository.count();
    }

    private Candidat getCurrentCandidat(String token) {
        String username = jwtTokenService.getUsernameFromToken(token);
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        return candidatRepository.findByUser(user)
                .orElseThrow(() -> new NoSuchElementException("Candidat profile not found"));
    }

    private Diplome createDiplome(DiplomeRequest request) {
        Diplome diplome = new Diplome();
        applyRequest(diplome, request);
        return diplome;
    }

    private void applyRequest(Diplome diplome, DiplomeRequest request) {
        diplome.setIntitule(request.getIntitule());
        diplome.setType(request.getType());
        diplome.setDateCommission(request.getDateCommission());
        diplome.setMention(request.getMention());
        diplome.setPays(request.getPays());
        diplome.setEtablissement(request.getEtablissement());
        diplome.setSpecialite(request.getSpecialite());
        diplome.setVille(request.getVille());
        diplome.setProvince(request.getProvince());
        diplome.setMoyenGenerale(request.getMoyenGenerale());
    }
}