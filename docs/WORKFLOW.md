# Campagne doctorale — recette du 27 décembre 2026

Branche feature/edoctorat-finalisation. Phase partielle. Les contrôles automatisés utilisent des scénarios distincts. Une recette continue avec les trois CED reste à réaliser.

## Configurer la première campagne

Le calendrier local contient zéro ligne. Se connecter comme Directeur du Pôle, ouvrir Calendrier et saisir chaque période depuis le formulaire. Utiliser le code métier correspondant, les dates de début et de fin et les deux heures en heure civile de Casablanca. Faire valider les dates institutionnelles avant diffusion. Enregistrer chaque ligne, relire le tableau, corriger les conflits puis utiliser Diffuser et confirmer. Contrôler la page publique puis le suivi candidat après actualisation. Après une modification, rediffuser la période modifiée. Vérifier le statut côté API si une action reste fermée.

Ordre conseillé pour une campagne complète

1. PROPOSITION pour les professeurs puis SUJETS pour la mise en ligne.
2. CANDIDATURES pour postuler. Inclure MODIFICATION dans cette fenêtre pour permettre de revenir sur les choix confirmés.
3. CONVOCATIONS après clôture des candidatures puis ENTRETIENS. Prévoir NOTES après les convocations et tenir compte de l'heure de chaque commission.
4. LP et LA après les entretiens et la saisie des notes. Les deux publications sont indépendantes.
5. CHOIX après LP puis DEPOT et INSCRIPTION. Prévoir le temps de contrôle de la scolarité après le choix.

Le serveur applique Africa/Casablanca, début inclus et fin exclue. Une période absente, en brouillon ou sans heures exploitables ferme l'action concernée. Les contrôles portent sur les périodes renseignées. Une diffusion ne réalise aucune publication automatique. Les anciens dossiers sans date connue conservent une valeur nulle.

## Matrice et recette par acteur

Chaque ligne indique l'état du développement observé et l'action de recette à reproduire avec des identités distinctes. Terminé désigne un comportement couvert sur le périmètre indiqué. Les lignes partielles requièrent encore une validation ou un complément.

| Exigence | État | Contrôle |
|---|---|---|
| Pôle, calendrier et diffusion | Terminée | Créer un brouillon, vérifier son absence publique, refuser un chevauchement, diffuser et tester les deux bornes. |
| Professeur, proposition | Partielle | Créer puis modifier un sujet, vérifier la date stable, retester la fermeture dans le navigateur. |
| Pôle, publication ciblée | Terminée | Filtrer par titre et branche, cocher un sujet, vérifier l'aperçu et confirmer. Relire côté candidat. Rejouer et tenter un lot mixte. |
| Candidat, dossier | Partielle | Compléter profil, photo, CV et diplômes, tester un fichier absent et une lecture par un tiers. Recette complète des pièces à faire. |
| Candidatures | Terminée | Ajouter, refuser un doublon, confirmer, retirer en période autorisée, essayer un quatrième choix et une modification tardive. |
| Labo, commissions | Partielle | Constituer le jury, associer les sujets, valider et contrôler les sujets sans note. Refaire avec plusieurs laboratoires dans Chrome. |
| Professeur, convocations et notes | Partielle | Convoquer deux fois, contrôler une notification, saisir présence, notes et décision. Livraison du courrier externe à vérifier. |
| Professeur → Labo → CED → Pôle | Terminée | Transmettre une section complète, vérifier le verrouillage puis transmettre depuis le labo et le CED. Contrôler le refus hors périmètre. |
| PV individuel, consolidé et global | Partielle | Exporter aux trois niveaux, comparer les sections et totaux, relire les sauts de page et faire valider le modèle officiel. |
| Publication LP par CED | Terminée | Sélectionner le CED, vérifier les références et le statut provisoire, publier puis contrôler le PDF officiel et l'unicité de la notification. |
| LA par CED | Partielle | Même circuit pour une liste non vide. Le refus hors période a été testé. Publication positive en navigateur à vérifier. |
| Notifications et choix | Partielle | Consulter uniquement ses décisions publiées, choisir entre deux LP, tenter un second choix et vérifier la persistance. Parcours visuel à rejouer. |
| Arbres Labo, CED et Pôle | Partielle | Déplier les branches, filtrer puis comparer effectifs et exports avec plusieurs laboratoires et trois CED peuplés. |
| Scolarité | Terminée | Déclarer le dépôt candidat, refuser puis valider le dossier et relire son état en base de test. |
| Coordonnateur | Terminée | Vérifier les seuls inscrits validés de sa formation et essayer un compte sans affectation. |
| Permissions | Partielle | Rejouer les accès directs aux documents, mutations, exports et listes avec un autre laboratoire et chaque CED. Couverture non exhaustive. |
| Interfaces et API | Partielle | Vérifier les états vides, contrôles mobiles, expiration de session et changement de rôle pour chaque espace. |
| Recette continue des 19 étapes | Manquante | Enchaîner les lignes avec un seul dossier de test jusqu'à son apparition chez le coordonnateur. |

