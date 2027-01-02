package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.model.auth.User;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.graphics.image.*;
import java.awt.*;
import java.awt.font.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;

public final class PvIndividuel implements AutoCloseable {
    private static final Color INK = new Color(22, 53, 84);
    private static final Color PALE = new Color(236, 242, 248);
    private static final int[] WIDTH = {30, 176, 86, 58, 62, 111};
    private static final FontContext TEXT = new FontContext();
    private final PDDocument pdf = new PDDocument();
    private final String reference;
    private final String statut;
    private PDPageContentStream out;
    private int y;

    private PvIndividuel(ProcesVerbal.Section section) {
        reference = "PV-" + section.commission().getId() + "-" + section.sujet().getId();
        statut = !section.examens().isEmpty() && section.examens().stream().allMatch(Examiner::transmis)
                ? "TRANSMIS" : "PROVISOIRE";
    }

    public static byte[] generer(ProcesVerbal.Section section) throws IOException {
        try (var page = new PvIndividuel(section)) {
            page.contenu(section);
            page.out.close();
            page.out = null;
            var bytes = new ByteArrayOutputStream();
            page.pdf.save(bytes);
            return bytes.toByteArray();
        }
    }

    private static String val(Object value) {
        return value == null || value.toString().isBlank() ? "—" : value.toString().replaceAll("\\s+", " ").trim();
    }

    private static String nom(User u) {
        return u == null ? "—" : val(u.getLastName()) + " " + val(u.getFirstName());
    }

    private static String nom(Professeur p) {
        return p == null ? "—" : nom(p.getUser());
    }

    // PDFBox standard fonts cover Latin text. Java2D handles shaping and bidi for other scripts.
    private static class FontContext {
        final FontRenderContext metrics = new FontRenderContext(null, true, true);
        TextLayout layout(String s, int size, boolean bold) {
            return new TextLayout(s, new Font("Dialog", bold ? Font.BOLD : Font.PLAIN, size), metrics);
        }
    }

    private float width(String s, int size, boolean bold) throws IOException {
        try {
            return (bold ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA).getStringWidth(s) * size / 1000;
        } catch (IllegalArgumentException unsupported) {
            return TEXT.layout(s, size, bold).getAdvance();
        }
    }

    private void text(String s, int x, int baseline, int size, boolean bold, Color color) throws IOException {
        var font = bold ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA;
        try {
            font.getStringWidth(s);
        } catch (IllegalArgumentException unsupported) {
            var layout = TEXT.layout(s, size, bold);
            int w = (int)Math.ceil(layout.getAdvance()) + 4;
            int h = size * 2;
            var image = new BufferedImage(w * 3, h * 3, BufferedImage.TYPE_INT_ARGB);
            var g = image.createGraphics();
            g.scale(3, 3);
            g.setColor(color);
            layout.draw(g, 2, size + 2);
            g.dispose();
            out.drawImage(LosslessFactory.createFromImage(pdf, image), x - 2, baseline - size + 2, w, h);
            return;
        }
        out.beginText();
        out.setNonStrokingColor(color);
        out.setFont(font, size);
        out.newLineAtOffset(x, baseline);
        out.showText(s);
        out.endText();
    }

    private List<String> wrap(String value, int max, int size, boolean bold) throws IOException {
        var lines = new ArrayList<String>();
        String line = "";
        for (String word : val(value).split(" ")) {
            String joined = line.isEmpty() ? word : line + " " + word;
            if (width(joined, size, bold) <= max) {
                line = joined;
                continue;
            }
            if (!line.isEmpty()) lines.add(line);
            line = "";
            for (int point : word.codePoints().toArray()) {
                String letter = Character.toString(point);
                if (width(line + letter, size, bold) > max) {
                    lines.add(line);
                    line = "";
                }
                line += letter;
            }
        }
        lines.add(line);
        return lines;
    }

    private void strip(Color color, int height) throws IOException {
        out.setNonStrokingColor(color);
        out.addRect(36, y - height, 523, height);
        out.fill();
    }

    private void page() throws IOException {
        if (out != null) out.close();
        var page = new PDPage(PDRectangle.A4);
        pdf.addPage(page);
        out = new PDPageContentStream(pdf, page);
        y = 811;
        text(reference + "   /   " + statut, 36, 808, 9, true, INK);
        text("USMBA   /   ÉTUDES DOCTORALES", 397, 808, 9, true, INK);
        y = 800;
        strip(INK, 2);
        y = 46;
        strip(PALE, 2);
        text("Généré le " + LocalDate.now(DirecteurPoleCalendrier.ZONE) + "     ·     " + reference + "     ·     " + statut, 36, 29, 9, false, INK);
        text("Page " + pdf.getNumberOfPages(), 506, 29, 9, true, INK);
        y = 782;
    }

    private void paragraph(String value, boolean bold) throws IOException {
        for (String line : wrap(value, 518, 10, bold)) {
            if (y < 76) page();
            text(line, 36, y - 10, 10, bold, INK);
            y -= 15;
        }
        y -= 3;
    }

    private void header() throws IOException {
        strip(INK, 23);
        int x = 42;
        int i = 0;
        for (String label : List.of("N°","Nom et prénom","CNE","Dossier","Entretien","Décision")) {
            text(label, x, y - 15, 9, true, Color.WHITE);
            x += WIDTH[i++];
        }
        y -= 23;
    }

