package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.professeur.PvGlobalResponse;

import lombok.RequiredArgsConstructor;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import org.springframework.stereotype.Service;

import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.font.LineBreakMeasurer;
import java.awt.font.TextAttribute;
import java.awt.font.TextLayout;
import java.awt.image.BufferedImage;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

import java.text.AttributedString;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Génère le PV global des commissions au format PDF.
 * Le document contient toujours l'ensemble des résultats,
 * indépendamment des filtres affichés dans l'interface.
 * Il s'agit d'un rapport consolidé généré automatiquement,
 * sans signature.
 */
@Service
@RequiredArgsConstructor
public class PvGlobalPdfService {

    private static final DateTimeFormatter FORMAT_DATE =
            DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static final DateTimeFormatter FORMAT_DATE_HEURE =
            DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm");

    private static final String[] ENTETES = {
            "N° comm.", "CED", "Laboratoire", "Sujet",
            "Professeur encadrant", "Candidat", "Décision"
    };

    private static final float[] LARGEURS = {
            50, 110, 120, 170, 110, 120, 102
    };

    private final PvGlobalService pvGlobalService;

    public byte[] genererPdf() throws IOException {

        PvGlobalResponse pv = pvGlobalService.getPvGlobal();

        try (
                PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()
        ) {

            MiseEnPage page = new MiseEnPage(document);

            try {

                page.nouvellePage();

                page.texte("PV global des commissions", 15, true, MiseEnPage.BLEU);

                page.texte(
                        "Rapport consolidé généré automatiquement le "
                                + LocalDateTime.now().format(FORMAT_DATE_HEURE)
                                + ". Ce document ne constitue pas un procès-verbal "
                                + "officiellement authentifié et ne comporte aucune signature.",
                        10, false, Color.GRAY
                );

                page.espace(6);

                PvGlobalResponse.Compteurs c = pv.getCompteurs();

                page.texte(
                        "Commissions : " + c.getCommissions()
                                + "    Évaluations : " + c.getEvaluations()
                                + "    Admis LP : " + c.getAdmisLp()
                                + "    Liste d'attente LA : " + c.getListeAttente()
                                + "    Refusés : " + c.getRefuses()
                                + "    Non décidées : " + c.getNonDecidees(),
                        11, true, Color.DARK_GRAY
                );

                if (pv.getIncoherences() != null && !pv.getIncoherences().isEmpty()) {

                    page.espace(4);

                    page.texte(
                            "Incohérences détectées entre le CED du laboratoire et celui "
                                    + "de la formation doctorale (données non modifiées) :",
                            10, true, MiseEnPage.ORANGE
                    );

                    for (String incoherence : pv.getIncoherences()) {
                        page.texte("- " + incoherence, 9, false, Color.DARK_GRAY);
                    }
                }

                page.espace(10);

                Map<Long, List<PvGlobalResponse.LignePv>> lignesParCommission =
                        new LinkedHashMap<>();

                for (PvGlobalResponse.LignePv ligne : pv.getLignes()) {
                    lignesParCommission
                            .computeIfAbsent(ligne.getCommissionId(), k -> new ArrayList<>())
                            .add(ligne);
                }

                if (pv.getCommissions().isEmpty()) {
                    page.texte("Aucune commission enregistrée.", 10, false, Color.GRAY);
                }

                for (PvGlobalResponse.CommissionPv commission : pv.getCommissions()) {

                    page.assurerEspace(60);

                    page.texte(
                            "Commission n° " + commission.getCommissionId()
                                    + " — " + (commission.getDateCommission() != null
                                    ? commission.getDateCommission().format(FORMAT_DATE)
                                    : "-")
                                    + (commission.getHeure() != null
                                    ? " à " + commission.getHeure()
                                    : "")
                                    + " — " + valeur(commission.getLieu())
                                    + " — Statut : " + statut(commission.getStatut()),
                            11, true, MiseEnPage.BLEU
                    );

                    page.texte(
                            "Laboratoire : " + valeur(commission.getLaboratoire())
                                    + "    CED : " + valeur(commission.getCed()),
                            10, false, Color.DARK_GRAY
                    );

                    List<PvGlobalResponse.LignePv> lignes =
                            lignesParCommission.getOrDefault(
                                    commission.getCommissionId(),
                                    List.of()
                            );

                    if (lignes.isEmpty()) {

                        page.texte("Aucune évaluation enregistrée.", 10, false, Color.GRAY);

                    } else {

                        page.debutTableau(ENTETES, LARGEURS);

                        for (PvGlobalResponse.LignePv ligne : lignes) {

                            page.ligneTableau(new String[]{
                                    String.valueOf(ligne.getCommissionId()),
                                    valeur(ligne.getCed()) + (ligne.isIncoherenceCed() ? " (*)" : ""),
                                    valeur(ligne.getLaboratoire()),
                                    valeur(ligne.getSujet()),
                                    valeur(ligne.getProfesseurEncadrant()),
                                    valeur(ligne.getCandidat()),
                                    decision(ligne)
                            });
                        }

                        page.finTableau();
                    }

                    page.espace(12);
                }

                if (pv.getIncoherences() != null && !pv.getIncoherences().isEmpty()) {
                    page.texte(
                            "(*) CED du laboratoire différent de celui de la formation doctorale du sujet.",
                            9, false, Color.GRAY
                    );
                }

                page.terminerPage();

            } finally {

                page.fermer();
            }

            document.save(output);

            return output.toByteArray();
        }
    }

