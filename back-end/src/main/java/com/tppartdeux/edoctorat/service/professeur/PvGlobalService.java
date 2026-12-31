package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.professeur.PvGlobalResponse;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.professeur.Ced;
import com.tppartdeux.edoctorat.model.professeur.Commission;
import com.tppartdeux.edoctorat.model.professeur.Examiner;
import com.tppartdeux.edoctorat.model.professeur.FormationDoctorale;
import com.tppartdeux.edoctorat.model.professeur.Laboratoire;
import com.tppartdeux.edoctorat.model.professeur.Sujet;
import com.tppartdeux.edoctorat.repository.professeur.CedRepository;
import com.tppartdeux.edoctorat.repository.professeur.CommissionRepository;
import com.tppartdeux.edoctorat.repository.professeur.ExaminerRepository;
import com.tppartdeux.edoctorat.repository.professeur.LaboratoireRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Construit le PV global des commissions pour le Directeur de Pôle.
 * Lecture seule : aucune donnée n'est créée ni modifiée.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PvGlobalService {

    public static final String LP = "LP";
    public static final String LA = "LA";
    public static final String REFUSE = "REFUSE";
    public static final String NON_DECIDEE = "NON_DECIDEE";
    public static final String AUTRE = "AUTRE";

    private final CommissionRepository commissionRepository;

    private final ExaminerRepository examinerRepository;

    private final CedRepository cedRepository;

    private final LaboratoireRepository laboratoireRepository;

    public PvGlobalResponse getPvGlobal() {

        List<Commission> commissions = commissionRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Commission::getId))
                .toList();

        List<Examiner> examens = examinerRepository.findAll()
                .stream()
                .filter(Examiner::visibleAuPole)
                .sorted(Comparator
                        .comparing((Examiner e) -> e.getCommission().getId())
                        .thenComparing(Examiner::getId))
                .toList();

        Map<Long, Long> evaluationsParCommission = examens.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getCommission().getId(),
                        Collectors.counting()
                ));

        List<String> incoherences = new ArrayList<>();

        List<PvGlobalResponse.LignePv> lignes = examens.stream()
                .map(e -> mapLigne(e, incoherences))
                .toList();

        List<PvGlobalResponse.CommissionPv> commissionsPv = commissions.stream()
                .map(c -> mapCommission(
                        c,
                        evaluationsParCommission.getOrDefault(c.getId(), 0L).intValue()
                ))
                .toList();

        PvGlobalResponse.Compteurs compteurs = PvGlobalResponse.Compteurs.builder()
                .commissions(commissions.size())
                .evaluations(examens.size())
                .admisLp(compter(lignes, LP))
                .listeAttente(compter(lignes, LA))
                .refuses(compter(lignes, REFUSE))
                .nonDecidees(compter(lignes, NON_DECIDEE))
                .build();

        List<PvGlobalResponse.CedFiltre> ceds = cedRepository.findAll()
                .stream()
                .map(ced -> PvGlobalResponse.CedFiltre.builder()
                        .id(ced.getId())
                        .titre(ced.getTitre())
                        .build())
                .sorted(Comparator.comparing(
                        PvGlobalResponse.CedFiltre::getTitre,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
                ))
                .toList();

        List<PvGlobalResponse.LaboratoireFiltre> laboratoires = laboratoireRepository.findAll()
                .stream()
                .map(labo -> PvGlobalResponse.LaboratoireFiltre.builder()
                        .id(labo.getId())
                        .nom(labo.getNomLaboratoire())
                        .cedId(labo.getCed() != null ? labo.getCed().getId() : null)
                        .build())
                .sorted(Comparator.comparing(
                        PvGlobalResponse.LaboratoireFiltre::getNom,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)
                ))
                .toList();

        return PvGlobalResponse.builder()
                .compteurs(compteurs)
                .commissions(commissionsPv)
                .lignes(lignes)
                .ceds(ceds)
                .laboratoires(laboratoires)
                .incoherences(incoherences)
                .build();
    }

    /**
     * Classe une décision enregistrée sans en inventer :
     * une décision vide reste "non décidée", une valeur inconnue reste "autre".
     */
    public static String categorieDecision(String decision) {

        if (decision == null || decision.isBlank()) {
            return NON_DECIDEE;
        }

        String valeur = decision.trim().toLowerCase(Locale.ROOT);

        return switch (valeur) {
            case "lp", "accepte", "accepté" -> LP;
            case "la", "attente" -> LA;
            case "absent", "reject", "not_admis", "refuse", "refusé", "refusee", "refusée" -> REFUSE;
            default -> AUTRE;
        };
    }

    private PvGlobalResponse.LignePv mapLigne(
            Examiner examen,
            List<String> incoherences
    ) {

        Commission commission = examen.getCommission();
        Laboratoire labo = commission.getLabo();
        Ced cedLabo = labo != null ? labo.getCed() : null;

        Sujet sujet = examen.getSujet();
        FormationDoctorale formation = sujet != null ? sujet.getFormationDoctorale() : null;
        Ced cedFormation = formation != null ? formation.getCed() : null;

        boolean incoherence = cedLabo != null
                && cedFormation != null
                && !Objects.equals(cedLabo.getId(), cedFormation.getId());

        if (incoherence) {
            incoherences.add(
                    "Évaluation n° " + examen.getId()
                            + " (commission n° " + commission.getId() + ") : "
                            + "le laboratoire « " + labo.getNomLaboratoire()
                            + " » appartient au CED « " + cedLabo.getTitre()
                            + " », mais la formation doctorale « " + formation.getTitre()
                            + " » appartient au CED « " + cedFormation.getTitre() + " »."
            );
        }

        return PvGlobalResponse.LignePv.builder()
                .examinerId(examen.getId())
                .commissionId(commission.getId())
                .cedId(cedLabo != null ? cedLabo.getId() : null)
                .ced(cedLabo != null ? cedLabo.getTitre() : null)
                .laboratoireId(labo != null ? labo.getId() : null)
                .laboratoire(labo != null ? labo.getNomLaboratoire() : null)
                .sujet(sujet != null ? sujet.getTitre() : null)
                .formationDoctorale(formation != null ? formation.getTitre() : null)
                .professeurEncadrant(
                        sujet != null && sujet.getProfesseur() != null
                                ? nomComplet(sujet.getProfesseur().getUser())
                                : null
                )
                .candidat(
                        examen.getCandidat() != null
                                ? nomComplet(examen.getCandidat().getUser())
                                : null
                )
                .decision(examen.getDecision())
                .categorieDecision(categorieDecision(examen.getDecision()))
                .incoherenceCed(incoherence)
                .build();
    }

    private PvGlobalResponse.CommissionPv mapCommission(
            Commission commission,
            int nombreEvaluations
    ) {

        Laboratoire labo = commission.getLabo();
        Ced ced = labo != null ? labo.getCed() : null;

        return PvGlobalResponse.CommissionPv.builder()
                .commissionId(commission.getId())
                .dateCommission(commission.getDateCommission())
                .heure(commission.getHeure())
                .lieu(commission.getLieu())
                .statut(commission.getStatut() != null ? commission.getStatut().name() : null)
                .laboratoireId(labo != null ? labo.getId() : null)
                .laboratoire(labo != null ? labo.getNomLaboratoire() : null)
                .cedId(ced != null ? ced.getId() : null)
                .ced(ced != null ? ced.getTitre() : null)
                .nombreEvaluations(nombreEvaluations)
                .build();
    }

    private static long compter(
            List<PvGlobalResponse.LignePv> lignes,
            String categorie
    ) {

        return lignes.stream()
                .filter(l -> categorie.equals(l.getCategorieDecision()))
                .count();
    }

    private static String nomComplet(User user) {

        if (user == null) {
            return null;
        }

        String nom = user.getLastName() != null ? user.getLastName().trim() : "";
        String prenom = user.getFirstName() != null ? user.getFirstName().trim() : "";
        String complet = (nom + " " + prenom).trim();

        return complet.isEmpty() ? null : complet;
    }
}
