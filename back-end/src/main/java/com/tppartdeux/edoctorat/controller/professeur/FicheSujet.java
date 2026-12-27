package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.professeur.Sujet;

public record FicheSujet(Long id, String titre, String description, Long profId, String professeur,
                         Long laboId, String laboratoire, Long cedId, String ced, Long formationId,
                         String formation, java.time.LocalDateTime dateDepot, boolean publie, boolean eligible) {
    public static FicheSujet of(Sujet s) {
        var p = s.getProfesseur();
        var u = p.getUser();
        var l = p.getLabo();
        var c = l == null ? null : l.getCed();
        var f = s.getFormationDoctorale();
        boolean publie = Boolean.TRUE.equals(s.getPublier());
        return new FicheSujet(s.getId(), s.getTitre(), s.getDescription(), p.getId(),
                u == null ? "-" : u.getFirstName() + " " + u.getLastName(),
                l == null ? null : l.getId(), l == null ? null : l.getNomLaboratoire(),
                c == null ? null : c.getId(), c == null ? null : c.getTitre(),
                f == null ? null : f.getId(), f == null ? null : f.getTitre(), s.getDateDepot(), publie,
                !publie && !s.getTitre().isBlank() && u != null && c != null && f != null
                        && f.getCed() != null && c.getId().equals(f.getCed().getId()));
    }
}