    private static String decision(PvGlobalResponse.LignePv ligne) {

        return switch (ligne.getCategorieDecision()) {
            case PvGlobalService.LP -> "LP";
            case PvGlobalService.LA -> "LA";
            case PvGlobalService.REFUSE -> "Refusé";
            case PvGlobalService.NON_DECIDEE -> "Non décidée";
            default -> valeur(ligne.getDecision());
        };
    }

    private static String statut(String statut) {

        if (statut == null) {
            return "-";
        }

        return switch (statut) {
            case "EN_ATTENTE" -> "En attente";
            case "VALIDEE" -> "Validée";
            case "ANNULEE" -> "Annulée";
            default -> statut;
        };
    }

    private static String valeur(Object objet) {

        return objet == null || objet.toString().isBlank()
                ? "-"
                : objet.toString();
    }

    // ==========================================
    // Mise en page : A4 paysage, rendu texte via AWT
    // (même approche que le rapport de commission existant)
    // ==========================================

    private static class MiseEnPage {

        static final Color BLEU = new Color(25, 71, 135);

        static final Color ORANGE = new Color(180, 95, 6);

        private static final Color FOND_ENTETE = new Color(232, 238, 247);

        private static final Color BORDURE = new Color(200, 206, 214);

        private static final int LARGEUR = 842;

        private static final int HAUTEUR = 595;

        private static final int MARGE = 30;

        private static final int BAS = HAUTEUR - 40;

        private static final int SCALE = 2;

        private static final int PADDING = 4;

        private final PDDocument document;

        private BufferedImage image;

        private Graphics2D graphics;

        private float y;

        private int numeroPage = 0;

        private String[] enteteCourant;

        private float[] largeursCourantes;

        MiseEnPage(PDDocument document) {
            this.document = document;
        }

        void nouvellePage() throws IOException {

            terminerPage();

            numeroPage++;

            image = new BufferedImage(
                    LARGEUR * SCALE,
                    HAUTEUR * SCALE,
                    BufferedImage.TYPE_INT_RGB
            );

            graphics = image.createGraphics();
            graphics.scale(SCALE, SCALE);
            graphics.setRenderingHint(
                    RenderingHints.KEY_TEXT_ANTIALIASING,
                    RenderingHints.VALUE_TEXT_ANTIALIAS_ON
            );
            graphics.setRenderingHint(
                    RenderingHints.KEY_ANTIALIASING,
                    RenderingHints.VALUE_ANTIALIAS_ON
            );

            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, LARGEUR, HAUTEUR);

            graphics.setColor(BLEU);
            graphics.setFont(new Font("Dialog", Font.BOLD, 14));
            graphics.drawString("Université Sidi Mohamed Ben Abdellah - Fès", MARGE, 35);

            graphics.setFont(new Font("Dialog", Font.PLAIN, 11));
            graphics.drawString("eDoctorat - Pôle des études doctorales", MARGE, 52);

            graphics.drawLine(MARGE, 62, LARGEUR - MARGE, 62);

            graphics.setColor(Color.GRAY);
            graphics.setFont(new Font("Dialog", Font.PLAIN, 9));
            graphics.drawString(
                    "PV global - rapport consolidé généré automatiquement, non signé",
                    MARGE,
                    HAUTEUR - 18
            );
            graphics.drawString("Page " + numeroPage, LARGEUR - MARGE - 45, HAUTEUR - 18);

            y = 80;
        }

        void espace(float hauteur) {
            y += hauteur;
        }

        void assurerEspace(float hauteur) throws IOException {
            if (y + hauteur > BAS) {
                nouvellePage();
            }
        }

        void texte(String texte, int taille, boolean gras, Color couleur) throws IOException {

            Font font = new Font("Dialog", gras ? Font.BOLD : Font.PLAIN, taille);

            for (TextLayout layout : decouper(nettoyer(texte), font, LARGEUR - 2 * MARGE)) {

                float hauteur = layout.getAscent() + layout.getDescent() + layout.getLeading();

                if (y + hauteur > BAS) {
                    nouvellePage();
                }

                graphics.setColor(couleur);

                y += layout.getAscent();
                layout.draw(graphics, MARGE, y);
                y += layout.getDescent() + layout.getLeading() + 3;
            }
        }