## Endpoints ajoutés ou adaptés

Sous /api, consulter les annotations des contrôleurs pour les contrats détaillés.

- GET publication/sujets et PATCH publier-sujets/ pour la sélection explicite.
- GET public/campagne, campagne et pole/periodes, POST pole/periodes/diffuser, création et édition via professeur/calendrier.
- GET flux/{role}/parcours et flux/{role}/resultats, POST flux/{role}/transmettre/{commission}/{sujet}, flux/{role}/document/{type} et flux/publication/{code}.
- Candidat, suivi, candidatures, confirmation, retrait, accès privé aux fichiers et POST candidat/depot. PATCH scolarite/{id}/ et GET coordonnateur/inscrits/ pour la fin du circuit.
- Renouvellement via token/refresh/ avec la session existante. Le serveur contrôle le rôle, le rattachement et les identifiants du lot. Tester notamment une référence étrangère dans une sélection valide, le rejeu et les requêtes après échéance.

## Migration

Contrôler information_schema.columns et les clés étrangères avant installation. Vérifier les prérequis de schema-additif.sql (association commission et sujet, notes en attente et coordonnateur). Sur MariaDB, appliquer workflow.sql en cas de colonnes absentes après sauvegarde. Les sept ajouts nullables couvrent les deux heures, la diffusion, deux transmissions, la publication et la date de dépôt du sujet. Aucun remplissage historique. En local les colonnes sont présentes, aucune écriture de recette sur cette base. Sur la copie isolée, la validation Hibernate a révélé date_depot manquant. Après ajout, démarrage réussi et réexécution du script sans erreur.

## Résultats

- back-end, mvn.cmd -o test, 16 réussites, zéro échec, erreur ou test ignoré. Commission 3, application 6, import 2, JWT 1, périodes 3 et PV 1. Spring/H2 couvre notamment les transmissions, le rejet hors périmètre, le PDF multipage, LP, les notifications et l'inscription. Google et courriel simulés.
- front-end, tsc --noEmit -p tsconfig.app.json réussit. npm run lint donne 0 erreur et 16 avertissements. npm run build réussit avec avertissement de taille de bundle.
- Playwright Chrome, MariaDB isolée et comptes synthétiques par mot de passe. Diffusion, filtre, aperçu et publication d'un sujet sur deux éligibles, rechargement après 66 secondes, onglet inscrits, listes vides, affichage mobile et blocage du dossier incomplet. Google signale une origine de test non autorisée. Connexion Google réelle non testée.
- HTTP sur instance temporaire, création 201, doublon 409, sujet non publié 403, confirmation 200, choix prématuré 403, retrait 204. Lot mixte et chevauchement 409. LP et LA hors période 409. Candidat refusé sur les routes de direction et de coordination 403. Calendrier public 200.
- Faire confirmer les modèles de PV, les signatures, les règles de classement et de promotion LA ainsi que les dates officielles. Aucune date de recette à reporter en production.

## Historique local et fichiers par commit

La liste couvre le code, les tests et migrations jusqu'au lot d'intégration. Le commit de ce rapport met à jour docs/WORKFLOW.md et la documentation de finalisation.

### 035dc8d docs(audit): trace publication, admissions and academic ownership

- docs/WORKFLOW.md
### 239e1c5 feat(pole): preview, lock and publish only explicitly selected eligible subjects

- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurPoleController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/FicheSujet.java
- back-end/src/main/java/com/tppartdeux/edoctorat/repository/professeur/SujetRepository.java
- front-end/src/components/Publication.tsx
- front-end/src/pages/directeur-pole/DirecteurPole.tsx
- front-end/src/pages/directeur-pole/components/CommuniquerTab.tsx
- front-end/src/pages/directeur-pole/pages/CommuniquerPage.tsx
### 942432d feat(campagne): publish timed Casablanca windows and enforce business dates on writes

- back-end/src/main/java/com/tppartdeux/edoctorat/configuration/SecurityConfig.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/condidat/CandidatController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/condidat/ScolariteController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/CampagneController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurLaboController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurPoleController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/ProfesseurController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/SujetController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/model/professeur/DirecteurPoleCalendrier.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/DirecteurPoleCalendrierService.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/PeriodesAdmission.java
- back-end/src/test/java/com/tppartdeux/edoctorat/EDoctoratApplicationTests.java
- back-end/src/test/java/com/tppartdeux/edoctorat/PeriodesAdmissionTest.java
- front-end/src/components/Campagne.tsx
- front-end/src/pages/directeur-pole/DirecteurPole.tsx
### 386a0cf feat(candidat): expose private progress, published decisions and time-limited application changes

