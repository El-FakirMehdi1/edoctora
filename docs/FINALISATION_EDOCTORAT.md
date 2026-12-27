# Recette eDoctorat

[Recette de campagne, calendrier et migrations](WORKFLOW.md)

La dernière étape enregistrée avant reprise était le contrôle des groupes Google et du PV de deux laboratoires. Le lot interrompu concernait les badges de décision, le typage des rôles et le rapport. La reprise ajoute la vérification du choix en scolarité et remplace les liens vides du dossier. Les modèles institutionnels restent à fournir.

## Matrice de conformité

Chaque ligne décrit le périmètre implémenté. « Revue » indique une lecture du code sans exécution du scénario. H2 utilise des données synthétiques. Les vérifications de la dernière colonne restent à faire.

| Fonction | Implémentation | Test et résultat | Recette restante ou limite |
|---|---|---|---|
| Candidat, mot de passe et activation | Oui | Activation simulée réussie, aucun privilège ajouté | Recevoir et suivre le lien SMTP |
| Profil, CV et photo | Oui | Revue des contrôles et test des droits sur la liste de pièces | Charger et relire des fichiers valides et invalides |
| Parcours, diplômes et annexes | Oui | Revue, liens vers le parcours compilés | Modifier, supprimer et vérifier les annexes avec deux candidats |
| Candidatures | Oui | H2 accepte trois sujets, refuse le quatrième, les sujets fermés et les lots incohérents | Vérifier les limites de calendrier en interface |
| Notifications et dossier | Partielle | Convocations répétées sans doublon en H2, liens internes compilés | Formulaires officiels et reçu à obtenir de la scolarité |
| Résultats publiés et choix | Oui | H2 refuse avant publication, deux choix identiques donnent une inscription en attente | Vérifier le passage de LA vers LP en interface |
| Professeur, sujets et candidats propres | Oui | Revue des droits et compilation | Tester création, modification, suppression et lecture croisée |
| Commissions et convocations | Oui | H2 refuse un lot incorrect, accepte le lot correct et ignore la répétition | Vérifier le rendu du message côté candidat |
| Notes et décisions | Oui | H2 vérifie les notes en attente, PDF relus | Tester la saisie et le verrouillage après publication |
| PV individuel | Oui | H2 donne 403 pour le responsable absent des participants, 200 après ajout, 403 pour un autre sujet | Vérifier les comptes historiques et les polices des noms multilingues |
| Inscrits du professeur | Oui | Revue du filtrage | Comparer avec deux encadrants |
| Direction labo, candidats et sujets | Oui | Revue du rattachement et compilation | Tester la modification par identifiant étranger |
| Import CSV (confirmer=false pour prévisualiser, true pour importer) | Oui | H2 contrôle doublon, aperçu et confirmation | Essayer un export institutionnel |
| Commission, sujets sans notes et validation | Oui | H2 relit statut et sujets sans évaluation, refuse un autre laboratoire | Vérifier la composition et les éditions concurrentes en interface |
| Résultats et inscrits labo | Oui | Affichage compilé, décisions contrôlées dans le PDF | Comparer les deux onglets aux données après validation |
| PV global | Oui | Deux laboratoires isolés, 91 et 1 évaluations, totaux et pagination contrôlés, accès étranger refusé | Vérifier la mise en page imprimée |
| CED, candidats, sujets, résultats, inscrits et rapport CSV | Oui | Revue du filtrage par directeur et compilation | Avec chacun des trois comptes comparer listes et export, contrôler les deux autres centres |
| Pôle, quatre listes et rapport CSV | Oui | Revue et compilation | Rapprocher les totaux des trois CED |
| Pôle, calendrier et publication des sujets | Oui | Tests des périodes réussis | Vérifier les dates réelles et le formulaire |
| Pôle, publication LP et LA | Oui | Choix publié vérifié en H2, revue du mécanisme de publication | Publier chaque liste deux fois et contrôler les notifications |
| Scolarité, réception, commentaire et validation | Oui | H2 relit date, commentaire et validation après états 0 puis 1 | Tester avec un agent réel et un dossier historique sans choix |
| Coordination | Oui | H2 donne une ligne pour le responsable, zéro pour un autre ou après invalidation, accès professeur seul refusé | Affecter les formations et vérifier la navigation |
| Google, JWT, bascule et déconnexion | Partielle en recette | Vérificateur Google simulé, JWT réel, contrôle des groupes et du renouvellement réussi | Consentement, redirection, bascule et déconnexion en navigateur connecté |
| Protection des pièces et routes | Oui pour les contrôles examinés | H2 vérifie le périmètre avant et après candidature, refus anonymes HTTP, redirection invité observée | Tester chaque téléchargement avec un tiers et des identifiants étrangers |
| Administration et secrets | Oui pour le retrait du suivi et les restrictions vérifiées | Contrôle Git et requêtes anonymes refusées | Faire renouveler les secrets précédemment suivis, tester chaque route avec des rôles différents |

