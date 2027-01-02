# Intégration Candidat et Scolarité

Base locale 7ea983a, branche integration/candidat-scolarite. Avant intégration, copie des 12 fichiers modifiés et 15 non suivis dans .git/avant-douae-7ea983a, empreintes vérifiées. Les stashes et les fichiers ignorés sont conservés.

Les PR 6 (f3dd9f9) et 7 (0dcbb45) divergent de HEAD depuis b6c52ce et partagent 0582331. Simulation git merge-tree, respectivement 19 et 4 conflits. Aucun changement de dépendances requis. Ne pas importer les .env, la configuration, le routeur complet ou la sécurité du fork.

## Bilan du 31 décembre 2026

Intégration locale des deux PR, contrôles automatisés et recette partielle sur MariaDB terminés. Recette humaine encore nécessaire. Aucun commit, push ou merge. Reprise consacrée aux contrôles, au journal et aux captures, sans changement du code applicatif.

### PR 6 — Candidat

Import sélectif des pages, du thème et de candidatService.tsx. Navigation, saisie en arabe, informations personnelles, photo, CV, parcours, documents, sélection, confirmation et notifications du jury repris. Filtres, pagination, progression et suivi du dépôt conservés. La page Postuler reste consultable. Le serveur impose les périodes et les conditions de candidature. Les liens sans destination ont été remplacés par le suivi existant ou une indication pour obtenir les modèles auprès de la Scolarité.

Règle 2 validée par le demandeur. Pour postuler et confirmer, chaque diplôme requis doit avoir ses deux annexes, diplôme et relevé, avec chemin renseigné sur le même enregistrement académique. Parcours admis, BAC et ingénieur, ou BAC, BAC+2, licence et master. Le contrôle en base ne garantit pas la présence physique du fichier. Le choix final exige un résultat favorable validé et publié. Un résultat contradictoire reste en attente.

### PR 7 — Scolarité

Reprise du tableau, des indicateurs, de la recherche, de la pagination, du dialogue, des DTO et de scolariteService.tsx. ScolariteController et ScolariteService utilisent l’inscription unique créée au choix final. Une admission favorable seule ne génère aucune inscription supplémentaire. Le dossier doit correspondre au choix confirmé et au résultat publié. Verrouillage du candidat lors des changements. Les documents restent servis par le contrôleur privé existant.

La déclaration de dépôt du candidat reste distincte de la réception physique par la Scolarité pendant DEPOT. La notification DOSSIER_RECU évite la double réception. Commentaire et validation suivent la période INSCRIPTION. Validation et annulation synchronisent le dossier et l’inscription. Anciennes routes conservées, sans nouvelle étape CED.

### Fichiers communs et conservation