- back-end/src/main/java/com/tppartdeux/edoctorat/controller/condidat/CandidatController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/dto/professeur/SujetResponse.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/DtoMapperService.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/SujetService.java
- front-end/src/api/candidatService.tsx
- front-end/src/components/Suivi.tsx
- front-end/src/pages/candidat/CandidatLayout.tsx
- front-end/src/pages/candidat/pages/NotificationsPage.tsx
- front-end/src/pages/candidat/pages/PostulerPage.tsx
- front-end/src/pages/candidat/pages/SujetsChoisisPage.tsx
### 80fb650 feat(jury): scope structured reviews and lock whole commission-subject sections on transmission

- back-end/src/main/java/com/tppartdeux/edoctorat/configuration/SecurityConfig.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurLaboController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/FluxController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/ProfesseurController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/model/professeur/Examiner.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/ExaminerService.java
- front-end/src/components/Bilan.tsx
- front-end/src/pages/directeur-ced/DirecteurCed.tsx
- front-end/src/pages/directeur-labo/DirecteurLabo.tsx
- front-end/src/pages/directeur-labo/ResultsTab.tsx
- front-end/src/pages/professeur/pages/ResultatsPage.tsx
### 50b8088 feat(publication): publish locked LP and LA selections with deduplicated notifications and scoped PDF exports

- back-end/src/main/java/com/tppartdeux/edoctorat/configuration/SecurityConfig.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurPoleController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/FluxController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/repository/professeur/ExaminerRepository.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/ProcesVerbal.java
- front-end/src/components/Listes.tsx
- front-end/src/pages/directeur-pole/DirecteurPole.tsx
- front-end/src/pages/directeur-pole/pages/CommuniquerPage.tsx
### 0a85fcc feat(perimetres): filter subjects, applications, enrolments and exports by academic branch

- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/FluxController.java
- front-end/src/components/AcademicTree.tsx
- front-end/src/components/Bilan.tsx
- front-end/src/components/DocumentFlux.tsx
- front-end/src/components/Listes.tsx
- front-end/src/components/ParcoursFlux.tsx
- front-end/src/components/Publication.tsx
- front-end/src/pages/directeur-ced/DirecteurCed.tsx
- front-end/src/pages/directeur-labo/DirecteurLabo.tsx
- front-end/src/pages/directeur-pole/DirecteurPole.tsx
### 78a76cd fix(workflow): integrate campaign guards, private tracking and enrolment across dashboards

- back-end/src/main/java/com/tppartdeux/edoctorat/configuration/SecurityConfig.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/condidat/CandidatController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/condidat/ScolariteController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/CampagneController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurLaboController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/DirecteurPoleController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/FluxController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/controller/professeur/ProfesseurController.java
- back-end/src/main/java/com/tppartdeux/edoctorat/repository/professeur/DirecteurCedRepository.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/DtoMapperService.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/DirecteurPoleCalendrierService.java
- back-end/src/main/java/com/tppartdeux/edoctorat/service/professeur/PeriodesAdmission.java
- back-end/src/test/java/com/tppartdeux/edoctorat/EDoctoratApplicationTests.java
- back-end/src/test/java/com/tppartdeux/edoctorat/PeriodesAdmissionTest.java
- docs/workflow.sql
- front-end/src/App.tsx
- front-end/src/api/api.tsx
- front-end/src/api/authService.tsx
- front-end/src/components/Campagne.tsx
- front-end/src/components/ParcoursFlux.tsx
- front-end/src/components/Publication.tsx
- front-end/src/components/Suivi.tsx
- front-end/src/pages/candidat/CandidatLayout.tsx
- front-end/src/pages/candidat/pages/PostulerPage.tsx
- front-end/src/pages/candidat/pages/SujetsChoisisPage.tsx
- front-end/src/pages/coordonnateur/Coordonnateur.tsx
- front-end/src/pages/directeur-ced/DirecteurCedLayout.tsx
- front-end/src/pages/directeur-ced/pages/CandidatsPage.tsx
- front-end/src/pages/directeur-ced/pages/InscritsPage.tsx
- front-end/src/pages/directeur-ced/pages/ResultatsPage.tsx
- front-end/src/pages/directeur-pole/DirecteurPole.tsx
- front-end/src/pages/directeur-pole/DirecteurPoleLayout.tsx
- front-end/src/pages/directeur-pole/components/InscriptionTab.tsx
- front-end/src/pages/directeur-pole/pages/CalendrierPage.tsx
- front-end/src/pages/directeur-pole/pages/ResultatsPage.tsx
- front-end/src/pages/directeur-pole/pages/SujetsPage.tsx
- front-end/src/pages/home/Calendrier.tsx
- front-end/src/pages/scolarite/Scolarite.tsx
