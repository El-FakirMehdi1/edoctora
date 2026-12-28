# Campagne doctorale — circuit de sélection et recette

Branche feature/edoctorat-finalisation. Les scénarios Spring valident le circuit de décision. La recette continue en HTTP avec des rôles connectés séparément reste ouverte. Les anciennes campagnes sont archivées en fin de document.

## Qui intervient sur les décisions ?

| Acteur | Action | Contrôle serveur |
| --- | --- | --- |
| Professeur | Convoquer, enregistrer un brouillon, transmettre par commission et sujet, télécharger le PV individuel | Propriétaire du sujet et membre de la commission. La transmission verrouille les évaluations du groupe. |
| Direction du laboratoire | Valider les décisions transmises et consulter le PV global du laboratoire | Laboratoire rattaché à la direction connectée. Une validation n’écrit ni note ni décision. |
| Direction du CED | Consulter les décisions validées de ses laboratoires et télécharger le rapport des inscrits | Le laboratoire et la formation doivent relever du CED du compte. Consultation seule. |
| Direction du Pôle | Consolider, consulter les PV, sélectionner et publier les listes | La validation labo rend la décision consultable sans transmission du CED. Le serveur recontrôle périmètre, période, section et confirmation avant publication. |

Les clés historiques de transmission CED sont conservées. Aucune migration supplémentaire pour cette correction. Les API conservent les codes existants. Une décision vide reste en saisie. Le zéro est une note. Une absence peut être enregistrée sans notes. Les autres décisions utilisent les deux notes existantes. La liste d’attente constitue une décision finale. Aucun changement automatique de liste.

La page Résultats utilise un seul tableau. Déplier une ligne pour consulter son périmètre. L’action porte sur le couple commission–sujet complet, y compris les candidats écartés de l’affichage par la recherche. Le professeur peut exporter le PV individuel pendant la saisie. Le PV global du laboratoire rassemble les validations du laboratoire connecté. Le Pôle peut filtrer son PV par CED et laboratoire. Un CED consulte les résultats et dispose du rapport d’inscription.

Au Pôle, ouvrir **Publication** puis choisir LP, LA ou les autres décisions. Sélectionner les lignes individuellement ou toutes les lignes éligibles du filtre avant de confirmer l’aperçu. Les conflits candidat–sujet restent visibles et doivent être examinés avant publication. L’ordre des références est technique. La diffusion des autres décisions conserve la fenêtre LP historique. Le choix final suit le droit d’admission existant, sans promotion automatique de LA.

Les filtres utilisent les identifiants CED, laboratoire, professeur et sujet. La formation apparaît si les données permettent de la distinguer. Le changement d’un parent efface les descendants. La portée des exports filtrés englobe toutes les pages. Les rapports globaux d’inscription restent accessibles séparément.

## Configurer la première campagne

Le Directeur du Pôle ouvre Calendrier doctoral. Déplier les cinq étapes et planifier les sous-périodes. Enregistrer les brouillons, vérifier l’aperçu puis diffuser. Toute période modifiée repasse au brouillon. L’année affichée se déduit du début de la proposition et reste indicative. Le modèle conserve un calendrier unique. Les heures sont exprimées en heure civile du Maroc.

Ordre conseillé pour une campagne complète

1. PROPOSITION pour les professeurs puis SUJETS pour la mise en ligne.
2. CANDIDATURES couvre le dépôt, le retrait, le remplacement et la confirmation jusqu’à la clôture. Les anciennes lignes MODIFICATION restent en base. Un dossier déjà évalué reste protégé.
3. CONVOCATIONS après clôture des candidatures puis ENTRETIENS. Prévoir NOTES après les convocations et tenir compte de l'heure de chaque commission.
4. LP et LA après les entretiens et la saisie des notes. Les deux publications sont indépendantes.
5. CHOIX après LP puis DEPOT et INSCRIPTION. Prévoir le temps de contrôle de la scolarité après le choix.

Le serveur applique Africa/Casablanca, début inclus et fin exclue. Une période absente, en brouillon ou sans heures exploitables ferme l'action concernée. Les contrôles portent sur les périodes renseignées. Une diffusion ne réalise aucune publication automatique. Les anciens dossiers sans date connue conservent une valeur nulle.

## Contrôle du parcours candidat

Le candidat active son compte, complète les données personnelles, son CV, sa photo, ses diplômes et les annexes. La page Postuler relit les diplômes du compte courant. L’ancienne préférence locale de parcours ne fait plus foi. Le serveur vérifie à la création et à la confirmation les deux combinaisons proposées par le formulaire.

- Ingénieur : BAC et INGENIEUR.
- Universitaire : BAC, BAC+2, LICENCE et MASTER.

Les types enregistrés attestent la saisie du parcours académique. Le contrôle des pièces conserve les règles propres au dossier. Le suivi signale les éléments manquants.

