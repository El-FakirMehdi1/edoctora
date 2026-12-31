package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier;
import com.tppartdeux.edoctorat.service.professeur.*;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PeriodesAdmissionTest {
    @Test
    void verifieLesHeuresEtLeFuseau() {
        var calendrier = mock(DirecteurPoleCalendrierService.class);
        var service = new PeriodesAdmission(calendrier);
        var date = LocalDate.of(2026,1,5);
        var p = DirecteurPoleCalendrier.builder().action("ENTRETIENS").diffuse(true).pour("Tous")
                .dateDebut(date).dateFin(date).heureDebut(java.time.LocalTime.of(9,15))
                .heureFin(java.time.LocalTime.of(11,0)).build();
        when(calendrier.findAll()).thenReturn(List.of(p));
        assertEquals("Africa/Casablanca",p.debut().getZone().getId());
        assertTrue(service.contient("ENTRETIENS",date,java.time.LocalTime.of(9,15)));
        assertFalse(service.contient("ENTRETIENS",date,java.time.LocalTime.of(9,14)));
        assertFalse(service.contient("ENTRETIENS",date,java.time.LocalTime.of(11,0)));
    }

    @Test
    void verifieBornesEtPublics() {
        var calendrier = mock(DirecteurPoleCalendrierService.class);
        var service = new PeriodesAdmission(calendrier);
        assertFalse(service.peutPostuler());
        LocalDate date = LocalDate.now(DirecteurPoleCalendrier.ZONE);
        var fenetre = DirecteurPoleCalendrier.builder().action("CANDIDATURES").diffuse(true)
                .pour("Candidats").dateDebut(date).dateFin(date).build();
        when(calendrier.findAll()).thenReturn(List.of(fenetre));
        assertTrue(service.peutPostuler());
        assertFalse(PeriodesAdmission.ouverte(fenetre, date.minusDays(1)));
        assertFalse(PeriodesAdmission.ouverte(fenetre, date.plusDays(1)));
        fenetre.setDiffuse(false);
        assertFalse(service.peutPostuler());
    }

    @Test
    void distingueLesListes() {
        var calendrier = mock(DirecteurPoleCalendrierService.class);
        var service = new PeriodesAdmission(calendrier);
        var date = LocalDate.now(DirecteurPoleCalendrier.ZONE);
        when(calendrier.findAll()).thenReturn(List.of(DirecteurPoleCalendrier.builder()
                .action("LP").diffuse(true).pour("Direction")
                .dateDebut(date).dateFin(date).build()));
        assertTrue(service.publication("LP"));
        assertFalse(service.publication("LA"));
    }
}
