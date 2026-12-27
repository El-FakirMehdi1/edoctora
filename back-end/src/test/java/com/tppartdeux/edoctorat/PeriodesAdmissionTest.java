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
