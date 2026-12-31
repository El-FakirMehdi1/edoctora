package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.professeur.Sujet;

public record FicheSujet(Long id, String titre, String description, Long profId, String professeur,
                         Long laboId, String laboratoire, Long cedId, String ced, Long formationId,
                         String formation, java.time.LocalDateTime dateDepot, boolean publie, boolean eligible) {
    public static FicheSujet of(Sujet s) {
        var p = s.getProfesseur();
        var u = p == null ? null : p.getUser();
        var l = p == null ? null : p.getLabo();
        var c = l == null ? null : l.getCed();
        var f = s.getFormationDoctorale();
        boolean publie = Boolean.TRUE.equals(s.getPublier());
        return new FicheSujet(s.getId(), s.getTitre(), s.getDescription(), p == null ? null : p.getId(),
                u == null ? "-" : u.getFirstName() + " " + u.getLastName(),
                l == null ? null : l.getId(), l == null ? null : l.getNomLaboratoire(),
                c == null ? null : c.getId(), c == null ? null : c.getTitre(),
                f == null ? null : f.getId(), f == null ? null : f.getTitre(), s.getDateDepot(), publie,
                !publie && refusPublication(s) == null);
    }

    public static String refusPublication(Sujet sujet) {
        if (sujet.getTitre() == null || sujet.getTitre().isBlank()) return "Le titre du sujet est obligatoire.";
        var prof = sujet.getProfesseur();
        if (prof == null || prof.getUser() == null) return "Le professeur du sujet doit avoir un compte.";
        if (prof.getLabo() == null || prof.getLabo().getCed() == null)
            return "Le laboratoire du professeur doit être rattaché à un CED.";
        var formation = sujet.getFormationDoctorale();
        if (formation == null || formation.getCed() == null)
            return "La formation doctorale du sujet doit être rattachée à un CED.";
        if (!prof.getLabo().getCed().getId().equals(formation.getCed().getId()))
            return "La formation doctorale et le laboratoire du professeur relèvent de CED différents.";
        return null;
    }
}