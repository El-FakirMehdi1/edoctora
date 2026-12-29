package com.tppartdeux.edoctorat.model.professeur;

import com.tppartdeux.edoctorat.model.candidat.Candidat;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "professeur_examiner")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Examiner {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String decision;

    public boolean decisionFinale() {
        return decision != null && java.util.Set.of("LP", "LA", "ABSENT", "REJECT", "NOT_ADMIS").contains(decision);
    }

    public boolean complet() {
        return commission.getStatut() == StatutCommission.VALIDEE && Boolean.TRUE.equals(sujet.getPublier())
                && decisionFinale() && ("ABSENT".equals(decision) ||
                getNoteDossier() != null && Float.isFinite(noteDossier) && noteDossier >= 0 && noteDossier <= 20
                && getNoteEntretien() != null && noteEntretien >= 0 && noteEntretien <= 20);
    }

    public boolean transmis() {
        return transmisProf != null && complet();
    }

    public boolean visibleAuPole() {
        if (!valideLabo() || commission.getLabo() == null || sujet.getProfesseur() == null
                || sujet.getProfesseur().getLabo() == null) return false;
        return commission.getLabo().getId().equals(sujet.getProfesseur().getLabo().getId());
    }

    public boolean valideLabo() {
        return transmis() && Boolean.TRUE.equals(valider);
    }

    @Column(name = "transmis_prof")
    private java.time.Instant transmisProf;

    @Column(name = "transmis_ced")
    private java.time.Instant transmisCed;

    @Column(name = "date_publication")
    private java.time.Instant datePublication;


    // Null conserve les anciennes notes, y compris les zeros effectivement attribues.
    @Column(name = "notes_en_attente")
    private Boolean notesEnAttente;

    public Float getNoteDossier() {
        return Boolean.TRUE.equals(notesEnAttente) ? null : noteDossier;
    }

    public Integer getNoteEntretien() {
        return Boolean.TRUE.equals(notesEnAttente) ? null : noteEntretien;
    }

    @Column(nullable = false)
    private Float noteDossier;

    @Column(nullable = false)
    private Integer noteEntretien;

    @Column(nullable = false)
    private Boolean publier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "professeur_commission_fk", nullable = false)
    private Commission commission;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "professeur_sujet_fk", nullable = false)
    private Sujet sujet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidat_candidat_fk", nullable = false)
    private Candidat candidat;

    @Column(nullable = false)
    private Boolean valider;
}
