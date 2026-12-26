package com.tppartdeux.edoctorat;

import org.junit.jupiter.api.Test;
import com.tppartdeux.edoctorat.model.auth.User;
import com.tppartdeux.edoctorat.model.professeur.*;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"spring.config.location=classpath:/application.properties",
        "spring.datasource.url=jdbc:h2:mem:admission;MODE=MySQL;DB_CLOSE_DELAY=-1;NON_KEYWORDS=USER,GROUP,YEAR,VALUE,KEY",
        "spring.datasource.driver-class-name=org.h2.Driver", "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect"})
class EDoctoratApplicationTests {

    @Test
    void contextLoads() {
    }


    @org.springframework.beans.factory.annotation.Autowired jakarta.persistence.EntityManager em;
    @org.springframework.beans.factory.annotation.Autowired com.tppartdeux.edoctorat.service.professeur.CommissionService service;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void validationEtSujetsApresRelecture() {
        User user = new User();
        user.setUsername("directeur-test");
        user.setEmail("directeur@example.invalid");
        user.setPassword("fixture");
        user.setDateJoined(java.time.LocalDateTime.now());
        user.setIsSuperuser(true);
        user.setIsStaff(true);
        user.setIsActive(true);
        em.persist(user);
        Professeur prof = new Professeur();
        prof.setUser(user);
        prof.setEtablissementId("TEST");
        prof.setNombreEncadrer(0);
        prof.setNombreProposer(0);
        em.persist(prof);
        Ced centre = new Ced();
        centre.setTitre("Sciences");
        centre.setDirecteur(prof);
        em.persist(centre);
        Laboratoire labo = new Laboratoire();
        labo.setNomLaboratoire("Laboratoire test");
        labo.setDirecteur(prof);
        labo.setCed(centre);
        labo.setEtablissementId("TEST");
        em.persist(labo);
        prof.setLabo(labo);
        FormationDoctorale formation = new FormationDoctorale();
        formation.setTitre("Informatique");
        formation.setCed(centre);
        formation.setEtablissementId("TEST");
        em.persist(formation);
        Sujet sujet = new Sujet();
        sujet.setTitre("Sujet sans examen");
        sujet.setPublier(false);
        sujet.setProfesseur(prof);
        sujet.setFormationDoctorale(formation);
        em.persist(sujet);
        Commission commission = new Commission();
        commission.setLabo(labo);
        commission.setDateCommission(java.time.LocalDate.now());
        commission.setHeure(java.time.LocalTime.NOON);
        commission.setLieu("A");
        commission.getSujets().add(sujet);
        em.persist(commission);
        em.flush();
        em.clear();
        service.valider(commission.getId(), prof.getId());
        em.flush();
        em.clear();
        Commission relue = service.findById(commission.getId()).orElseThrow();
        assertEquals(StatutCommission.VALIDEE, relue.getStatut());
        assertEquals(1, relue.getSujets().size());
        assertEquals(sujet.getId(), relue.getSujets().getFirst().getId());
        assertThrows(SecurityException.class, () -> service.valider(relue.getId(), -1L));
    }
}
