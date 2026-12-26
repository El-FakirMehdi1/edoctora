package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.repository.professeur.CommissionRepository;
import com.tppartdeux.edoctorat.service.professeur.CommissionService;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CommissionServiceTest {
    private final CommissionRepository repository = mock(CommissionRepository.class);
    private final CommissionService service = new CommissionService(repository, null);
    private final Commission commission = new Commission();

    CommissionServiceTest() {
        Professeur directeur = new Professeur();
        directeur.setId(7L);
        Laboratoire labo = new Laboratoire();
        labo.setDirecteur(directeur);
        commission.setLabo(labo);
        commission.setStatut(StatutCommission.EN_ATTENTE);
        when(repository.findById(1L)).thenReturn(Optional.of(commission));
    }

    @Test
    void validationRepeteeEnregistreUneSeuleFois() {
        service.valider(1L, 7L);
        assertEquals(StatutCommission.VALIDEE, commission.getStatut());
        service.valider(1L, 7L);
        verify(repository).save(commission);
    }

    @Test
    void refuseAutreDirecteur() {
        assertThrows(SecurityException.class, () -> service.valider(1L, 8L));
        verify(repository, never()).save(any());
    }
}