### PV et authentification

Le contrôle du PV individuel exige la participation à la commission et l’association du sujet. La propriété du sujet seule explique le 403 reproduit. Vérifier aussi les groupes du JWT et la composition effective pour tout autre incident. Le PDF retient les évaluations du couple commission et sujet, y compris refus, absences et attentes. Le PV global reprend ce regroupement dans un document par laboratoire dirigé. Les statistiques portent sur les évaluations.

Le candidat utilise son mot de passe. Professeur et directeur de laboratoire passent par Google. Les autres groupes autorisés restent disponibles selon le mode de connexion. Le serveur contrôle le jeton Google, son audience, le courriel vérifié, le compte actif et les groupes existants. Le filtre recoupe les droits signés avec les groupes en base. Un directeur doit aussi disposer du groupe professeur et du profil associé pour basculer. Après une modification de groupes, renouveler la session. Les anciens jetons de renouvellement dépourvus de rôles exigent une reconnexion.

### Environnement et migrations

Le connecteur Maven est MySQL. L’hypothèse PostgreSQL a conduit à imposer une URL JDBC incompatible avec le pilote chargé, avant initialisation de la fabrique JPA. La configuration de travail pointe vers MySQL, le serveur local est MariaDB 10.11. H2 est limité aux tests avec propriétés dédiées.

Le contrôle local en lecture seule a trouvé les objets additifs. Le démarrage Spring sur le port 8000 a utilisé une seconde instance MariaDB sur 43316 avec un schéma synthétique. Quatre appels anonymes ont renvoyé 403. Cette vérification précède le dernier ajustement de scolarité. Après refus de l’arrêt administratif, le processus temporaire a été arrêté par son PID vérifié. Les tests métier ci-dessus ont été exécutés sur H2.

Consulter [le script additif](./schema-additif.sql) avant déploiement. Comparer chaque colonne, type et clé étrangère avec le schéma cible. Appliquer uniquement les instructions manquantes, les ALTER ne sont pas rejouables tels quels. Prévoir la jointure professeur_commission_sujet, la référence nullable coordonnateur_professeur_id et le marqueur nullable notes_en_attente. Vérifier les anciennes associations issues des évaluations et renseigner les commissions sans historique depuis une source validée. Attribuer le groupe coordonnateur et la relation à chaque formation autorisée. Vérifier le mode Hibernate update avant tout démarrage sur un schéma partagé.

### Démarrage et contrôles

1. Utiliser Java 26, Maven et Node avec les dépendances du projet. Conserver les paramètres MySQL, JWT et SMTP locaux. Configurer APP_FRONTEND_URL=http://localhost:3000 pour les liens si le fichier local cible encore 5173.
2. Utiliser le même client Web pour VITE_GOOGLE_CLIENT_ID et GOOGLE_CLIENT_ID lié à google.client-id. Les identifiants publics locaux concordent. Vérifier dans Google Cloud que http://localhost:3000 est une origine JavaScript autorisée. Prévoir deux comptes habilités et un compte sans groupe.
3. Depuis back-end lancer `mvn spring-boot:run` sur 8000 après contrôle du schéma. Depuis front-end lancer `npm ci` sur une installation neuve puis `npm run dev -- --port 3000`. Ouvrir http://localhost:3000/login.
4. Tester le directeur, la bascule professeur, le retour, le retrait de groupe puis la déconnexion. Vérifier que le compte inconnu est refusé et que le candidat reste cantonné à son espace.
5. Depuis back-end, `mvn -o test` avec cache rempli a donné 14 tests réussis, zéro échec, erreur ou test ignoré. Les tests PDF extraient le texte et vérifient les pages. Aucun envoi SMTP ni consentement Google réel.
6. Depuis front-end, `npx tsc --noEmit -p tsconfig.app.json`, `npm run build` et `npm run lint` réussissent. Dix avertissements ESLint concernent les hooks et Fast Refresh. Vite signale un paquet supérieur à 500 ko et une liste de navigateurs ancienne.
7. Le navigateur invité a affiché la connexion, le bouton Google et le formulaire candidat. L’accès direct à /labo-dashboard a redirigé vers /login. Les espaces authentifiés restent à parcourir.