        void debutTableau(String[] entetes, float[] largeurs) throws IOException {

            enteteCourant = entetes;
            largeursCourantes = largeurs;

            dessinerLigne(entetes, true);
        }

        void ligneTableau(String[] cellules) throws IOException {
            dessinerLigne(cellules, false);
        }

        void finTableau() {
            enteteCourant = null;
            largeursCourantes = null;
        }

        private void dessinerLigne(String[] cellules, boolean entete) throws IOException {

            Font font = new Font("Dialog", entete ? Font.BOLD : Font.PLAIN, 9);

            List<List<TextLayout>> contenus = mesurer(cellules, font);
            float hauteurLigne = hauteur(contenus);

            if (y + hauteurLigne > BAS) {

                nouvellePage();

                if (!entete && enteteCourant != null) {
                    Font fontEntete = new Font("Dialog", Font.BOLD, 9);
                    List<List<TextLayout>> contenuEntete = mesurer(enteteCourant, fontEntete);
                    dessinerCellules(contenuEntete, hauteur(contenuEntete), true);
                }

                // Les mesures dépendent du contexte graphique de la page.
                contenus = mesurer(cellules, font);
                hauteurLigne = hauteur(contenus);
            }

            dessinerCellules(contenus, hauteurLigne, entete);
        }

        private List<List<TextLayout>> mesurer(String[] cellules, Font font) {

            List<List<TextLayout>> contenus = new ArrayList<>();

            for (int i = 0; i < cellules.length; i++) {
                contenus.add(decouper(
                        nettoyer(cellules[i]),
                        font,
                        largeursCourantes[i] - 2 * PADDING
                ));
            }

            return contenus;
        }

        private static float hauteur(List<List<TextLayout>> contenus) {

            float max = 0;

            for (List<TextLayout> lignes : contenus) {
                float h = 0;
                for (TextLayout layout : lignes) {
                    h += layout.getAscent() + layout.getDescent() + layout.getLeading();
                }
                max = Math.max(max, h);
            }

            return max + 2 * PADDING;
        }

        private void dessinerCellules(
                List<List<TextLayout>> contenus,
                float hauteurLigne,
                boolean entete
        ) {

            float x = MARGE;

            for (int i = 0; i < contenus.size(); i++) {

                float largeur = largeursCourantes[i];

                if (entete) {
                    graphics.setColor(FOND_ENTETE);
                    graphics.fill(new java.awt.geom.Rectangle2D.Float(x, y, largeur, hauteurLigne));
                }

                graphics.setColor(BORDURE);
                graphics.draw(new java.awt.geom.Rectangle2D.Float(x, y, largeur, hauteurLigne));

                graphics.setColor(entete ? BLEU : Color.DARK_GRAY);

                float yTexte = y + PADDING;

                for (TextLayout layout : contenus.get(i)) {
                    yTexte += layout.getAscent();
                    layout.draw(graphics, x + PADDING, yTexte);
                    yTexte += layout.getDescent() + layout.getLeading();
                }

                x += largeur;
            }

            y += hauteurLigne;
        }

        private List<TextLayout> decouper(String texte, Font font, float largeur) {

            AttributedString attribue = new AttributedString(texte);
            attribue.addAttribute(TextAttribute.FONT, font);

            LineBreakMeasurer measurer = new LineBreakMeasurer(
                    attribue.getIterator(),
                    graphics.getFontRenderContext()
            );

            List<TextLayout> lignes = new ArrayList<>();

            while (measurer.getPosition() < texte.length()) {
                lignes.add(measurer.nextLayout(largeur));
            }

            return lignes;
        }

        private static String nettoyer(String texte) {

            String contenu = texte == null ? "" : texte.replaceAll("[\\p{Cntrl}]", " ");

            return contenu.isBlank() ? "-" : contenu;
        }

        void terminerPage() throws IOException {

            if (image == null) {
                return;
            }

            graphics.dispose();
            graphics = null;

            PDPage page = new PDPage(new PDRectangle(PDRectangle.A4.getHeight(), PDRectangle.A4.getWidth()));
            document.addPage(page);

            PDImageXObject pdfImage = LosslessFactory.createFromImage(document, image);

            try (PDPageContentStream contentStream = new PDPageContentStream(document, page)) {
                contentStream.drawImage(
                        pdfImage,
                        0,
                        0,
                        page.getMediaBox().getWidth(),
                        page.getMediaBox().getHeight()
                );
            }

            image = null;
        }

        void fermer() {

            if (graphics != null) {
                graphics.dispose();
                graphics = null;
            }

            image = null;
        }
    }
}
