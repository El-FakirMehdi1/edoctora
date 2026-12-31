package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.Commission;
import com.tppartdeux.edoctorat.model.professeur.Laboratoire;
import com.tppartdeux.edoctorat.model.professeur.StatutCommission;
import com.tppartdeux.edoctorat.repository.professeur.CommissionRepository;
import lombok.RequiredArgsConstructor;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.repository.professeur.CommissionProfesseurRepository;
import com.tppartdeux.edoctorat.model.professeur.CommissionProfesseurs;
import com.tppartdeux.edoctorat.model.professeur.Professeur;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class CommissionService {

    @Autowired
    private final CommissionRepository commissionRepository;
    private final CommissionProfesseurRepository commissionProfesseurRepository;

    public List<Sujet> sujets(Commission commission, List<Examiner> examens) {
        var sujets = new java.util.LinkedHashMap<Long, Sujet>();
        commission.getSujets().forEach(s -> sujets.put(s.getId(), s));
        examens.stream().map(Examiner::getSujet).filter(java.util.Objects::nonNull)
                .forEach(s -> sujets.putIfAbsent(s.getId(), s));
        return List.copyOf(sujets.values());
    }

    //CRUD Functions
    // Create
    public Commission create(Commission commission) {
        return commissionRepository.save(commission);
    }

    // Read
    public List<Commission> findAll() {
        return commissionRepository.findAll();
    }

    public Optional<Commission> findById(Long id) {
        return commissionRepository.findById(id);
    }

    public List<Commission> findByLabo(Laboratoire labo) {
        return commissionRepository.findByLabo(labo);
    }

    public List<Commission> findByDateCommission(LocalDate dateCommission) {
        return commissionRepository.findByDateCommission(dateCommission);
    }

    public List<Commission> findByDateCommissionBetween(LocalDate startDate, LocalDate endDate) {
        return commissionRepository.findByDateCommissionBetween(startDate, endDate);
    }

    // Update
    public Commission update(Long id, Commission commissionDetails) {
        Commission commission = commissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Commission not found with id: " + id));
        
        commission.setDateCommission(commissionDetails.getDateCommission());
        commission.setLieu(commissionDetails.getLieu());
        commission.setHeure(commissionDetails.getHeure());

        
        return commissionRepository.save(commission);
    }

    // Delete
    public void delete(Long id) {
        if (!commissionRepository.existsById(id)) {
            throw new RuntimeException("Commission not found with id: " + id);
        }
        Commission commission = commissionRepository.findById(id).orElseThrow();
        commissionProfesseurRepository.deleteAll(commissionProfesseurRepository.findByCommission(commission));
        commissionProfesseurRepository.flush();
        commissionRepository.delete(commission);
    }

    public void deleteAll() {
        commissionRepository.deleteAll();
    }

    public long count() {
        return commissionRepository.count();
    }

    public List<Commission> findByProfesseur(Professeur professeur) {

        return commissionProfesseurRepository.findByProfesseur(professeur)
                .stream()
                .map(CommissionProfesseurs::getCommission)
                .distinct()
                .toList();
    }

    public Optional<Commission> verrouiller(Long id) {
        return commissionRepository.verrouiller(id);
    }

    public Commission valider(Long id, Long directeurId) {

        Commission commission = commissionRepository.verrouiller(id).orElseThrow();

        Laboratoire labo = commission.getLabo();
        if (directeurId == null || labo == null || labo.getDirecteur() == null
                || !directeurId.equals(labo.getDirecteur().getId())) {
            throw new SecurityException("Acces refuse");
        }
        if (commission.getStatut() == StatutCommission.VALIDEE) return commission;
        if (commission.getStatut() != StatutCommission.EN_ATTENTE) {
            throw new RuntimeException(
                    "Cette commission n'est pas en attente");
        }

        commission.setStatut(StatutCommission.VALIDEE);

        return commissionRepository.save(commission);
    }

}
