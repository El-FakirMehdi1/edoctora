package com.tppartdeux.edoctorat.model.professeur;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "directeur_pole_calendrier")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DirecteurPoleCalendrier {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private java.time.LocalTime heureDebut;
    private java.time.LocalTime heureFin;
    private Boolean diffuse;

    public boolean ouverteA(java.time.Instant instant) {
        return Boolean.TRUE.equals(diffuse) && dateDebut != null && dateFin != null
                && !instant.isBefore(debut().toInstant()) && instant.isBefore(fin().toInstant());
    }

    public java.time.ZonedDateTime debut() {
        return dateDebut.atTime(heureDebut == null ? java.time.LocalTime.MIN : heureDebut).atZone(ZONE);
    }

    public java.time.ZonedDateTime fin() {
        return heureFin == null ? dateFin.plusDays(1).atStartOfDay(ZONE) : dateFin.atTime(heureFin).atZone(ZONE);
    }

    public static final java.time.ZoneId ZONE = java.time.ZoneId.of("Africa/Casablanca");

    @com.fasterxml.jackson.annotation.JsonProperty(access = com.fasterxml.jackson.annotation.JsonProperty.Access.READ_ONLY)
    public String getEtat() {
        var maintenant = java.time.ZonedDateTime.now(ZONE);
        return maintenant.isBefore(debut()) ? "À venir" : maintenant.isBefore(fin()) ? "Ouverte" : "Terminée";
    }

    @Column(length = 500, nullable = false)
    private String action;

    @Column(nullable = false)
    private LocalDate dateDebut;

    @Column(nullable = false)
    private LocalDate dateFin;

    @Column(length = 50, nullable = false)
    private String pour;
}
