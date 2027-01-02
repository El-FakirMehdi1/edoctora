package com.tppartdeux.edoctorat.controller.professeur;

import com.tppartdeux.edoctorat.model.professeur.*;
import org.springframework.http.ResponseEntity;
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
    private final com.tppartdeux.edoctorat.service.candidat.NotificationService notificationService;
    private void publierResultat(Examiner examen) {
        String type = "RESULTAT_" + examen.getDecision();
        examen.setPublier(true);
        examen.setDatePublication(Instant.now());
        boolean existe = notificationService.findByCandidat(examen.getCandidat()).stream()
                .anyMatch(n -> type.equals(n.getType()) && n.getSujet() != null && n.getCommission() != null
                        && n.getSujet().getId().equals(examen.getSujet().getId())
                        && n.getCommission().getId().equals(examen.getCommission().getId()));
        if (!existe) notificationService.create(com.tppartdeux.edoctorat.model.candidat.Notification.builder()
                .candidat(examen.getCandidat()).sujet(examen.getSujet()).commission(examen.getCommission())
                .type(type).build());
    }

    private final UserService users;
    private final ProfesseurRepository profs;
    private final LaboratoireRepository labos;
    private final CommissionRepository commissions;
    private final CommissionService service;
    private final CommissionProfesseurRepository membres;
    private final ExaminerRepository examens;
    private final PeriodesAdmission periodes;
    private final InscriptionRepository inscriptions;
    private final SujetRepository sujets;
    private final com.tppartdeux.edoctorat.repository.candidat.PostulerRepository postulations;

    record Parcours(FicheSujet sujet,Long candidatId,String candidat,Boolean confirme,Boolean inscrit) {}

    // Une fiche par sujet pour les sélecteurs, sans charger les dossiers des candidats.
    @GetMapping("/{role}/catalogue")
    public List<FicheSujet> catalogue(@PathVariable String role, Authentication auth) {
        var a = acces(role,auth);
        return sujets.findAll().stream().filter(s -> {
            var p = s.getProfesseur();
            if (p==null || !a.autorise(p.getLabo())) return false;
            if ("professeur".equals(role) && !a.responsable(p)) return false;
            var f = s.getFormationDoctorale();
            return !"ced".equals(role) || f!=null && f.getCed()!=null && a.responsable(f.getCed().getDirecteur());
        }).map(FicheSujet::of).toList();
    }

    @GetMapping("/{role}/parcours")
    public List<Parcours> parcours(@PathVariable String role,Authentication auth) {
        var catalogue = catalogue(role,auth).stream()
                .collect(Collectors.toMap(FicheSujet::id,java.util.function.Function.identity()));
        var valides = inscriptions.findByValider(true).stream()
                .map(i -> i.getSujet().getId()+"/"+i.getCandidat().getId()).collect(Collectors.toSet());
        List<Parcours> lignes = new ArrayList<>();
        Set<Long> demandes = new HashSet<>();
        for(var p: postulations.findAll()) {
            var fiche = catalogue.get(p.getSujet().getId());
            if(fiche==null) continue;
            var c = p.getCandidat();
            var u = c.getUser();
            lignes.add(new Parcours(fiche,c.getId(),u.getFirstName()+" "+u.getLastName(),p.getConfirmed(),
                    valides.contains(fiche.id()+"/"+c.getId())));
            demandes.add(fiche.id());
        }
        for (var s:catalogue.values()) if (!demandes.contains(s.id())) lignes.add(new Parcours(s,null,null,false,false));
        lignes.sort(Comparator.comparing((Parcours p) -> p.sujet().id())
                .thenComparing(Parcours::candidatId,Comparator.nullsLast(Long::compareTo)));
        return lignes;
    }

    record Ligne(Long id, FicheSujet sujet, Long commission, String candidat, Long candidatId,
                 Float dossier, Integer entretien, String decision, String etat, boolean publie,
                 boolean eligible, Instant datePublication, String cne) {}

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
        if ("labo".equals(role) && (prof==null || labos.findByDirecteur(prof).isEmpty())) throw interdit();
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
        if ("ced".equals(a.role()) && (s.getFormationDoctorale()==null || s.getFormationDoctorale().getCed()==null
                || !a.responsable(s.getFormationDoctorale().getCed().getDirecteur()))) return false;
        if (!a.autorise(c.getLabo()) || labo==null || !labo.getId().equals(c.getLabo().getId())) return false;
        return !"professeur".equals(a.role()) || a.responsable(s.getProfesseur())
                && membres.findByCommission(c).stream().anyMatch(m -> a.responsable(m.getProfesseur()));
    }

    private String etat(Examiner e) {
        if (Boolean.TRUE.equals(e.getPublier())) return "Publié";
        if (!e.complet()) return "Incomplet";
        if (Boolean.TRUE.equals(e.getValider())) return "Validé labo";
        return e.getTransmisProf()!=null ? "Transmis" : "En saisie";
    }

    private Ligne ligne(Commission c, Sujet s, Examiner e) {
        return ligne(c, s, e, false);
    }

    private Ligne ligne(Commission c, Sujet s, Examiner e, boolean professeur) {
        var fiche = FicheSujet.of(s);
        var candidat = e.getCandidat();
        var u = candidat.getUser();
        return new Ligne(e.getId(),fiche,c.getId(),u.getFirstName()+" "+u.getLastName(),candidat.getId(),
                e.getNoteDossier(),e.getNoteEntretien(),e.getDecision(),etat(e),Boolean.TRUE.equals(e.getPublier()),
                e.valideLabo()
                    && !Boolean.TRUE.equals(e.getPublier()),e.getDatePublication(), professeur ? candidat.getCne() : null);
    }

    @GetMapping("/{role}/resultats")
    public Map<String,Object> bilan(@PathVariable String role, Authentication auth) {
        var a = acces(role,auth);
        List<Ligne> lignes = new ArrayList<>();
        for (var c : commissions.findAll()) {
            if (!a.autorise(c.getLabo())) continue;
            if ("professeur".equals(role) && membres.findByCommission(c).stream()
                    .noneMatch(m -> a.responsable(m.getProfesseur()))) continue;
            var evaluations = examens.findByCommission(c);
            for (var s : service.sujets(c, evaluations)) {
                if (!autorise(a,c,s)) continue;

                var groupe = evaluations.stream().filter(e -> s.getId().equals(e.getSujet().getId())).toList();
                if (groupe.isEmpty()) continue;
                for (var e : groupe) {
                    if (role.equals("professeur") || (role.equals("labo") ? e.transmis() : e.valideLabo())) {
                        lignes.add(ligne(c,s,e,role.equals("professeur")));
                    }
                }
            }
        }
        lignes.sort(Comparator.comparing(Ligne::commission).thenComparing(r -> r.sujet().id())
                .thenComparing(Ligne::candidatId, Comparator.nullsLast(Long::compareTo)));
        return Map.of("lignes", lignes);
    }

    @PostMapping("/{role}/transmettre/{commission}/{sujet}")
    @Transactional
    public Map<String,Integer> transmettre(@PathVariable String role,@PathVariable Long commission,
                                            @PathVariable Long sujet, Authentication auth) {
        var a = acces(role,auth);
        if (!Set.of("professeur","labo").contains(role)) throw interdit();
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
            verifier(e.complet() && !Boolean.TRUE.equals(e.getPublier()),"Notes ou décision manquantes, sujet non publié ou section verrouillée");
            switch (role) {
                case "professeur" -> {
                    verifier(!Boolean.TRUE.equals(e.getValider()), "Déjà validé");
                    if (e.getTransmisProf()==null) e.setTransmisProf(date);
                }
                case "labo" -> {
                    verifier(e.transmis(),"Transmission du professeur manquante");
                    e.setValider(true);
                }
                default -> throw interdit();
            }
        }
        em.flush();
        return Map.of("total",groupe.size());
    }

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager em;

    private boolean liste(String code, String decision) {
        return switch(code) {
            case "LP","LA" -> code.equals(decision);
            case "AUTRES" -> decision!=null && List.of("NOT_ADMIS","REJECT","ABSENT").contains(decision);
            default -> false;
        };
    }

    @PostMapping("/publication/{code}")
    @Transactional
    public Map<String,Integer> publier(@PathVariable String code, @RequestBody Set<Long> ids,
                                       Authentication auth) {
        var a = acces("pole", auth);
        verifier(Set.of("LP","LA","AUTRES").contains(code),"Liste inconnue");
        periodes.exiger("LA".equals(code) ? "LA" : "LP");
        verifier(ids!=null && !ids.isEmpty() && !ids.stream().anyMatch(java.util.Objects::isNull), "Sélection vide ou invalide");
        var lignes = examens.verrouillerResultats(ids);
        verifier(lignes.size()==ids.size(),"Évaluation inconnue");
        int publies = 0;
        for (var e : lignes) {
            var c = e.getCommission();
            var s = e.getSujet();
            if (!autorise(a,c,s)) throw interdit();
            verifier(service.sujets(c,examens.findByCommission(c)).stream().anyMatch(t -> t.getId().equals(s.getId())), "Sujet hors commission");
            verifier(liste(code,e.getDecision()),"Décision hors liste");
            if (Boolean.TRUE.equals(e.getPublier())) continue;
            verifier(ligne(c,s,e).eligible(), "Résultat non validé");
            verifier(examens.findByCommissionAndSujet(c,s).stream().allMatch(x ->
                    Boolean.TRUE.equals(x.getPublier()) || ligne(c,s,x).eligible()), "Section incomplète");
            verifier(demandes.findByCandidatAndSujet(e.getCandidat(),s).filter(p ->
                    Boolean.TRUE.equals(p.getConfirmed())).isPresent(), "Candidature non confirmée");
            verifier(examens.findBySujet(s).stream().noneMatch(x -> !x.getId().equals(e.getId())
                    && x.getCandidat().getId().equals(e.getCandidat().getId()) && x.decisionFinale()
                    && (!Objects.equals(x.getDecision(),e.getDecision()) || Boolean.TRUE.equals(x.getPublier()))),
                    "Plusieurs décisions pour cette candidature, vérification requise");
            publierResultat(e);
            publies++;
        }
        em.flush();
        return Map.of("nombrePublies",publies,"ignores",ids.size()-publies);
    }

    private final com.tppartdeux.edoctorat.service.candidat.PostulerService demandes;

    @PostMapping("/{role}/document/{type}")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> document(@PathVariable String role,@PathVariable String type,
                                            @RequestBody Set<Long> ids,Authentication auth) throws java.io.IOException {
        var a = acces(role,auth);
        verifier(ids!=null && !ids.isEmpty() && !ids.stream().anyMatch(java.util.Objects::isNull),"Aucune ligne");
        if (!Set.of("pole","labo").contains(role)) throw interdit();
        var resultats = examens.selection(ids).stream().sorted(Comparator
                .comparing((Examiner e) -> FicheSujet.of(e.getSujet()).ced(), Comparator.nullsLast(String::compareTo))
                .thenComparing(e -> e.getCommission().getLabo().getId())
                .thenComparing(e -> e.getSujet().getProfesseur().getId())
                .thenComparing(e -> e.getSujet().getId())
                .thenComparing(e -> e.getCommission().getId())
                .thenComparing(e->e.getCandidat().getId()).thenComparing(Examiner::getId)).toList();
        verifier(ids.size()==resultats.size(),"Sélection introuvable");
        var groupes = new LinkedHashMap<String,List<Examiner>>();
        List<String> lignes = new ArrayList<>();
        var stats = new TreeMap<String,Integer>();
        var affectations = new HashSet<String>();
        var personnes = new HashSet<Long>();
        boolean officiel = true;
        for (var e : resultats) {
            var s = e.getSujet();
            var c = e.getCommission();
            if (!autorise(a,c,s)) throw interdit();
            verifier(e.valideLabo(), "Validation du laboratoire requise");
            if (affectations.add(c.getId()+"/"+s.getId())) {
                verifier(service.sujets(c,examens.findByCommission(c)).stream().anyMatch(t -> t.getId().equals(s.getId())),
                        "Sujet hors commission");
            }
            var r = ligne(c,s,e);
            officiel &= r.publie();
            personnes.add(e.getCandidat().getId());
            stats.merge(Objects.toString(e.getDecision(),"En attente"),1,Integer::sum);
            groupes.computeIfAbsent(c.getId()+"/"+s.getId(), k -> new ArrayList<>()).add(e);
            if (!"PV".equals(type)) {
                if (!"pole".equals(role)) throw interdit();
                verifier(liste(type,e.getDecision()) && (r.publie() || r.eligible()),"Décision non éligible");
                // Identifiants de candidature uniquement, sans nom, CNE, coordonnées ni notes.
                lignes.add("Réf. " + e.getId()+"  |  "+type+"  |  "+r.sujet().ced()+" / "+r.sujet().laboratoire()
                        +"  |  "+r.sujet().formation()+"  |  "+s.getTitre());
            }
        }
        byte[] pdf;
        if ("PV".equals(type)) {
            var sections = groupes.values().stream().map(groupe -> {
                var e = groupe.getFirst();
                return new ProcesVerbal.Section(e.getCommission(),e.getSujet(),membres.findByCommission(e.getCommission())
                        .stream().map(CommissionProfesseurs::getProfesseur).toList(),groupe);
            }).toList();
            pdf = ProcesVerbal.generer(sections,null,
                    "Université Sidi Mohamed Ben Abdellah · PV interne · " + role
                    + " · " + personnes.size() + " candidats · " + ids.size() + " évaluations · " + stats);
        } else {
            verifier(officiel || resultats.stream().noneMatch(e -> Boolean.TRUE.equals(e.getPublier())),
                    "Séparer les listes provisoires et officielles");
            pdf = ProcesVerbal.liste(type,lignes,officiel);
        }
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).cacheControl(CacheControl.noStore())
                .header("Content-Disposition","attachment; filename="+type+".pdf").body(pdf);
    }

}
