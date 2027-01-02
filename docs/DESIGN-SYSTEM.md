# eDoctorat · USMBA Fès

## Décisions d’architecture avant implémentation

Le portail utilisait quatre chiffres constants et deux annuaires statiques. Seul GET /api/public/campagne fournissait des données publiques. Les DTO privés de sujets comportent des informations sur les personnes. Les réutiliser publiquement donnerait des informations inutiles aux visiteurs.

Créer GET /api/public/catalogue, en lecture seule et sans changement de schéma. Réserver son contrat à des projections explicites des centres, unités, formations et sujets publiés. Renvoyer les identifiants de rattachement nécessaires à la navigation et les libellés institutionnels. Aucune donnée de compte, coordonnée, candidature, décision, pièce, URL de fichier ou sujet non publié. Seul ce GET précis est ajouté aux routes publiques. Ne pas mettre le catalogue en stockage persistant. Les calendriers restent ceux du Pôle, en heure du Maroc. Aucun calendrier parallèle.

## Direction

Le premier concept de mosaïque d’images en concurrence avec les actions a été écarté. Une seule grande gravure de Fès donne son identité au portail. La composition à gauche regroupe la recherche et les démarches, la partie droite est réservée au paysage. Le bleu de l’encre, le papier clair et le soleil safran relient les vues. Sur les pages de travail, la gravure se retire pour laisser le premier plan aux dossiers, aux dates et aux décisions.



## Identité et lecture

Le portail se lit comme une publication de l’université. La gravure panoramique est une illustration originale générée pour le projet, évocatrice de Fès. Elle ne représente pas un bâtiment universitaire identifié. L’emblème est issu du logo déjà fourni. Toujours l’associer au nom eDoctorat et à la mention USMBA. Le motif à huit branches sert de repère de rubrique. Le titre, la recherche et les dates restent du texte accessible indépendamment des images.

| Élément | Choix et usage |
| --- | --- |
| Encre | `--ink` #102D54 pour les titres, le rail et les actions de premier niveau |
| Bleu | `--lapis` #174897 pour les liens, les actions et les jours associés à une période |
| Papier | `--paper` #FBF6EA pour la gravure et le parcours de découverte |
| Safran | `--honey` #BC7920 pour les motifs et les repères graphiques. Ne pas l’utiliser seul pour signaler un état |
| Appuis | `--slate` #50637D pour le texte secondaire, `--rule` #DBE2EC pour les séparations, `--mist` #EFF4FB pour les surfaces de consultation |
| États | Vert profond et libellé pour l’ouverture ou la validation, ambre et texte pour l’attente, rouge et motif explicite pour l’erreur. Conserver les libellés métier des décisions |
| Typographie | Source Serif 4 pour l’édition, DM Sans pour les outils. Polices variables latines servies localement avec licences dans src/assets/fonts. Repli système pour les glyphes arabes. Utiliser bdi ou dir=auto pour les libellés mixtes |
| Échelle | Corps 16 px, données 14–15 px, rubriques 12 px, titres de travail de 26 à 36 px. Grille de 4 px, écarts préférés de 8, 12, 16, 24, 32 px. Contrôles de 40–48 px. Rayons de 8–10 px pour les actions et 16 px pour les surfaces. Ombre légère `--lift` réservée aux surfaces superposées |
| Pictogrammes | Lucide, 16–20 px dans les actions, 26 px dans les accès rapides. Les commandes réduites à une icône doivent porter un nom accessible |

## Composants et responsabilités

- `front-end/src/index.css` et `tailwind.config.ts` portent les polices et les couleurs shadcn. `design.css` contient les variables globales, le portail, le focus et la réduction de mouvement. `workspace.css` contient les règles des espaces de travail, du jury et des formulaires d’accès.
- `components/layout` regroupe Brand, Header, Footer, Workspace et le sélecteur de rôle existant. Le bureau réserve le rail aux espaces avec plusieurs listes. Sur petit écran, une feuille Radix donne accès aux mêmes routes. Le candidat garde sa navigation basse, ses alertes, sa photo et la progression de son dossier. La scolarité conserve les compteurs et traitements de dossiers. La coordination part des inscriptions accessibles à l’utilisateur.
- `App.tsx` conserve les contrôles de route. Le chargement différé React sépare les pages métier et d’authentification du portail. Un état de chargement est annoncé pendant la transition. La navigation au clavier dispose d’un lien d’évitement et d’un focus visible. Les listes et les erreurs ne doivent jamais apparaître comme un tableau vide pendant une requête.
- `pages/home` possède les écrans publics. Les paramètres de recherche du catalogue sont portés par l’URL. Les fiches dépliables relient les entités du catalogue. La vue mensuelle et la chronologie partagent la réponse du Pôle. Une journée sélectionnée restreint la chronologie. Sans sélection, toutes les étapes filtrées restent consultables. Le calendrier est relu toutes les 30 secondes. Le serveur reste la référence pour toute autorisation.
- `components/CascadeFilters.tsx` et `usePerimetre.tsx` proposent les options des seules lignes accessibles. Changer un parent retire les sélections dépendantes. Les options longues sont recherchables au-delà de sept valeurs. Les filtres actifs peuvent se retirer séparément. Le statut, le texte et le périmètre s’appliquent avant `usePagination`. Passer la clé des critères en troisième argument pour réinitialiser la page quand deux recherches ont le même nombre de résultats.
- Les tableaux de consultation utilisent un en-tête sémantique. Sur les tables adaptées, chaque cellule porte le même libellé dans `data-field`. À 760 px et moins, chaque ligne devient une fiche verticale. Conserver l’ordre du tableau et un nom accessible pour les boutons. Les vues complexes peuvent garder un défilement interne. Vérifier les actions sur une largeur de 360 px.
- `pages/professeur/pages` possède les sujets, commissions, listes de convocation, dossiers, notation, résultats et PV. Les recherches de convocation agissent indépendamment. Un retrait groupé avec recherche active ne retire que les résultats visibles. La sélection préparée reste locale. Seul le bouton de confirmation existant soumet les identifiants. Une note zéro reste distincte d’une valeur manquante. Les documents continuent de passer par le client authentifié.
- Les formulaires emploient un libellé, la contrainte du champ et une erreur contextualisée. Les dialogues et panneaux utilisent Radix pour le focus et la fermeture. Les actions sensibles gardent leur confirmation. Les notifications restent des retours métier du serveur. Une erreur de catalogue permet de réessayer, une absence de dates ne suppose ni une campagne ouverte ni une campagne fermée.
- Les styles spécifiques de Douae restent dans les thèmes candidat et scolarité. Les autres pages résident dans leur dossier de rôle. Coordonner toute modification de la navigation, des contrôles communs, des types partagés ou des contrats d’API avant de faire évoluer une seule page.

