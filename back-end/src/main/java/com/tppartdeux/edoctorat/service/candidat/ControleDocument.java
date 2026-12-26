package com.tppartdeux.edoctorat.service.candidat;

import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;

final class ControleDocument {
    private ControleDocument() {}

    static void verifier(MultipartFile fichier, String extension) {
        try (InputStream in = fichier.getInputStream()) {
            if ("pdf".equals(extension)) {
                byte[] contenu = in.readAllBytes();
                String pdf = new String(contenu, java.nio.charset.StandardCharsets.ISO_8859_1);
                if (!pdf.startsWith("%PDF-") || !pdf.stripTrailing().endsWith("%%EOF")) {
                    throw new IllegalArgumentException("Contenu PDF invalide");
                }
            } else {
                try (var image = javax.imageio.ImageIO.createImageInputStream(in)) {
                    var lecteurs = javax.imageio.ImageIO.getImageReaders(image);
                    if (!lecteurs.hasNext()) throw new IllegalArgumentException("Format image invalide");
                    var lecteur = lecteurs.next();
                    try {
                        lecteur.setInput(image);
                        String format = lecteur.getFormatName().toLowerCase(java.util.Locale.ROOT);
                        if (!format.equals("jpg".equals(extension) ? "jpeg" : extension)
                                || (long) lecteur.getWidth(0) * lecteur.getHeight(0) > 16000000) {
                            throw new IllegalArgumentException("Image invalide ou trop grande");
                        }
                    } finally {
                        lecteur.dispose();
                    }
                }
            }
        } catch (IOException e) {
            throw new IllegalArgumentException("Lecture impossible", e);
        }
    }
}
