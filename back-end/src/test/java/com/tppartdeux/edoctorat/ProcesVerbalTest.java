package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.service.professeur.ProcesVerbal;
import com.tppartdeux.edoctorat.model.professeur.*;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class ProcesVerbalTest {
    @Test
    void pvIndividuel() throws Exception {
        var commission = new Commission();
        commission.setId(42L);
        commission.setDateCommission(java.time.LocalDate.of(2026, 10, 2));
        var sujet = new Sujet();
        sujet.setId(17L);
        sujet.setTitre("Modélisation des ressources hydriques et développement durable ".repeat(5));
        var user = new com.tppartdeux.edoctorat.model.auth.User();
        user.setFirstName("Nour");
        user.setLastName("Échantillon");
        var membre = new Professeur();
        membre.setUser(user);
        sujet.setProfesseur(membre);
        for (int total : List.of(1, 10, 50, 100)) {
            var examens = new ArrayList<Examiner>();
            for (int i = 1; i <= total; i++) {
                var candidat = new com.tppartdeux.edoctorat.model.candidat.Candidat();
                candidat.setCne("CNE-" + i);
                var identite = new com.tppartdeux.edoctorat.model.auth.User();
                identite.setLastName(i == 2 ? "العلوي" : "Échantillon");
                identite.setFirstName(i == 2 ? "نورة" : "Nom composé très long ".repeat(2));
                candidat.setUser(identite);
                examens.add(Examiner.builder().commission(commission).sujet(sujet).candidat(candidat)
                        .decision(i == 1 ? null : "LP").noteDossier(0f).noteEntretien(0).build());
            }
            var section = new ProcesVerbal.Section(commission, sujet, List.of(membre), examens);
            var bytes = com.tppartdeux.edoctorat.service.professeur.PvIndividuel.generer(section);
            try (var doc = PDDocument.load(bytes)) {
                String texte = new PDFTextStripper().getText(doc);
                assertTrue(texte.contains("PROVISOIRE"));
                assertTrue(texte.contains("CNE-" + total));
                assertTrue(texte.contains("Signatures"));
                assertTrue(texte.contains("En attente : 1"));
                if (total >= 50) assertTrue(doc.getNumberOfPages() > 1);
                if (Boolean.getBoolean("preview")) {
                    java.nio.file.Files.write(java.nio.file.Path.of("target/pv-" + total + ".pdf"), bytes);
                    var renderer = new org.apache.pdfbox.rendering.PDFRenderer(doc);
                    for (int i = 0; i < doc.getNumberOfPages(); i++) {
                        javax.imageio.ImageIO.write(renderer.renderImage(i, 0.8f), "png",
                                new java.io.File("target/pv-" + total + "-" + i + ".png"));
                    }
                }
            }
        }
    }

    @Test
    void verifiePaginationEtDecisions() throws Exception {
        Laboratoire labo = new Laboratoire();
        labo.setNomLaboratoire("Sciences");
        Commission commission = new Commission();
        commission.setLabo(labo);
        Sujet sujet = new Sujet();
        sujet.setTitre("Étude des matériaux");
        List<Examiner> examens = new ArrayList<>();
        for (int i = 0; i < 100; i++) {
            Examiner examen = new Examiner();
            examen.setDecision(new String[]{"LP", "LA", "REJECT", "NOT_ADMIS", "ABSENT", null}[i % 6]);
            examens.add(examen);
        }
        var section = new ProcesVerbal.Section(commission, sujet, List.of(), examens);
        try (var doc = PDDocument.load(ProcesVerbal.generer(List.of(section)))) {
            assertTrue(doc.getNumberOfPages() > 1);
            String contenu = new PDFTextStripper().getText(doc);
            for (String mot : List.of("LP", "LA", "REJECT", "NOT_ADMIS", "ABSENT", "EN ATTENTE", "matériaux")) {
                assertTrue(contenu.contains(mot), mot);
            }
        }
    }
}
