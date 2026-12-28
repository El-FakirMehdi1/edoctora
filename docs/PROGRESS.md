# Suivi eDoctorat

Branche feature/edoctorat-finalisation. Développement des neuf parties terminé. La recette métier complète reste ouverte.

| Partie | État | Fichiers et comportement |
| --- | --- | --- |
| 1. Filtres | Terminée | CascadeFilters, perimetre, usePagination et catalogue par rôle. InscritsPole préserve la recherche, le tableau et ses exports. |
| 2. Sujets | Terminée | Publication, FicheSujet et DirecteurPoleController. Aperçu sur toutes les pages sélectionnées, validation et verrouillage serveur. |
| 3. Professeur | Terminée | CommissionsPage, ProfesseurController, Examiner et Bilan. Brouillon, absence, note zéro, transmission et PV. |
| 4. Laboratoire | Terminée | FluxController, DirecteurLaboController et Bilan. Résultats transmis, validation sans modification des notes, PV global. |
| 5. CED | Terminée | DirecteurCedService et vues CED. Résultats validés de son seul périmètre, CSV des inscrits et lecture seule. |
| 6. Pôle | Terminée | Bilan et ProcesVerbal. Compteurs distincts, conflits, périmètre filtré et PV consolidés. |
| 7. Listes | Terminée | Listes, Publication et FluxController. LP et LA séparées, autres décisions et rejeu sans doublon de notification. |
| 8. Calendrier | Terminée | Campagne, Calendrier et DirecteurPoleCalendrierService. Cinq étapes, aperçu et rediffusion. CANDIDATURES pilote aussi la modification des choix. |
| 9. Candidat | Partielle en recette | CandidatController, DiplomeService, CanPostuler, PostulerPage, SujetsChoisisPage, NotificationsPage et Suivi. Circuit du sujet au choix final testé. Pièces et activation externe à vérifier avec les comptes de recette. |

## Validation

- 16 tests H2 réussis en suite complète. Les 6 tests Spring concernés repassent après le contrôle des diplômes sur H2 et sur MariaDB isolée.
- TypeScript, Vite et Playwright Chrome réussis. ESLint : zéro erreur, 15 avertissements. Les requêtes du navigateur sont simulées. Les droits et écritures sont testés séparément côté Spring.
- Recette : EDoctoratApplicationTests.java, front-end/tests/flux.cjs et docs/WORKFLOW.md. Aucune nouvelle migration.

## Commits locaux de développement et de recette

- 20a3e80 fix(ui): intégrer le retrait manuel des parcours redondants
- e82052b fix(admission): sécuriser les décisions et PV du laboratoire au pôle et unifier la clôture des choix
- 770bb46 feat(filtres): appliquer les identifiants académiques avant pagination et publier la sélection filtrée
- 84f3f15 feat(resultats): consolider les évaluations dans un tableau par périmètre et séparer les listes LP et LA
- f03bc2f feat(campagne): grouper les périodes et clarifier les choix et décisions du candidat
- 68d318a test(recette): vérifier les sélections multi-pages et les interfaces de rôle, documenter le circuit doctoral
- 257dcd6 fix(candidat): contrôler le cursus côté serveur et tester le même dossier jusqu’au choix LP

## Prochaine action

Recette HTTP avec des identités distinctes, profil, pièces, Google et courriel réels, revue visuelle des PV et vérification des historiques ambigus. Attendre la validation du responsable. Aucun push ni merge.
