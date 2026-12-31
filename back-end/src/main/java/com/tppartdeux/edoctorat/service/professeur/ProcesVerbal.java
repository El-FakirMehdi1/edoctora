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
        return generer(sections, null);
    }

    private static List<String> synthese(List<Section> sections, Laboratoire labo) {
        Set<Long> commissions = new HashSet<>();
        Set<Long> sujets = new HashSet<>();
        Set<Long> candidats = new HashSet<>();
        Map<String, Integer> decisions = new TreeMap<>();
        for (Section section : sections) {
            commissions.add(section.commission().getId());
            sujets.add(section.sujet().getId());
            for (Examiner examen : section.examens()) {
                if (examen.getCandidat() != null) candidats.add(examen.getCandidat().getId());
                String decision = examen.getDecision();
                decisions.merge(decision == null || decision.isBlank() ? "EN ATTENTE" : decision.trim(), 1, Integer::sum);
            }
        }
        List<String> resume = new ArrayList<>();
        resume.add("Laboratoire : " + labo.getNomLaboratoire());
        resume.add("Direction : " + nom(labo.getDirecteur()));
        resume.add("Date de production : " + java.time.LocalDate.now());
        resume.add("Commissions : " + commissions.size() + "   |   Sujets distincts : " + sujets.size());
        resume.add("Candidats distincts : " + candidats.size() + "   |   Evaluations : "
                + decisions.values().stream().mapToInt(Integer::intValue).sum());
        decisions.forEach((decision, total) -> resume.add(decision + " : " + total));
        return resume;
    }

    public static byte[] liste(String code,List<String> valeurs,boolean officielle) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            List<String> lignes = valeurs.stream().flatMap(v -> couper(v,88).stream()).toList();
            String titre = switch(code) {
                case "LP" -> "Liste principale";
                case "LA" -> "Liste d'attente";
                default -> "Autres décisions";
            };
            for(int debut=0;debut<lignes.size();debut+=40) {
                PDPage page = new PDPage(PDRectangle.A4);
                doc.addPage(page);
                try (PDPageContentStream out = new PDPageContentStream(doc,page)) {
                    ligne(out,"eDoctorat  /  Cycle doctoral",36,805,true);
                    ligne(out,titre+"  |  "+(officielle?"OFFICIELLE":"PROVISOIRE"),36,778,true);
                    ligne(out,"Sélection filtrée · "+valeurs.size()+" résultats · "+java.time.ZonedDateTime.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE),36,753,false);
                    ligne(out,"Référence / Liste / CED / Laboratoire / Formation / Sujet · Ordre technique sans classement",36,730,true);
                    int y=708;
                    for(String ligne:lignes.subList(debut,Math.min(debut+40,lignes.size()))) {
                        ligne(out,ligne,36,y,false);
                        y-=16;
                    }
                    ligne(out,"Page "+doc.getNumberOfPages(),482,30,false);
                }
            }
            doc.save(bytes);
            return bytes.toByteArray();
        }
    }

    public static byte[] generer(List<Section> sections, Laboratoire labo) throws IOException {
        return generer(sections,labo,null);
    }

    public static byte[] generer(List<Section> sections, Laboratoire labo,String titre) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            if (labo != null) {
                PDPage page = new PDPage(PDRectangle.A4);
                document.addPage(page);
                try (PDPageContentStream out = new PDPageContentStream(document, page)) {
                    ligne(out, "eDoctorat   /   Cycle doctoral", 38, 803, true);
                    ligne(out, "Proc\u00e8s-verbal global du laboratoire", 38, 768, true);
                    int position = 730;
                    for (String valeur : synthese(sections, labo)) {
                        for (String part : couper(valeur, 57)) {
                            ligne(out, part, 38, position, false);
                            position -= 18;
                        }
                    }
                    ligne(out, "Signature de la direction du laboratoire", 38, 110, true);
                    ligne(out, "Page 1", 500, 28, false);
                }
            }
            for (Section section : sections) {
                Commission c = section.commission();
                Sujet s = section.sujet();
                List<String> entete = new ArrayList<>();
                if (titre!=null) entete.add(titre);
                entete.add("Édité le "+java.time.ZonedDateTime.now(com.tppartdeux.edoctorat.model.professeur.DirecteurPoleCalendrier.ZONE));
                entete.add("État : "+(section.examens().isEmpty() ? "Sans évaluation" :
                        section.examens().stream().allMatch(e -> Boolean.TRUE.equals(e.getPublier())) ? "Publié" :
                        section.examens().stream().allMatch(e -> e.getTransmisProf()!=null && e.decisionFinale()) ? "Définitif - Transmis" : "Provisoire"));
                if (s.getFormationDoctorale()!=null && s.getFormationDoctorale().getCed()!=null)
                    entete.add("CED : "+s.getFormationDoctorale().getCed().getTitre());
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
                int suite = 0;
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
                                int disponibles = (y - 85) / 13;
                                if (disponibles < 1 || (nom.size() <= 40 && disponibles < nom.size() - suite)) break;
                                ligne(out, candidat == null ? "-" : candidat.getCne(), x[0], y, false);
                                ligne(out, texte(e.getNoteDossier()), x[2], y, false);
                                ligne(out, texte(e.getNoteEntretien()), x[3], y, false);
                                ligne(out, e.getDecision() == null || e.getDecision().isBlank() ? "EN ATTENTE" : e.getDecision(), x[4], y, false);
                                while (suite < nom.size() && disponibles-- > 0) {
                                    String part = nom.get(suite++);
                                    ligne(out, part, x[1], y, false);
                                    y -= 13;
                                }
                                if (suite < nom.size()) break;
                                suite = 0;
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