## Routes ajoutées ou corrigées

Préfixe /api. Les accolades désignent des paramètres de chemin.

- Identité — POST login, verify-is-prof/, token/refresh/, verify-token/, register/candidat/, verify-email/, resend-verification/ et GET get-user-info/{role}.
- Candidat — info/, info/{type}, info/{type}/file, parcours/, parcours/{id}/annexes/{type}, postules/, postules/confirm, postules/final-choice, notifications.
- Dossiers — GET dossiers/{cne}/documents, dossiers/{cne}/documents/{type} et dossiers/{cne}/documents/{id}/{type}.
- Labo — commission/, commission-with-details/, commission/{id}/, PUT commission/{id}/valider/, labo_professeur/, labo_candidat/, labo-candidats-joined/, get-sujet-candidat/{id}/, labo_valider_examiner/{id}/, sujetslabo/, sujetslabo/{id}/, directeur-labo/sujets/import/, directeur-labo/inscrits/, labo/pv/laboratoires/, labo/pv/?laboId={id} et directeur-labo/pv-global/.
- Professeur — sujets/, participant/, examiner/, inscrits/, get-professeur-candidats/ et commissions/{commissionId}/sujets/{sujetId}/ suivi de candidats/, convocations/, examiner/, examiner/{examinerId}/ ou pv/.
- CED — get-ced-candidats/, get-ced-sujets/, get-ced-resultats/, get-ced-inscriptions/ et download-registration-report.
- Pôle — get-all-candidats/, get-all-sujets/, get-all-resultats/, get-all-inscriptions/, download-pole-registration-report/, professeur/calendrier, publier-sujets/, publier-liste-principale/ et publier-liste-attente/.
- Scolarité et formation — GET scolarite/, PATCH scolarite/{id}/ et GET coordonnateur/inscrits/.

## Historique local

Lots de réalisation par ordre chronologique. Pour inclure le commit du rapport, utiliser `git log --oneline -16`.

- 540ed75 fix(labo): restrict commission reads and validation to laboratory directors and reload persisted status
- ea00986 fix(labo): call dedicated commission validation endpoint
- eaea714 feat(labo): persist commission subjects independently of evaluations and restrict participants
- 1b333e7 fix(labo): scope applications and results and show recorded decisions
- 96d0ec8 feat(pv): export scoped commission and laboratory minutes with PDFBox and authenticated downloads
- f28f918 feat(labo): preview and import doctoral subjects atomically and list scoped registrations
- 6321e65 fix(professeur): prevalidate invitations transactionally and guard grade changes
- 4fd780b fix(auth): separate JWT purposes, enforce assigned roles and remove tracked private files
- ee762c9 fix(admission): enforce application periods, publish validated decisions and persist registration workflow
- 1bc7fda test(jpa): isolate Spring context and verify commission persistence against in-memory H2
- ffc9f2e feat(formation): restrict coordination by assignment and enrich registration reports
- ebab154 fix(labo): manage pending commissions under lock and validate subject ownership on edits
- 6a949be fix(oauth): scope access to verified groups, support role changes and test laboratory PDF isolation
- cfeec95 fix(scolarite): require matching final choice and verify persisted dossier transitions
- f7b2088 fix(ui): unify admission decisions, type role checks and replace inert dossier links
