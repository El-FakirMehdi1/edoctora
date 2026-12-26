package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.*;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import java.io.*;
import java.util.*;

public final class ProcesVerbal {
    private ProcesVerbal() {}

    public record Section(Commission commission, Sujet sujet, List<Professeur> membres, List<Examiner> examens) {}

    private static String nom(Professeur prof) {
        if (prof == null || prof.getUser() == null) return "-";
        return prof.getUser().getFirstName() + " " + prof.getUser().getLastName();
    }

    private static String texte(Object valeur) {
        String value = Objects.toString(valeur, "-").replaceAll("\\s+", " ").trim();
        StringBuilder result = new StringBuilder();
        for (char c : value.toCharArray()) {
            try {
                PDType1Font.HELVETICA.getStringWidth(String.valueOf(c));
                result.append(c);
            } catch (IllegalArgumentException | IOException e) {
                result.append('?');
            }
        }
        return result.toString();
    }

    private static void ligne(PDPageContentStream out, String value, int x, int y, boolean gras) throws IOException {
        out.beginText();
        out.setFont(gras ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA, gras ? 11 : 9);
        out.newLineAtOffset(x, y);
        out.showText(texte(value));
        out.endText();
    }

    private static List<String> couper(String value, int taille) {
        String clean = texte(value);
        List<String> lignes = new ArrayList<>();
        while (clean.length() > taille) {
            int fin = clean.lastIndexOf(' ', taille);
            if (fin < 1) fin = taille;
            lignes.add(clean.substring(0, fin));
            clean = clean.substring(fin).trim();
        }
        lignes.add(clean);
        return lignes;
    }

    public static byte[] generer(List<Section> sections) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            for (Section section : sections) {
                Commission c = section.commission();
                Sujet s = section.sujet();
                List<String> entete = new ArrayList<>();
                entete.add("Laboratoire : " + c.getLabo().getNomLaboratoire());
                entete.add("Formation : " + (s.getFormationDoctorale() == null ? "-" : s.getFormationDoctorale().getTitre()));
                entete.add("Sujet : " + s.getTitre());
                entete.add("Responsable : " + nom(s.getProfesseur()));
                entete.add("Commission " + c.getId() + "  |  " + c.getDateCommission() + "  " + c.getHeure() + "  |  " + c.getLieu());
                entete.add("Membres : " + String.join(", ", section.membres().stream().map(ProcesVerbal::nom).toList()));
                entete.add("Candidats : " + section.examens().size());
                List<String> lignes = entete.stream().flatMap(t -> couper(t, 83).stream()).toList();
                int debut = 0;
                int index = 0;
                do {
                    PDPage page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    try (PDPageContentStream out = new PDPageContentStream(document, page)) {
                        ligne(out, "eDoctorat   /   Cycle doctoral", 38, 803, true);
                        ligne(out, "Proc\u00e8s-verbal de commission", 38, 780, true);
                        int y = 755;
                        while (debut < lignes.size() && y > 145) {
                            ligne(out, lignes.get(debut++), 38, y, false);
                            y -= 14;
                        }
                        if (debut == lignes.size()) {
                            int[] x = {38, 124, 327, 394, 470};
                            String[] titres = {"CNE", "Candidat", "Dossier", "Entretien", "D\u00e9cision"};
                            for (int i = 0; i < x.length; i++) ligne(out, titres[i], x[i], y, true);
                            y -= 19;
                            if (section.examens().isEmpty()) ligne(out, "Aucune \u00e9valuation disponible", 38, y, false);
                            while (index < section.examens().size()) {
                                Examiner e = section.examens().get(index);
                                var candidat = e.getCandidat();
                                var user = candidat == null ? null : candidat.getUser();
                                List<String> nom = couper(user == null ? "-" : user.getLastName() + " " + user.getFirstName(), 22);
                                if (nom.size() > 40) {
                                    nom = new ArrayList<>(nom.subList(0, 39));
                                    nom.add("...");
                                }
                                if (y - nom.size() * 13 < 85) break;
                                ligne(out, candidat == null ? "-" : candidat.getCne(), x[0], y, false);
                                ligne(out, texte(e.getNoteDossier()), x[2], y, false);
                                ligne(out, texte(e.getNoteEntretien()), x[3], y, false);
                                ligne(out, e.getDecision() == null || e.getDecision().isBlank() ? "EN ATTENTE" : e.getDecision(), x[4], y, false);
                                for (String part : nom) {
                                    ligne(out, part, x[1], y, false);
                                    y -= 13;
                                }
                                out.moveTo(38, y + 3);
                                out.lineTo(555, y + 3);
                                out.stroke();
                                y -= 5;
                                index++;
                            }
                        }
                        ligne(out, "Signatures des membres", 38, 58, true);
                        ligne(out, "Page " + document.getNumberOfPages(), 500, 28, false);
                    }
                } while (debut < lignes.size() || index < section.examens().size());
            }
            document.save(bytes);
            return bytes.toByteArray();
        }
    }
}
