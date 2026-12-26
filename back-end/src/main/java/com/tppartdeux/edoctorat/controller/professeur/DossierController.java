package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.candidat.*;
import com.tppartdeux.edoctorat.service.candidat.*;
import com.tppartdeux.edoctorat.service.professeur.*;
import com.tppartdeux.edoctorat.service.auth.UserService;
import com.tppartdeux.edoctorat.service.DtoMapperService;
import java.util.*;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('PROFESSEUR','DIRECTEUR_LABO','SCOLARITE')")
@org.springframework.transaction.annotation.Transactional(readOnly = true)
public class DossierController {
    private final CandidatService candidatService;
    private final ProfesseurService professeurService;
    private final UserService userService;
    private final PostulerService postulerService;
    private final CommissionService commissionService;
    private final ExaminerService examinerService;
    private final InscriptionService inscriptionService;
    private final DiplomeService diplomes;
    private final AnnexeService annexes;
    private final DiplomeFileService fichiers;
    private final CandidatFileService documents;
    private final DtoMapperService dtoMapper;

    private boolean role(Authentication auth, String role) {
        return auth.getAuthorities().stream().anyMatch(a -> ("ROLE_" + role).equals(a.getAuthority()));
    }

    private Candidat autoriser(String cne, Authentication auth) {
        Candidat candidat = candidatService.findByCne(cne).orElseThrow(this::introuvable);
        if (role(auth, "SCOLARITE") && !inscriptionService.findByCandidat(candidat).isEmpty()) return candidat;
        var prof = userService.findByUsername(auth.getName()).flatMap(professeurService::findByUser)
                .orElseThrow(this::introuvable);
        Set<Long> sujets = new HashSet<>();
        if (role(auth, "PROFESSEUR")) {
            for (var c : commissionService.findByProfesseur(prof)) {
                commissionService.sujets(c, examinerService.findByCommission(c)).forEach(s -> sujets.add(s.getId()));
            }
        }
        for (var demande : postulerService.findByCandidat(candidat)) {
            var sujet = demande.getSujet();
            var responsable = sujet.getProfesseur();
            if (role(auth, "PROFESSEUR") && (sujets.contains(sujet.getId())
                    || prof.getId().equals(responsable.getId()))) return candidat;
            var labo = responsable.getLabo();
            if (role(auth, "DIRECTEUR_LABO") && labo != null && labo.getDirecteur() != null
                    && prof.getId().equals(labo.getDirecteur().getId())) return candidat;
        }
        throw introuvable();
    }

    private ResponseStatusException introuvable() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @GetMapping("/get-candidat-by-cne/{cne}")
    public Object details(@PathVariable String cne, Authentication auth) {
        var response = dtoMapper.toCandidatResponse(autoriser(cne, auth));
        response.setPathCv(null);
        response.setPathPhoto(null);
        return response;
    }

    @GetMapping("/get-candidat-diplome-by-cne/{cne}")
    public Map<String, ?> parcours(@PathVariable String cne, Authentication auth) {
        return Map.of("results", diplomes.findByCandidat(autoriser(cne, auth)).stream()
                .map(d -> dtoMapper.toDiplomeResponse(d, List.of())).toList());
    }

    @GetMapping("/dossiers/{cne}/documents")
    public List<Piece> pieces(@PathVariable String cne, Authentication auth) {
        Candidat candidat = autoriser(cne, auth);
        List<Piece> reponse = new ArrayList<>();
        if (candidat.getPathCv() != null) reponse.add(new Piece("cv", "CV"));
        if (candidat.getPathPhoto() != null) reponse.add(new Piece("photo", "Photo"));
        for (var diplome : diplomes.findByCandidat(candidat)) {
            for (var annexe : annexes.findByDiplome(diplome)) {
                if (List.of("DIPLOME", "RELEVE").contains(annexe.getTypeAnnexe())) {
                    reponse.add(new Piece(diplome.getId() + "/" + annexe.getTypeAnnexe(),
                            annexe.getTypeAnnexe() + " - " + diplome.getIntitule()));
                }
            }
        }
        return reponse;
    }

    public record Piece(String cle, String libelle) {}

    @GetMapping({"/dossiers/{cne}/documents/{type}", "/dossiers/{cne}/documents/{id}/{type}"})
    public ResponseEntity<Resource> fichier(@PathVariable String cne, @PathVariable String type,
            @PathVariable(required = false) Long id, Authentication auth) throws IOException {
        Candidat candidat = autoriser(cne, auth);
        try {
            Resource contenu;
            if (id == null) {
                contenu = documents.document(candidat, type);
            } else {
                var diplome = diplomes.findByCandidat(candidat).stream().filter(d -> id.equals(d.getId()))
                        .findFirst().orElseThrow(this::introuvable);
                contenu = fichiers.document(diplome, type);
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                            .filename(type.toLowerCase(Locale.ROOT) + (type.equals("photo") ? "."
                                    + org.springframework.util.StringUtils.getFilenameExtension(contenu.getFilename()) : ".pdf"))
                            .build().toString())
                    .body(contenu);
        } catch (java.io.FileNotFoundException | NoSuchElementException | IllegalArgumentException e) {
            throw introuvable();
        }
    }
}
