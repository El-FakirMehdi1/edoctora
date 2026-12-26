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