## Données et édition

L’état de campagne et les volumes ne sont jamais saisis dans le frontend. Le portail interroge les deux lectures publiques. Les dates et heures proviennent des instants du backend affichés dans Africa/Casablanca. La création de compte reste accessible depuis la pré-inscription. La candidature, l’entretien et le choix renvoient au calendrier hors période. Aucun statut d’admission n’est calculé par le portail.

Les actualités sont une sélection éditoriale, sans collecte automatique. Les dates indiquent la tenue des événements. Les liens renvoient à [l’affiche du colloque](https://www.encg.usmba.ac.ma/storage/evenement_pdfs/4cl7PrkyCL023gzEm56usP8urvaok0samRI36CQk.pdf), à [la journée d’intégration](https://www.encg.usmba.ac.ma/storage/evenement_pdfs/eSM0CVUGmwoMT5QLhznJSz6q7edkDXCyzfG9Gpin.pdf) et aux [manifestations de la Faculté des sciences](https://www.crm.fsdm.usmba.ac.ma/Events). Vérifier les liens et archiver les événements passés lors de la revue éditoriale. Si une administration devient nécessaire, prévoir un titre, un type, un établissement, un lien officiel, deux dates d’événement, une date de publication, une date d’archivage et une validation par un responsable éditorial. Ne pas publier automatiquement une échéance interne.

Les informations institutionnelles s’appuient sur [la présentation du Pôle](https://www.usmba.ac.ma/~usmba2/new/pole-des-etudes-doctorales/) et sur [les coordonnées de la présidence en première page de la charte](https://www.usmba.ac.ma/~usmba2/wp-content/uploads/2025/09/Charte-Propriete-Intellectuelle-USMBA-avec-cachet.pdf#page=1).

## Recherche et outillage

Les références suivantes ont été consultées par leurs pages ou extraits publics. Aucun accès aux interfaces privées de ces services.

- [GCD USMBA](https://gcd.usmba.ac.ma/) et [UM5](https://preins-doctorat.um5.ac.ma/index.php) ont orienté la présentation des échéances et de l’ouverture des démarches.
- [ADUM](https://adum.fr/script/formations.pl?mod=388818) et [Oxford Graduate Admissions](https://www.ox.ac.uk/admissions/graduate/courses) ont inspiré le point d’entrée par la recherche et la navigation entre formations.
- Les documentations de [Linear](https://linear.app/docs/filters), [Attio](https://attio.com/help/reference/managing-your-data/views/filter-and-sort-views) et [Notion](https://www.notion.com/help/views-filters-and-sorts) ont servi de repères pour les filtres compacts. Le parcours de sélection et la navigation contextuelle s’inspirent des principes présentés par [Ashby](https://docs.ashbyhq.com/candidate-pipeline) et [Vercel](https://vercel.com/changelog/dashboard-navigation-redesign-rollout).

Skills appliqués — frontend-design pour la composition, ui-ux-pro-max pour la hiérarchie et les contrastes, web-design-guidelines pour la revue des contrôles, vercel-react-best-practices pour le découpage et les chargements, playwright pour les vérifications Chrome. Le skill find-skills était absent. Recherche de sa source maintenue, aucune installation nécessaire.

Bibliothèques réutilisées — React, React Router, Tailwind, shadcn/ui, Radix, Lucide, Framer Motion et TanStack Query. Chrome piloté par Playwright, formatage local avec Prettier. Illustration générée avec ImageGen, polices locales Fontsource. Aucun nouvel ajout au gestionnaire de paquets.

[Galerie des captures](design/index.html) · [Recette et limites](design/RECETTE.md) · [Inventaire des fichiers](design/FICHIERS.md)
