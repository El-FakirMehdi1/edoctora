package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.dto.professeur.RapportCommissionResponse;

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

@Service
@RequiredArgsConstructor
public class RapportCommissionPdfService {

    private final RapportCommissionService rapportCommissionService;

    public byte[] genererPdf(Long commissionId) throws IOException {

        RapportCommissionResponse rapport =
                rapportCommissionService
                        .getRapportByCommission(commissionId);

        try (
                PDDocument document = new PDDocument();
                ByteArrayOutputStream output =
                        new ByteArrayOutputStream()
        ) {

            PdfLayout layout = new PdfLayout(document);

            try {

                layout.nouvellePage();

                layout.ligne(
                        "Rapport des résultats de la commission",
                        true
                );

                layout.ligne(
                        "Document généré automatiquement - Non signé",
                        false
                );

                layout.separateur();

                layout.ligne(
                        "Commission N° : " + rapport.getCommissionId(),
                        true
                );

                layout.ligne(
                        "Date : " + valeur(rapport.getDateCommission()),
                        false
                );

                layout.ligne(
                        "Heure : " + valeur(rapport.getHeure()),
                        false
                );

                layout.ligne(
                        "Lieu : " + valeur(rapport.getLieu()),
                        false
                );

                layout.ligne(
                        "Statut : " + valeur(
                                rapport.getStatutCommission()
                        ),
                        false
                );

                layout.ligne(
                        "Nombre d'évaluations : "
                                + rapport.getNombreEvaluations(),
                        false
                );

                layout.ligne(
                        "Résultats validés : "
                                + rapport.getNombreResultatsValides(),
                        false
                );

                layout.separateur();

                layout.ligne("Résultats des candidats", true);

                if (rapport.getResultats().isEmpty()) {

                    layout.ligne(
                            "Aucune évaluation enregistrée.",
                            false
                    );

                } else {

                    int numero = 1;

                    for (
                            RapportCommissionResponse.ResultatCommission
                                    resultat : rapport.getResultats()
                    ) {

                        layout.ligne(
                                "Candidat N° " + numero,
                                true
                        );

                        layout.ligne(
                                "Nom et prénom : "
                                        + valeur(resultat.getNomCandidat())
                                        + " "
                                        + valeur(resultat.getPrenomCandidat()),
                                false
                        );

                        layout.ligne(
                                "Sujet : "
                                        + valeur(resultat.getSujet()),
                                false
                        );

                        layout.ligne(
                                "Formation doctorale : "
                                        + valeur(
                                        resultat.getFormationDoctorale()
                                ),
                                false
                        );

                        layout.ligne(
                                "Note du dossier : "
                                        + valeur(resultat.getNoteDossier()),
                                false
                        );

                        layout.ligne(
                                "Note de l'entretien : "
                                        + valeur(resultat.getNoteEntretien()),
                                false
                        );

                        layout.ligne(
                                "Décision : "
                                        + valeur(resultat.getDecision()),
                                true
                        );

                        layout.ligne(
                                "Résultat validé : "
                                        + (
                                        Boolean.TRUE.equals(
                                                resultat.getValider()
                                        ) ? "Oui" : "Non"
                                ),
                                false
                        );

                        layout.ligne(
                                "Résultat publié : "
                                        + (
                                        Boolean.TRUE.equals(
                                                resultat.getPublier()
                                        ) ? "Oui" : "Non"
                                ),
                                false
                        );

                        layout.separateur();

                        numero++;
                    }
                }

                layout.ligne(
                        "État des évaluations : "
                                + (
                                rapport.isResultatsTousValides()
                                        ? "Toutes les évaluations enregistrées sont validées"
                                        : "Validation incomplète ou aucune évaluation"
                        ),
                        true
                );

                layout.ligne(
                        "Ce rapport ne constitue pas un procès-verbal signé.",
                        false
                );

                layout.terminerPage();

            } finally {

                layout.fermer();

            }

            document.save(output);

            return output.toByteArray();
        }
    }