- App.tsx conserve EspaceAutorise pour chaque espace. Suppression du filtre de navigation CanPostuler devenu incomplet. Suivi.tsx conserve le suivi et le dépôt. ConfigResponse et PostulerResponse exposent les données du parcours et du choix.
- InscriptionRepository filtre les dossiers admissibles. NotificationRepository et NotificationService complètent les alertes. EDoctoratApplicationTests couvre les deux flux.
- Nouvelle comparaison SHA-256 des 27 fichiers sauvegardés. 24 identiques, dont les écrans, le service frontend, les commissions et les PV Professeur. Les deux fichiers de notifications ne comportent que des ajouts hors fins de ligne. Dans le test partagé, les pièces obligatoires remplacent notamment l’ancienne attente d’une liste vide. Les contrôles Professeur sont conservés.
- Aucun changement de dépendances, de configuration Spring, de filtres JWT, de connexion, de CSS global ou de fichiers de documents locaux. Les deux .env restent ignorés. SecurityConfig limite /api/scolarite/** au rôle SCOLARITE, également exigé par le contrôleur, et /api/candidat/** au rôle CANDIDAT.
- Deux comptages en transaction de lecture seule sur edoctorat_db, port 3306, donnent 95 sujets, 28 laboratoires, 20 formations, 3 CED, 9 commissions et 12 associations commission-sujet. Aucun test d’écriture sur cette base. Ces volumes ne constituent pas une comparaison ligne à ligne.

### Tests et preuves

1. Phase initiale sur copie isolée H2, 33 tests Maven réussis, aucun échec, erreur ou test ignoré. TypeScript, ESLint ciblé et build Vite réussis. Lint global sans erreur avec 11 avertissements. Avertissements de taille des bundles et de mise à jour Browserslist.
2. Chrome avec API simulées, comparaison des composants des PR dans la même enveloppe Vite à 1380 et 390 px. Vérification du profil, parcours, choix, notifications, doublon 409, confirmation du choix final, recherche, pagination et actions Scolarité. Les deux fichiers de thème ont la même empreinte Git que dans les PR. Les composants ont été adaptés au projet.
3. Reprise sur copie des sources dans back-end/target/recette67, MariaDB 10.11.19 indépendante sur 127.0.0.1 port 33467. Seule la copie de test a changé pour cibler la base dédiée, son pilote MySQL, le dialecte MariaDB, la création du schéma et la vérification de l’URL. Les 6 tests de EDoctoratApplicationTests passent, zéro échec, erreur ou omission. Ce sont des tests déjà inclus dans les 33. Couverture des périodes, droits, pièces manquantes, publication, doublons, choix unique malgré deux admissions, réception en double, commentaire, validation et flux antérieur.
4. Chrome avec Vite 3047 et serveur HTTP Spring 8047 sur boucle locale, sessions JWT de test émises par le service du projet pour un utilisateur fictif multirôle avec un rôle signé à la fois. La copie de recette a conservé la transaction du scénario après choix et déclaration du dépôt. Aucun remplacement des réponses métier. Google et les polices externes ont été bloqués dans ce navigateur. Pas de vraie connexion OAuth. Les services temporaires sont arrêtés. Les ports existants 3000, 8000 et 3306 ont été préservés.

| Espace | Observation avec les API réelles sur données fictives |
| --- | --- |
| Candidat | Racine .cd-app, profil, campagne, parcours, suivi, sujets, choix et notifications en HTTP 200. Le choix final apparaît. Accès aux dossiers Scolarité refusé en 403. |
| Professeur | Commissions, participants, catalogue et profil en 200. |
| Directeur Labo | Route /labo-dashboard, catalogue, sujets, formations et candidats en 200. La sous-route /labo-dashboard/sujets essayée initialement n’existe pas. |
| Directeur Pôle | /pole-dashboard/sujets et liste des sujets en 200. |
| Scolarité | Racine .sc-app, dossier, détail et documents en 200. Réception, commentaire, validation, annulation puis revalidation en 200. État validé après rechargement. |
| Coordonnateur | Aucune inscription après annulation ni sans affectation. Après affectation à la formation fictive, le même choix validé apparaît dans les inscrits. Le responsable sans nom dans la fixture s’affiche « null null ». |

### Captures Chrome

| Interface | PR simulée | Intégration simulée | API Spring et MariaDB de recette |
| --- | --- | --- | --- |
| Candidat | [1380](candidat-pr-1380.png) · [390](candidat-pr-390.png) | [1380](candidat-integre-1380.png) · [390](candidat-integre-390.png) | [1380](candidat-api-1380.png) · [390](candidat-api-390.png) · [Notifications](candidat-api-notifications.png) |
| Scolarité | [1380](scolarite-pr-1380.png) · [390](scolarite-pr-390.png) | [1380](scolarite-integre-1380.png) · [390](scolarite-integre-390.png) | [1380](scolarite-api-1380.png) · [390](scolarite-api-390.png) · [Coordonnateur](coordonnateur-api.png) |

Aucun dépassement horizontal de la page à 390 px avec les API réelles.

### Recette manuelle restante sur environnement dédié

1. Démarrer le backend intégré depuis IntelliJ avec une base de recette et le frontend avec npm run dev. Utiliser des comptes distincts autorisés, vérifier connexion classique, Google, changement de rôle et déconnexion.
2. Déposer de vrais fichiers de test, relire le profil arabe, le CV, la photo, les diplômes et les relevés. Vérifier la lecture privée et le refus en l’absence d’une pièce à la candidature puis à la confirmation.
3. Parcourir les périodes avec des comptes séparés. Faire traiter une candidature par une commission de test, vérifier notation, PV, publication et choix final depuis Chrome. Vérifier les notifications et les documents après réception, validation et annulation. Comparer deux coordonnateurs de formations distinctes. Contrôler les noms manquants et les éventuels envois externes en bac à sable.

### État Git et restauration facultative

HEAD 7ea983a sur integration/candidat-scolarite. Aucun conflit Git en suspens, index vide, deux stashes conservés. git diff --check réussi. Les modifications et captures restent locales. Pour retrouver les sources d’avant intégration dans un nouveau répertoire frère vide, depuis la racine du dépôt, exécuter dans PowerShell uniquement si nécessaire.

```powershell
git worktree add --detach ../edoctorat-avant-douae 7ea983a
if ($LASTEXITCODE -eq 0) {
    robocopy .git\avant-douae-7ea983a ..\edoctorat-avant-douae /E
}
```

Cette procédure non exécutée laisse la branche intégrée en place. Les fichiers ignorés, dont les .env et les documents, restent dans le répertoire initial. La sauvegarde locale sous .git ne remplace pas une sauvegarde de la base.
