# Suivi eDoctorat

Branche feature/edoctorat-finalisation · neuf parties traitées et vérifiées par scénarios · recette continue en attente.

- 20a3e80 — intégration des cinq retraits manuels de ParcoursFlux.
- e82052b — flux professeur → laboratoire → Pôle, CED en consultation, évaluations et PV, clôture des choix.
- 770bb46 — catalogue autorisé, identifiants réels, tableaux filtrés et inscrits.
- 84f3f15 — Bilan, Listes, Publication, tableaux par rôle et contrôle des conflits.
- f03bc2f — Campagne, calendrier public, candidature et notifications.
- Fichiers de recette : EDoctoratApplicationTests.java, front-end/tests/flux.cjs, docs/WORKFLOW.md.
- Vérifications : 16 tests H2 et 6 tests Spring sur MariaDB isolée, TypeScript, ESLint (15 avertissements), build Vite et Chrome Playwright sur API simulée. Scénarios et endpoints dans WORKFLOW.md.
- Reste : parcours continu sur serveur de recette, Google et courriel réels, revue du modèle de PV et des historiques contradictoires.
- Prochaine action : recette manuelle avec des comptes distincts puis validation du responsable. Aucun push ni merge.
