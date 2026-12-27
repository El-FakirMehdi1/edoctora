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
