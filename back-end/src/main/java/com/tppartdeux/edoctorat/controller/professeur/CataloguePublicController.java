package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.professeur.Ced;
import com.tppartdeux.edoctorat.repository.professeur.CedRepository;
import com.tppartdeux.edoctorat.repository.professeur.FormationDoctoraleRepository;
import com.tppartdeux.edoctorat.repository.professeur.LaboratoireRepository;
import com.tppartdeux.edoctorat.repository.professeur.SujetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CataloguePublicController {
    private final CedRepository centres;
    private final LaboratoireRepository laboratoires;
    private final FormationDoctoraleRepository formations;
    private final SujetRepository sujets;

    public record Centre(Long id, String titre) {}
    public record Unite(Long id, String titre, Long cedId, String etablissement) {}
    public record Offre(Long id, String titre, Long formationId, Long laboId) {}
    public record Catalogue(List<Centre> centres, List<Unite> laboratoires,
                            List<Unite> formations, List<Offre> sujets) {}

    private Long centreId(Ced centre) {
        return centre == null ? null : centre.getId();
    }

    @GetMapping("/api/public/catalogue")
    @Transactional(readOnly = true)
    public Catalogue catalogue() {
        return new Catalogue(
            centres.findAll().stream().map(c -> new Centre(c.getId(), c.getTitre())).toList(),
            laboratoires.findAll().stream().map(l -> new Unite(l.getId(), l.getNomLaboratoire(),
                    centreId(l.getCed()), l.getEtablissementId())).toList(),
            formations.findAll().stream().map(f -> new Unite(f.getId(), f.getTitre(),
                    centreId(f.getCed()), f.getEtablissementId())).toList(),
            sujets.findByPublier(true).stream().map(s -> {
                var labo = s.getProfesseur() == null ? null : s.getProfesseur().getLabo();
                var formation = s.getFormationDoctorale();
                return new Offre(s.getId(), s.getTitre(), formation == null ? null : formation.getId(),
                        labo == null ? null : labo.getId());
            }).toList()
        );
    }
}