Pendant CANDIDATURES, essayer un doublon, retirer le deuxième sujet confirmé, en choisir un autre et le confirmer. Vérifier trois candidatures au plus, puis le refus d’un ajout ou d’un retrait après clôture. Dans Notifications, relire la convocation et les seules décisions publiées. La LA ne donne pas droit au choix final. Pendant CHOIX, sélectionner la LP autorisée puis vérifier après rechargement que le choix persiste et qu’une seule inscription existe. Le dépôt est déclaré pendant DEPOT avec un choix final confirmé.

## Matrice et recette par acteur

Chaque ligne indique l'état du développement observé et l'action de recette à reproduire avec des identités distinctes. Terminé désigne un comportement couvert sur le périmètre indiqué. Les lignes partielles requièrent encore une validation ou un complément.

| Exigence | État | Contrôle |
|---|---|---|
| Pôle, calendrier et diffusion | Terminée | Créer un brouillon, vérifier son absence publique, refuser un chevauchement, diffuser et tester les deux bornes. |
| Professeur, proposition | Partielle | Créer puis modifier un sujet, vérifier la date stable, retester la fermeture dans le navigateur. |
| Pôle, publication ciblée | Terminée | Filtrer par titre et branche, cocher un sujet, vérifier l'aperçu et confirmer. Relire côté candidat. Rejouer et tenter un lot mixte. |
| Candidat, dossier | Partielle en recette | L’API refuse un parcours vide ou universitaire sans master sur un sujet publié pendant la période ouverte. Les deux parcours complets sont testés. Vérifier les pièces avec les modèles autorisés. |
| Candidatures | Terminée | Ajouter, refuser un doublon, confirmer, retirer en période autorisée, essayer un quatrième choix et une modification tardive. |
| Labo, commissions | Partielle | Constituer le jury, associer les sujets, valider et contrôler les sujets sans note. Refaire avec plusieurs laboratoires dans Chrome. |
| Professeur, convocations et notes | Partielle | Convoquer deux fois, contrôler une notification, saisir présence, notes et décision. Livraison du courrier externe à vérifier. |
| Professeur → Labo → Pôle | Testée sur base isolée | Transmettre au laboratoire puis valider. Consulter depuis le CED et le Pôle, refuser toute transmission ou publication par le CED. |
| PV individuel, consolidé et global | Partielle | Exporter aux trois niveaux, comparer les sections et totaux, relire les sauts de page et faire valider le modèle officiel. |
| LP publiée par le Pôle | Testée sur base isolée | Sélectionner par CED, exporter, publier puis rejouer le même lot et vérifier la notification unique. |
| LA publiée par le Pôle | Testée sur base isolée | Un deuxième candidat porte une décision LA. Contrôler la diffusion, le rejeu et le maintien en attente. |
| Notifications et choix | Spring et Chrome | LP publiée, LA distincte, refus du second choix et inscription unique. Vérifier la concurrence réelle entre deux sessions. |
| Filtres en cascade | Testés dans Chrome sur API simulée | Trois CED, six laboratoires, douze professeurs, 108 sujets. Tester également sur données de recette avec les comptes institutionnels. |
| Scolarité | Terminée | Déclarer le dépôt candidat, refuser puis valider le dossier et relire son état en base de test. |
| Coordonnateur | Terminée | Vérifier les seuls inscrits validés de sa formation et essayer un compte sans affectation. |
| Permissions | Partielle | Rejouer les accès directs aux documents, mutations, exports et listes avec un autre laboratoire et chaque CED. Couverture non exhaustive. |
| Interfaces et API | Partielle | Vérifier les états vides, contrôles mobiles, expiration de session et changement de rôle pour chaque espace. |
| Recette continue | Spring validé sur H2 et MariaDB, Chrome simulé | Un même dossier traverse la publication du sujet, la candidature, sa confirmation, la convocation, la saisie, la transmission, la validation labo, la LP, le choix puis la création de l’inscription. Refaire en HTTP avec des identités distinctes. |

## Endpoints ajoutés ou adaptés

Sous /api, consulter les annotations des contrôleurs pour les contrats détaillés.

- GET publication/sujets et PATCH publier-sujets/ pour la sélection explicite.
- GET public/campagne, campagne et pole/periodes, POST pole/periodes/diffuser, création et édition via professeur/calendrier.
- GET flux/{role}/catalogue, flux/{role}/parcours et flux/{role}/resultats. Le catalogue renvoie une fiche par sujet autorisé. Les évaluations respectent le périmètre du rôle actif.
- POST flux/{role}/transmettre/{commission}/{sujet} admet seulement professeur et labo. Le CED ne peut transmettre, valider ou publier.
- POST flux/{role}/document/{type} pour les PV du laboratoire ou du Pôle. Export du Pôle en LP et LA. GET commissions/{commission}/sujets/{sujet}/pv/ pour le professeur, GET labo/pv/?laboId=… pour les résultats validés du laboratoire.
- POST flux/publication/{code} au Pôle : LP, LA ou AUTRES. Conserver le lot explicite d’identifiants d’évaluation. Les réponses précisent le nombre publié et le nombre ignoré.
- GET get-ced-inscriptions/ renvoie également sujetId. GET get-ced-candidats/ renvoie les champs plats du candidat. GET download-registration-report reste disponible pour le CED.
- Le catalogue candidat utilise les identifiants académiques de SujetResponse. Le contrôle de CANDIDATURES s’applique aux ajouts, retraits et confirmations. Le choix final verrouille le candidat, contrôle la période et les résultats publiés et refuse un choix différent si un dossier existe.
- Candidat, suivi, candidatures, confirmation, retrait, accès privé aux fichiers et POST candidat/depot. PATCH scolarite/{id}/ et GET coordonnateur/inscrits/ pour la fin du circuit.
- Renouvellement via token/refresh/ avec la session existante. Le serveur contrôle le rôle, le rattachement et les identifiants du lot. Tester notamment une référence étrangère dans une sélection valide, le rejeu et les requêtes après échéance.