    private void row(int number, String... cells) throws IOException {
        var columns = new ArrayList<List<String>>();
        int lines = 1;
        for (int i = 0; i < cells.length; i++) {
            var parts = wrap(cells[i], WIDTH[i] - 12, 9, false);
            lines = Math.max(lines, parts.size());
            columns.add(parts);
        }
        int height = lines * 14 + 9;
        if (y - height < 58) {
            page();
            header();
        }
        if (number % 2 == 1) strip(PALE, height);
        int x = 42;
        for (int i = 0; i < columns.size(); i++) {
            int baseline = y - 14;
            for (String line : columns.get(i)) {
                text(line, x, baseline, 9, false, INK);
                baseline -= 14;
            }
            x += WIDTH[i];
        }
        y -= height;
    }

    private void contenu(ProcesVerbal.Section section) throws IOException {
        var c = section.commission();
        var sujet = section.sujet();
        var formation = sujet.getFormationDoctorale();
        var labo = c.getLabo();
        var ced = formation != null && formation.getCed() != null ? formation.getCed() : labo == null ? null : labo.getCed();
        page();
        try (var logo = getClass().getResourceAsStream("/usmba.png")) {
            if (logo != null) out.drawImage(PDImageXObject.createFromByteArray(pdf, logo.readAllBytes(), "USMBA"), 36, 722, 50, 64);
        }
        text("Royaume du Maroc", 100, 774, 10, true, INK);
        text("Ministère de l’Enseignement supérieur, de la Recherche scientifique et de l’Innovation", 100, 759, 10, false, INK);
        text("Université Sidi Mohamed Ben Abdellah de Fès", 100, 741, 13, true, INK);
        text("Pôle des Études Doctorales", 100, 725, 10, true, INK);
        text("PROCÈS-VERBAL DE SÉLECTION DES CANDIDATS AU DOCTORAT", 36, 690, 14, true, INK);
        y = 674;
        var date = c.getDateCommission();
        String annee = "—";
        if (date != null) {
            int debut = date.getYear() - (date.getMonthValue() < 9 ? 1 : 0);
            annee = debut + " / " + (debut + 1);
        }
        paragraph("Commission " + val(c.getId()) + "     ·     Année universitaire " + annee + "     ·     "
                + (date == null ? "—" : date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))) + " à " + val(c.getHeure()), true);
        paragraph("Lieu : " + val(c.getLieu()), false);
        paragraph("CED : " + val(ced == null ? null : ced.getTitre()), false);
        paragraph("Établissement : " + val(formation == null ? null : formation.getEtablissementId()), false);
        paragraph("Laboratoire : " + val(labo == null ? null : labo.getNomLaboratoire()), false);
        paragraph("Formation doctorale : " + val(formation == null ? null : formation.getTitre()), false);
        paragraph("Sujet : " + val(sujet.getTitre()), true);
        paragraph("Responsable : " + nom(sujet.getProfesseur()), false);
        var jury = section.membres().stream().map(PvIndividuel::nom).toList();
        paragraph("Jury : " + val(String.join("  /  ", jury)), false);
        y -= 8;
        if (y < 122) page();
        paragraph("Notes sur 20   ·   Ordre administratif sans classement   ·   — : non renseigné", false);
        header();
        var totals = new HashMap<String,Integer>();
        int n = 0;
        for (var examen : section.examens()) {
            var p = examen.getCandidat();
            String decision = examen.getDecision() == null || examen.getDecision().isBlank() ? "EN ATTENTE" : examen.getDecision();
            totals.merge(decision, 1, Integer::sum);
            row(++n, Integer.toString(n), p == null ? "—" : nom(p.getUser()), val(p == null ? null : p.getCne()),
                    val(examen.getNoteDossier()), val(examen.getNoteEntretien()), decision);
        }
        if (y < 205) page();
        y -= 15;
        paragraph("Synthèse   /   " + n + " candidat(s)", true);
        paragraph("Liste principale (LP) : " + totals.getOrDefault("LP",0) + "     ·     Liste d’attente (LA) : " + totals.getOrDefault("LA",0)
                + "     ·     Non admis : " + totals.getOrDefault("NOT_ADMIS",0), false);
        paragraph("Rejetés : " + totals.getOrDefault("REJECT",0) + "     ·     Absents : " + totals.getOrDefault("ABSENT",0)
                + "     ·     En attente : " + totals.getOrDefault("EN ATTENTE",0), false);
        int autres = n - List.of("LP","LA","NOT_ADMIS","REJECT","ABSENT","EN ATTENTE").stream()
                .mapToInt(code -> totals.getOrDefault(code, 0)).sum();
        if (autres > 0) paragraph("Autres décisions historiques : " + autres, false);
        if (!jury.isEmpty()) paragraph("Signatures des membres de la commission", true);
        for (String membre : jury) {
            if (y < 126) page();
            paragraph(membre, false);
            y -= 37;
            strip(PALE, 1);
        }
    }

    @Override public void close() throws IOException {
        try { if (out != null) out.close(); } finally { pdf.close(); }
    }
}