    private static String valeur(Object objet) {

        return objet == null
                || objet.toString().isBlank()
                ? "-"
                : objet.toString();
    }

    // ==========================================
    // Mise en page du document PDF
    // ==========================================

    private static class PdfLayout {

        private static final int LARGEUR = 595;

        private static final int HAUTEUR = 842;

        private static final int MARGE = 40;

        private static final int SCALE = 2;

        private final PDDocument document;

        private BufferedImage image;

        private Graphics2D graphics;

        private float y;

        private int numeroPage = 0;

        PdfLayout(PDDocument document) {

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

            graphics.setColor(new Color(25, 71, 135));

            graphics.setFont(
                    new Font("Dialog", Font.BOLD, 15)
            );

            graphics.drawString(
                    "Université Sidi Mohamed Ben Abdellah - Fès",
                    MARGE,
                    45
            );

            graphics.setFont(
                    new Font("Dialog", Font.PLAIN, 12)
            );

            graphics.drawString(
                    "eDoctorat - Pôle des études doctorales",
                    MARGE,
                    65
            );

            graphics.drawLine(
                    MARGE,
                    78,
                    LARGEUR - MARGE,
                    78
            );

            graphics.setColor(Color.GRAY);

            graphics.setFont(
                    new Font("Dialog", Font.PLAIN, 10)
            );

            graphics.drawString(
                    "Page " + numeroPage,
                    LARGEUR - 90,
                    HAUTEUR - 25
            );

            y = 100;
        }

        void ligne(
                String texte,
                boolean gras
        ) throws IOException {

            String contenu = valeur(texte)
                    .replaceAll("[\\p{Cntrl}]", " ");

            Font font = new Font(
                    "Dialog",
                    gras ? Font.BOLD : Font.PLAIN,
                    12
            );

            if (font.canDisplayUpTo(contenu) != -1) {

                throw new IOException(
                        "Police incompatible avec certains caractères du rapport"
                );
            }

            AttributedString attributedString =
                    new AttributedString(contenu);

            attributedString.addAttribute(
                    TextAttribute.FONT,
                    font
            );

            LineBreakMeasurer measurer =
                    new LineBreakMeasurer(
                            attributedString.getIterator(),
                            graphics.getFontRenderContext()
                    );

            while (
                    measurer.getPosition() < contenu.length()
            ) {

                TextLayout textLayout =
                        measurer.nextLayout(
                                LARGEUR - 2 * MARGE
                        );

                float hauteurLigne =
                        textLayout.getAscent()
                                + textLayout.getDescent()
                                + textLayout.getLeading();

                if (
                        y + hauteurLigne > HAUTEUR - 55
                ) {

                    nouvellePage();
                }

                graphics.setColor(
                        gras
                                ? new Color(25, 71, 135)
                                : Color.DARK_GRAY
                );

                y += textLayout.getAscent();

                float x = textLayout.isLeftToRight()
                        ? MARGE
                        : LARGEUR - MARGE
                        - textLayout.getAdvance();

                textLayout.draw(graphics, x, y);

                y += textLayout.getDescent()
                        + textLayout.getLeading()
                        + 7;
            }
        }

        void separateur() throws IOException {

            if (y + 20 > HAUTEUR - 55) {

                nouvellePage();
            }

            graphics.setColor(new Color(210, 215, 222));

            graphics.drawLine(
                    MARGE,
                    (int) y,
                    LARGEUR - MARGE,
                    (int) y
            );

            y += 20;
        }

        void terminerPage() throws IOException {

            if (image == null) {

                return;
            }

            graphics.dispose();

            graphics = null;

            PDPage page = new PDPage(PDRectangle.A4);

            document.addPage(page);

            PDImageXObject pdfImage =
                    LosslessFactory.createFromImage(
                            document,
                            image
                    );

            try (
                    PDPageContentStream contentStream =
                            new PDPageContentStream(
                                    document,
                                    page
                            )
            ) {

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