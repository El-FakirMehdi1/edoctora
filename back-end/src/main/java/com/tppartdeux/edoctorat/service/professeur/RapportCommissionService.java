package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.professeur.RapportCommissionResponse;
import com.tppartdeux.edoctorat.model.professeur.Commission;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.repository.professeur.CommissionRepository;
import com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RapportCommissionService {

    private final CommissionRepository commissionRepository;

    private final ExaminerRepository examinerRepository;

    // 1. Consulter les rapports de toutes les commissions

    public List<RapportCommissionResponse> getAllRapports() {

        Map<Long, List<Examiner>> resultatsParCommission =
                examinerRepository.findAll()
                        .stream()
                .filter(Examiner::visibleAuPole)
                        .collect(Collectors.groupingBy(
                                examiner ->
                                        examiner.getCommission().getId()
                        ));

        return commissionRepository.findAll()
                .stream()
                .map(commission -> mapRapport(
                        commission,
                        resultatsParCommission.getOrDefault(
                                commission.getId(),
                                List.of()
                        )
                ))
                .toList();
    }

    // 2. Consulter le rapport d'une commission

    public RapportCommissionResponse getRapportByCommission(
            Long commissionId
    ) {

        Commission commission = commissionRepository
                .findById(commissionId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Commission introuvable"
                        )
                );

        List<Examiner> examens =
                examinerRepository.findByCommission(commission).stream().filter(Examiner::visibleAuPole).toList();

        return mapRapport(commission, examens);
    }

    // 3. Construire le rapport de commission

    private RapportCommissionResponse mapRapport(
            Commission commission,
            List<Examiner> examens
    ) {

        long nombreValides = examens.stream()
                .filter(examen ->
                        Boolean.TRUE.equals(examen.getValider())
                )
                .count();

        boolean tousValides =
                !examens.isEmpty()
                        && nombreValides == examens.size();

        List<RapportCommissionResponse.ResultatCommission>
                resultats = examens.stream()
                .map(this::mapResultat)
                .toList();

        return RapportCommissionResponse.builder()
                .commissionId(commission.getId())
                .dateCommission(commission.getDateCommission())
                .heure(commission.getHeure())
                .lieu(commission.getLieu())
                .statutCommission(
                        commission.getStatut() != null
                                ? commission.getStatut().name()
                                : null
                )
                .nombreEvaluations(examens.size())
                .nombreResultatsValides(nombreValides)
                .resultatsTousValides(tousValides)
                .resultats(resultats)
                .build();
    }

    // 4. Transformer une évaluation en DTO

    private RapportCommissionResponse.ResultatCommission mapResultat(
            Examiner examen
    ) {

        return RapportCommissionResponse.ResultatCommission
                .builder()
                .examinerId(examen.getId())

                .nomCandidat(
                        examen.getCandidat().getNomCandidatAr()
                )

                .prenomCandidat(
                        examen.getCandidat().getPrenomCandidatAr()
                )

                .sujet(
                        examen.getSujet().getTitre()
                )

                .formationDoctorale(
                        examen.getSujet().getFormationDoctorale() != null
                                ? examen.getSujet()
                                .getFormationDoctorale()
                                .getTitre()
                                : null
                )

                .noteDossier(examen.getNoteDossier())
                .noteEntretien(examen.getNoteEntretien())
                .decision(examen.getDecision())
                .valider(examen.getValider())
                .publier(examen.getPublier())
                .build();
    }
}