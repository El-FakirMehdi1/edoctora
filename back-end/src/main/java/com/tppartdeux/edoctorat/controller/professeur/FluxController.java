package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.professeur.*;
import com.tppartdeux.edoctorat.repository.professeur.*;
import com.tppartdeux.edoctorat.service.professeur.*;
import com.tppartdeux.edoctorat.service.auth.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/flux")
@PreAuthorize("hasAnyRole('PROFESSEUR','DIRECTEUR_LABO','DIRECTEUR_CED','DIRECTEUR_POLE')")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FluxController {
    private final UserService users;
    private final ProfesseurRepository profs;
    private final LaboratoireRepository labos;
    private final CommissionRepository commissions;
    private final CommissionService service;
    private final CommissionProfesseurRepository membres;
    private final ExaminerRepository examens;
    private final PeriodesAdmission periodes;
    private final InscriptionRepository inscriptions;

    record Ligne(Long id, FicheSujet sujet, Long commission, String candidat, Long candidatId,
                 Float dossier, Integer entretien, String decision, String etat, boolean publie,
                 boolean eligible, Instant datePublication) {}

    record Acces(String role, String username, Professeur prof) {
        boolean autorise(Laboratoire labo) {
            if (labo == null) return false;
            return switch(role) {
                case "pole" -> true;
                case "ced" -> labo.getCed()!=null && responsable(labo.getCed().getDirecteur());
                case "labo" -> responsable(labo.getDirecteur());
                case "professeur" -> true;
                default -> false;
            };
        }

        boolean responsable(Professeur p) {
            return p!=null && p.getUser()!=null && username.equals(p.getUser().getUsername());
        }
    }

    private Acces acces(String role, Authentication auth) {
        if (!Set.of("pole","ced","labo","professeur").contains(role)) throw interdit();
        String droit = "ROLE_" + ("professeur".equals(role) ? "" : "DIRECTEUR_") + role.toUpperCase(Locale.ROOT);
        if (auth.getAuthorities().stream().noneMatch(a -> droit.equals(a.getAuthority()))) throw interdit();
        var prof = users.findByUsername(auth.getName()).flatMap(profs::findByUser).orElse(null);
        if ("professeur".equals(role) && prof == null) throw interdit();
        return new Acces(role,auth.getName(),prof);
    }

    private ResponseStatusException interdit() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Périmètre non autorisé");
    }

    private void verifier(boolean ok, String raison) {
        if (!ok) throw new ResponseStatusException(HttpStatus.CONFLICT, raison);
    }

    private boolean autorise(Acces a, Commission c, Sujet s) {
        var labo = s.getProfesseur().getLabo();
        if (!a.autorise(c.getLabo()) || labo==null || !labo.getId().equals(c.getLabo().getId())) return false;
        return !"professeur".equals(a.role()) || a.responsable(s.getProfesseur())
                && membres.findByCommission(c).stream().anyMatch(m -> a.responsable(m.getProfesseur()));
    }

    private boolean complet(Examiner e) {
        return e.getCommission().getStatut()==StatutCommission.VALIDEE
                && Boolean.TRUE.equals(e.getSujet().getPublier())
                && e.getDecision()!=null && List.of(
                    "REJECT", "NOT_ADMIS", "LP", "LA", "ABSENT"
            ).contains(e.getDecision())
                && e.getNoteDossier()!=null && Float.isFinite(e.getNoteDossier()) && e.getNoteDossier()>=0 && e.getNoteDossier()<=20
                && e.getNoteEntretien()!=null && e.getNoteEntretien()>=0 && e.getNoteEntretien()<=20;
    }

    private String etat(Examiner e) {
        if (Boolean.TRUE.equals(e.getPublier())) return "Publié";
        if (!complet(e)) return "Incomplet";
        if (e.getTransmisCed()!=null) return "Validé CED";
        if (Boolean.TRUE.equals(e.getValider())) return "Validé labo";
        return e.getTransmisProf()!=null ? "Transmis" : "En saisie";
    }

    private Ligne ligne(Commission c, Sujet s, Examiner e) {
        var fiche = FicheSujet.of(s);
        if (e == null) return new Ligne(null,fiche,c.getId(),null,null,null,null,null,"Sans évaluation",false,false,null);
        var candidat = e.getCandidat();
        var u = candidat.getUser();
        return new Ligne(e.getId(),fiche,c.getId(),u.getFirstName()+" "+u.getLastName(),candidat.getId(),
                e.getNoteDossier(),e.getNoteEntretien(),e.getDecision(),etat(e),Boolean.TRUE.equals(e.getPublier()),
                e.getTransmisCed()!=null && Boolean.TRUE.equals(e.getValider()) && complet(e)
                    && !Boolean.TRUE.equals(e.getPublier()),e.getDatePublication());
    }

    @GetMapping("/{role}/resultats")
    public Map<String,Object> bilan(@PathVariable String role, Authentication auth) {
        var a = acces(role,auth);
        List<Ligne> lignes = new ArrayList<>();
        List<FicheSujet> catalogue = new ArrayList<>();
        for (var c : commissions.findAll()) {
            if (!a.autorise(c.getLabo())) continue;
            var evaluations = examens.findByCommission(c);
            for (var s : service.sujets(c, evaluations)) {
                if (!autorise(a,c,s)) continue;
                catalogue.add(FicheSujet.of(s));
                var groupe = evaluations.stream().filter(e -> s.getId().equals(e.getSujet().getId())).toList();
                if (groupe.isEmpty()) lignes.add(ligne(c,s,null));
                for (var e : groupe) lignes.add(ligne(c,s,e));
            }
        }
        lignes.sort(Comparator.comparing(Ligne::commission).thenComparing(r -> r.sujet().id())
                .thenComparing(Ligne::candidatId, Comparator.nullsLast(Long::compareTo)));
        var perimetre = labos.findAll().stream().filter(a::autorise)
                .filter(l -> !"professeur".equals(role) || catalogue.stream().anyMatch(f -> l.getId().equals(f.laboId())))
                .map(l -> Map.of("id",l.getId(),"nom",l.getNomLaboratoire(),"ced",l.getCed()==null?"—":l.getCed().getTitre())).toList();
        return Map.of("lignes", lignes, "laboratoires",perimetre);
    }

    @PostMapping("/{role}/transmettre/{commission}/{sujet}")
    @Transactional
    public Map<String,Integer> transmettre(@PathVariable String role,@PathVariable Long commission,
                                            @PathVariable Long sujet, Authentication auth) {
        var a = acces(role,auth);
        if (role.equals("pole")) throw interdit();
        var c = commissions.verrouiller(commission).orElseThrow(this::interdit);
        var tous = examens.findByCommission(c);
        var s = service.sujets(c,tous).stream().filter(x -> x.getId().equals(sujet)).findFirst().orElseThrow(this::interdit);
        if (!autorise(a,c,s)) throw interdit();
        var groupe = tous.stream().filter(e -> sujet.equals(e.getSujet().getId())).toList();
        verifier(!groupe.isEmpty(), "Aucune évaluation");
        if (role.equals("professeur")) periodes.exiger("NOTES");
        var date = Instant.now();
        for (var e : groupe) {
            em.refresh(e,jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
            verifier(complet(e) && !Boolean.TRUE.equals(e.getPublier()),"Notes ou décision manquantes, sujet non publié ou section verrouillée");
            switch (role) {
                case "professeur" -> {
                    verifier(!Boolean.TRUE.equals(e.getValider()), "Déjà validé");
                    if (e.getTransmisProf()==null) e.setTransmisProf(date);
                }
                case "labo" -> {
                    verifier(e.getTransmisProf()!=null,"Transmission du professeur manquante");
                    e.setValider(true);
                }
                case "ced" -> {
                    verifier(Boolean.TRUE.equals(e.getValider()),"Validation du laboratoire manquante");
                    if (e.getTransmisCed()==null) e.setTransmisCed(date);
                }
                default -> throw interdit();
            }
        }
        return Map.of("total",groupe.size());
    }

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager em;
}