## Migration

Contrôler information_schema.columns et les clés étrangères avant installation. Vérifier les prérequis de schema-additif.sql (association commission et sujet, notes en attente et coordonnateur). Sur MariaDB, appliquer workflow.sql en cas de colonnes absentes après sauvegarde. Les sept ajouts nullables couvrent les deux heures, la diffusion, deux transmissions, la publication et la date de dépôt du sujet. Aucun remplissage historique. En local les colonnes sont présentes, aucune écriture de recette sur cette base. Sur la copie isolée, la validation Hibernate a révélé date_depot manquant. Après ajout, démarrage réussi et réexécution du script sans erreur.

## Démarrer une recette

1. Vérifier les variables locales sans versionner leurs valeurs. Utiliser une base de recette distincte. Contrôler la cible avant démarrage, en particulier si Hibernate est en mode update. Garder les paramètres locaux du propriétaire.
2. Depuis back-end, avec Java 26 et Maven, lancer `mvn.cmd spring-boot:run`. Vérifier le démarrage sur le port 8000. Utiliser la même origine de redirection et d’activation que le serveur frontal.
3. Depuis front-end, avec les dépendances installées, exécuter `npm.cmd run dev -- --port 3000`. Ouvrir http://localhost:3000/login. Utiliser des profils de navigateur distincts. Vérifier les appartenances puis les changements de rôle autorisés.
4. Suivre la matrice sur l’environnement de recette. Tester les dates avant diffusion, pendant l’ouverture puis à la clôture. Relever les identifiants de CED, laboratoire, sujet, commission et candidature. Après la validation du laboratoire, consulter immédiatement les résultats au Pôle. Contrôler le refus du CED sur les mutations et les documents hors périmètre.

## Vérifications du circuit corrigé

- Depuis back-end, lancer mvn.cmd -o test avec un cache Maven complet. Les 16 tests passent sur H2 isolé. Après la correction finale du cursus, les 6 tests du contexte Spring concernés ont été rejoués avec succès en ciblant -Dtest=EDoctoratApplicationTests. Les dix autres tests restent ceux de la suite de référence. Les contrôles de permissions incluent le refus du CED en transmission et en téléchargement de PV, le rejet des accès interlaboratoires et trois CED représentés en base. Les scénarios Spring vérifient notamment absence, zéro, refus d’un brouillon, verrouillage, publication LP et LA, notifications, inscription, permissions et extraction du texte des PV multipages.
- Les six tests Spring ont été rejoués après la correction du cursus sur MariaDB 10.11, instance temporaire vierge sur 127.0.0.1. Les seules adaptations du test concernent le nom de classe, les paramètres de connexion, le dialecte et la garde sur l’URL de recette. Hibernate a géré le schéma sur cette instance jetable, arrêtée après les tests. Les migrations sur données historiques nécessitent une recette distincte.
- Depuis front-end, lancer node_modules/.bin/tsc.cmd --noEmit -p tsconfig.app.json, npm.cmd run lint et npm.cmd run build. TypeScript et Vite réussissent. ESLint rapporte 15 avertissements et aucune erreur. Vite avertit de la taille d’un bundle et de la base Browserslist.
- Depuis front-end après compilation, exécuter node tests/flux.cjs avec Playwright résolu par Node et Chrome installé. Le port 3171 doit être libre. Vite sert le build en boucle locale. Playwright intercepte les API et affecte des identités synthétiques aux écrans. La recette couvre trois CED, les identifiants de la cascade, les changements de parent, la pagination, la recherche, 36 sujets sélectionnés sur plusieurs pages, la publication LA et les actions visibles par rôle.
- Le calendrier a été vérifié du brouillon à l’aperçu puis à la diffusion, la correction et la rediffusion. Le parcours candidat a été vérifié avec un profil académique vide puis renseigné, trois choix, remplacement après confirmation, clôture, LP, LA, absence et choix final conservé au rechargement. L’API de ces tests Chrome est simulée. Les droits, les périodes et la persistance sont testés séparément en Spring.
- À compléter sur environnement de recette : recette HTTP avec comptes distincts, pièces justificatives, changements de rôle, simultanéité du choix depuis deux sessions, contrôle visuel et institutionnel des PDF et vérification de la réception des messages. Aucun envoi SMTP ou OAuth Google réel pendant ces vérifications.

## Résultats antérieurs à la correction du circuit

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
