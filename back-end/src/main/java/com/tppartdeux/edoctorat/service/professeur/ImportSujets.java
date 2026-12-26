package com.tppartdeux.edoctorat.service.professeur;

import com.tppartdeux.edoctorat.model.professeur.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.ByteBuffer;
import java.nio.charset.*;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ImportSujets {
    private final SujetService sujets;
    private final ProfesseurService professeurs;
    private final FormationDoctoraleService formations;

    public record Ligne(int numero, String titre, String responsable, String formation, String erreur) {}
    public record Bilan(List<Ligne> lignes, int importes, int rejetes) {}

    public static List<List<String>> lire(byte[] contenu) {
        String texte;
        try {
            texte = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(contenu)).toString()
                    .replaceFirst("^\uFEFF", "").replace("\r\n", "\n").replace('\r', '\n');
        } catch (CharacterCodingException e) {
            throw new IllegalArgumentException("Encodage UTF-8 requis");
        }
        List<List<String>> lignes = new ArrayList<>();
        List<String> ligne = new ArrayList<>();
        StringBuilder champ = new StringBuilder();
        boolean ouvert = false;
        boolean ferme = false;
        for (int i = 0; i <= texte.length(); i++) {
            char c = i == texte.length() ? '\n' : texte.charAt(i);
            if (c == 0) throw new IllegalArgumentException("Fichier binaire");
            if (ouvert) {
                if (c != '"') champ.append(c);
                else if (i + 1 < texte.length() && texte.charAt(i + 1) == '"') {
                    champ.append('"');
                    i++;
                } else {
                    ouvert = false;
                    ferme = true;
                }
            } else if (c == ',' || c == '\n') {
                ligne.add(champ.toString().strip());
                champ.setLength(0);
                ferme = false;
                if (c == '\n') {
                    if (i < texte.length() || ligne.size() > 1 || !ligne.getFirst().isEmpty()) lignes.add(ligne);
                    ligne = new ArrayList<>();
                }
            } else if (!ferme && c == '"' && champ.isEmpty()) ouvert = true;
            else if (ferme || c == '"') throw new IllegalArgumentException("Guillemets invalides, ligne " + (lignes.size() + 1));
            else champ.append(c);
            if (lignes.size() > 501 || ligne.size() > 5) throw new IllegalArgumentException("Maximum 500 sujets et 5 colonnes");
        }
        if (ouvert) throw new IllegalArgumentException("Guillemets non fermes, ligne " + (lignes.size() + 1));
        if (lignes.size() < 2 || !lignes.removeFirst().equals(List.of("titre", "description", "email_professeur",
                "email_codirecteur", "formation_doctorale"))) throw new IllegalArgumentException("En-tete invalide ou fichier vide");
        return lignes;
    }

    private Professeur identifier(List<Professeur> membres, String email) {
        List<Professeur> trouves = membres.stream().filter(p -> p.getUser() != null
                && email.equalsIgnoreCase(p.getUser().getEmail())).toList();
        if (trouves.size() != 1 || email.isBlank()) throw new IllegalArgumentException("Professeur inconnu ou ambigu");
        return trouves.getFirst();
    }

    @Transactional
    public Bilan importer(Professeur directeur, byte[] contenu, boolean confirmer) {
        List<List<String>> lignes = lire(contenu);
        var membres = professeurs.findAll().stream().filter(p -> p.getLabo() != null
                && p.getLabo().getDirecteur() != null && directeur.getId().equals(p.getLabo().getDirecteur().getId())).toList();
        var catalogue = formations.findAll();
        Set<String> titres = new HashSet<>();
        sujets.findAll().forEach(s -> titres.add(s.getProfesseur().getId() + ":" + s.getTitre().strip().toLowerCase(Locale.ROOT)));
        List<Ligne> apercu = new ArrayList<>();
        List<Sujet> valides = new ArrayList<>();
        int numero = 1;
        for (List<String> ligne : lignes) {
            numero++;
            try {
                if (ligne.size() != 5) throw new IllegalArgumentException("Cinq colonnes attendues");
                String titre = ligne.get(0);
                if (titre.isEmpty() || titre.length() > 255 || ligne.get(1).isEmpty() || ligne.get(4).isEmpty()) {
                    throw new IllegalArgumentException("Titre (255 maximum), description et formation obligatoires");
                }
                Professeur prof = identifier(membres, ligne.get(2));
                Professeur co = ligne.get(3).isEmpty() ? null : identifier(membres, ligne.get(3));
                if (co != null && co.getId().equals(prof.getId())) throw new IllegalArgumentException("Codirecteur identique");
                var matches = catalogue.stream().filter(formation -> formation.getCed() != null
                        && prof.getLabo().getCed() != null
                        && formation.getCed().getId().equals(prof.getLabo().getCed().getId()))
                        .filter(formation -> ligne.get(4).equalsIgnoreCase(formation.getTitre())
                        || ligne.get(4).equals(formation.getId().toString())).toList();
                if (matches.size() != 1) throw new IllegalArgumentException("Formation inconnue ou ambigue");
                if (!titres.add(prof.getId() + ":" + titre.toLowerCase(Locale.ROOT))) {
                    throw new IllegalArgumentException("Doublon pour ce responsable");
                }
                valides.add(Sujet.builder().titre(titre).description(ligne.get(1)).professeur(prof)
                        .coDirecteur(co).formationDoctorale(matches.getFirst()).publier(false).build());
                apercu.add(new Ligne(numero, titre, ligne.get(2), matches.getFirst().getTitre(), ""));
            } catch (IllegalArgumentException e) {
                apercu.add(new Ligne(numero, ligne.getFirst(), "", "", e.getMessage()));
            }
        }
        int erreurs = lignes.size() - valides.size();
        int importes = 0;
        if (confirmer && erreurs == 0) {
            valides.forEach(sujets::create);
            importes = valides.size();
        }
        return new Bilan(apercu, importes, erreurs);
    }
}
