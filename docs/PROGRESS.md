# Suivi eDoctorat

Branche feature/edoctorat-finalisation · neuf parties traitées et vérifiées par scénarios · recette continue en attente.

- 20a3e80 — intégration des cinq retraits manuels de ParcoursFlux.
- e82052b — flux professeur → laboratoire → Pôle, CED en consultation, évaluations et PV, clôture des choix.
- 770bb46 — catalogue autorisé, identifiants réels, tableaux filtrés et inscrits.
- 84f3f15 — Bilan, Listes, Publication, tableaux par rôle et contrôle des conflits.
- f03bc2f — Campagne, calendrier public, candidature et notifications.
- Fichiers de recette : EDoctoratApplicationTests.java, front-end/tests/flux.cjs, docs/WORKFLOW.md.
- En cours : contrôle final des parties 8 et 9. Les règles académiques historiques sont vérifiées à l’ajout et à la confirmation côté serveur.
- Vérifications : 16 tests H2 dans la suite de référence. Après le dernier correctif, les 6 tests Spring concernés passent sur H2 et sur MariaDB jetable. TypeScript, ESLint (15 avertissements), build Vite et Chrome Playwright réussis.
- Reste : recette HTTP continue par comptes distincts, pièces, Google et courriel réels, modèle des PV et historiques contradictoires.
- Prochaine action : recette manuelle avec des comptes distincts puis validation du responsable. Aucun push ni merge.
