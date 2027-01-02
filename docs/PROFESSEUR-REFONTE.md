# Espace professeur — refonte

Branche `feature/refonte-professeur`, après la PR 4. Aucun changement du schéma, de la connexion ou des interfaces des autres rôles.

## Réalisé

- Audit des contrôles de rôle, participation, responsabilité, calendrier, accès aux pièces et transmission. Réemploi des routes participant, commissions, dossiers et flux. Les documents passent par le client authentifié. Les aperçus utilisent des URL temporaires révoquées à la fermeture.
- Commissions et jury dans `front-end/src/pages/professeur/pages`. Les requêtes sont séparées par commission et sujet. Les notifications existantes sont lues en une requête par couple. Les créations partagent un verrou de commission. Le service actuel crée des notifications internes sans envoyer de courriel.
- Examiner conserve les zéros, l’absence sans notes et le verrouillage. La liste provient de Examiner. Résultats groupe les lignes avant filtrage et transmet la section entière au laboratoire. Le Pôle garde la publication.
- `PvIndividuel.java` reçoit uniquement les évaluations de la section autorisée. Les PV globaux gardent leur générateur. Modèle A4 original à valider par l’établissement. Logo repris de `front-end/src/assets/logo.png`. Année déduite de la date de séance avec rentrée en septembre, établissement affiché selon l’identifiant de la formation. Le rendu arabe utilise les polices du système.

## Références

- [USMBA, calendrier du cycle doctoral](https://gcd.usmba.ac.ma/) pour les étapes de sélection et les listes.
- [Faculté des sciences de Rabat, commission de sélection doctorale 2025/2026](https://www.fsr.ac.ma/DOC/Preselections/Cycle_Doctorat/Liste_entretien/LGRN.pdf) pour la structure institutionnelle et la référence à la session.

## Vérification

Maven sur H2, 33 tests réussis. PDF de 1, 10, 50 et 100 candidats générés avec `mvn "-Dpreview=true" test` depuis back-end, sous target. TypeScript et Vite réussis. ESLint ciblé propre, 11 avertissements globaux. Chrome avec API simulée, données de démonstration uniquement dans les captures.

[Commissions](commissions.png) · [Convocation](convocation.png) · [Notation](notation.png) · [Résultats](resultats.png) · [Tablette](mobile-820.png) · [Téléphone](mobile-390.png)

## À vérifier sur une instance de démonstration isolée

1. Relancer le backend compilé et Vite, ouvrir /professeur-dashboard/commissions avec un professeur membre et responsable. Vérifier les séances sans sujet ou non validées.
2. Pendant la période de convocation, sélectionner un sujet, déplacer des candidats et confirmer. Rouvrir et vérifier les notifications. Ne pas utiliser les données de production.
3. Après la séance en période de notation, enregistrer une note nulle au sens numérique (0), puis une absence sans notes. Vérifier après rechargement, consulter une pièce réelle autorisée et comparer le PDF aux évaluations.
4. Dans Résultats, filtrer par CNE et transmettre la section complète. Vérifier le verrouillage, la réception côté laboratoire et l’absence de publication automatique.
5. Faire confirmer la présentation, l’année universitaire, le libellé d’établissement et l’usage du logo par l’USMBA avant diffusion.
