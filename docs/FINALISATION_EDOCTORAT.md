# Finalisation eDoctorat

Branche feature/edoctorat-finalisation issue de main d151c07, identique au HEAD distant lors du contrôle. Trois modifications locales préexistantes dans application.properties, package.json et directeurLaboService.tsx. Le service local cible déjà PUT /api/commission/{id}/valider/. Correction enregistr?e s?par?ment dans ea00986.

Spring Boot et JPA utilisent PostgreSQL. Le filtre JWT fournit le principal Spring. React appelle les contrôleurs via les services TypeScript. Sous Windows, exécuter mvn spring-boot:run dans back-end avec une base de développement configurée et npm.cmd run dev dans front-end.

Le build Vite initial et après correction réussit avec un avertissement de taille. La compilation Java réussit. Le démarrage avec une connexion volontairement indisponible échoue dans JPA. Aucune vérification de persistance PostgreSQL ni session OAuth réelle. Depuis back-end, mvn -o test -Dtest=CommissionServiceTest réussit avec deux tests Mockito.

| Rôle | Fonctionnalité demandée | État initial | Modification réalisée | Test effectué | État final |
|---|---|---|---|---|---|
| Directeur labo | Validation | Erreur absorbée et état forcé | Contrôle du directeur du laboratoire, relecture API et validation répétable | Deux tests unitaires et build | Persistance à vérifier |
| Directeur labo | Commissions | Liste globale sans associations | GET /api/commission/ et détail filtrés, participants et sujets issus des examens | Compilation | Association sans examen à réaliser |
| Directeur labo | Retrait présélection | Callback vide et ancienne route simulant un succès | Navigation retirée et POST convoque-candidat supprimé | Build | Contrôle navigateur en attente |
| Directeur labo | OAuth, changement de rôle, candidats, sujets, CSV, résultats, inscrits, PV global | Listes globales détectées, reste à auditer | Aucune | Aucun | À traiter |
| Professeur | OAuth, sujets, candidats, commissions, évaluations, convocations, inscriptions, PV individuel | Service de convocation distinct identifié | Aucune | Aucun | À vérifier |
| Candidat | Compte, dossier, CV, photo, diplômes, trois candidatures, notifications | À auditer | Aucune | Aucun | À traiter |
| CED | Trois périmètres, candidats, sujets, résultats, inscrits et rapport | À auditer | Aucune | Aucun | À traiter |
| Pôle | Consultations, rapport, calendrier, publication LP et LA | À auditer | Aucune | Aucun | À traiter |
| Scolarité | Réception, validation et commentaire | À auditer | Aucune | Aucun | À traiter |
| Coordonnateur | Inscrits par formation | À auditer | Aucune | Aucun | À traiter |

Poursuivre par la sécurisation des écritures et la relation commission-sujet, puis les parcours par rôle et les essais intégrés sur base isolée. Les deux fichiers .env et des documents uploads sont suivis. Retirer ces fichiers de l’index et renouveler les secrets exposés.

## Commissions

Le pilote MySQL d?clar? par Maven et charg? par Hikari refuse l?URL PostgreSQL forc?e en test avant connexion r?seau. Reproduction avec URL en boucle locale sur port 1 et ddl-auto=validate. Configuration locale intacte.

La table additive professeur_commission_sujet (commission_id, sujet_id) est requise avant d?ploiement. Le mapping JPA la cr?e en mode update. En mode validate, cr?er cette table avec deux cl?s ?trang?res vers professeur_commission et professeur_sujet et une cl? primaire composite. Les anciennes associations restent lisibles via Examiner. Les sujets historiques sans trace sont impossibles ? d?duire. Le responsable de chaque sujet est ajout? aux participants dans son laboratoire. La cr?ation est transactionnelle et la s?lection des candidats revient au professeur. Trois tests CommissionServiceTest r?ussis, build Vite r?ussi apr?s correction de la fermeture JSX. V?rifier la suppression des liens participants en base et la modification des associations.

## R?sultats

GET /api/labo_candidat/ parcourt les commissions dirig?es et contr?le le laboratoire du sujet. L?onglet charge ? son ouverture avec recherche et filtres. La validation administrative refuse les changements de d?cision et les r?sultats publi?s. Les candidatures jointes sont filtr?es avant projection. Build r?ussi apr?s correction JSX et trois tests de commission r?ussis. Tests inter-laboratoires HTTP en attente.

## Proc?s-verbaux

GET /api/commissions/{commissionId}/sujets/{sujetId}/pv/ utilise le principal Spring, v?rifie le profil, la participation, la relation et la responsabilit?. Anciennes causes possibles du 403 : profil absent, participant absent ou responsable diff?rent. L'interface pr?sentait aussi les sujets des coll?gues. Aucune trace HTTP authentifi?e ne permet d?attribuer le refus initial ? un cas pr?cis. Les ?valuations sont limit?es au couple demand?. GET /api/labo/pv/ produit toutes les sections du laboratoire dirig?, toutes dates confondues. Un laboratoire sans section re?oit HTTP 204. Suppression des statistiques fixes et du bouton Excel simul?. PDFBox Helvetica couvre les accents latins mais les caract?res non repr?sentables sont remplac?s. Test PDFBox de lecture sur 100 examens r?ussi avec pagination et d?cisions. V?rification graphique et tests de comptes en attente.

## Import et inscriptions

POST /api/directeur-labo/sujets/import/ accepte file multipart et confirmer=false ou true. CSV UTF-8 s?par? par virgules avec titre,description,email_professeur,email_codirecteur,formation_doctorale. Le codirecteur est facultatif. La formation est identifi?e par titre unique ou identifiant. Les professeurs doivent relever du laboratoire dirig?. Maximum 500 lignes, 1 Mo. Tout rejet emp?che l'insertion. Une confirmation revalide le fichier et cr?e les brouillons en transaction. Doublon d?fini par titre normalis? et professeur. Des imports concurrents n?cessitent encore une contrainte SQL adapt?e aux doublons historiques. Deux tests du lecteur CSV passent dont accents, guillemets, champs multilignes et fichiers rejet?s. Six tests au total et build Vite r?ussi.

GET /api/directeur-labo/inscrits/ filtre Inscription par laboratoire du responsable et expose la date de d?p?t disponible. La validation indique le statut du dossier. Test de filtrage multi-comptes en attente.

## Professeur

Une convocation exige une commission valid?e dont la date n?est pas pass?e, un sujet associ? et un professeur participant responsable. Le lot est pr?valid? sous verrou de commission, puis la transaction cr?e les notifications et les examens manquants. Le champ additif professeur_examiner.notes_en_attente est un bool?en nullable. Les anciens enregistrements conservent leurs notes. Pr?voir cette colonne en mode validate. D?cisions existantes conserv?es. Notes entre 0 et 20. Les d?cisions valid?es ou publi?es sont verrouill?es. Six tests cibl?s r?ussis et Vite compil?. Les essais de concurrence, les notifications re?ues, les notes et l'acc?s aux inscriptions n?cessitent encore des tests int?gr?s.

## Authentification

Les jetons access et refresh ont des usages distincts. Le filtre charge les droits du compte actif depuis la base. Google exige une adresse v?rifi?e et un compte actif d?j? habilit?. Le changement de r?le v?rifie le groupe en base. Prot?ger les groupes professeur, directeur_labo, directeur_ced, directeur_pole, scolarite et candidat via Spring. V?rifier les doubles profils en int?gration. Sept tests unitaires r?ussis dont la confusion de jetons, et build Vite r?ussi. Connexion Google r?elle en attente.

Copier les exemples d?environnement dans chaque module et renseigner les secrets hors Git. Les anciens fichiers suivis restent dans l?historique, r?voquer les secrets expos?s et renouveler les cl?s. La configuration application.properties locale doit ?tre fournie au d?marrage. Les services de documents candidats utilisent le jeton pour d?terminer le propri?taire. Contr?le crois? de t?l?chargement en attente.

## Candidatures, publication et dossiers

Le calendrier utilise des intitul?s libres. Pour ouvrir les candidatures, d?finir ? D?p?t des candidatures ? avec public ? Candidats ? ou ? Tous ?. Utiliser ? Publication liste principale ? et ? Publication liste attente ? pour les deux listes. Les bornes sont inclusives. Sans p?riode reconnue, les op?rations sont ferm?es. La limite de trois est contr?l?e apr?s verrou du candidat. Les candidatures confirm?es sont verrouill?es. Le choix d?finitif suppose une admission principale publi?e et valid?e. Une place sur liste d'attente seule ne suffit pas. Un choix cr?e une inscription en attente. La scolarit? re?oit le dossier, conserve la remarque et valide l'inscription. Le statut historique 0 indique un dossier ? compl?ter et 1 un dossier valid?. Le professeur voit uniquement les inscriptions valid?es de ses sujets. Le CED est recherch? par le username du principal Spring.

Les publications s?rialisent les r?sultats valid?s non publi?s et cr?ent des notifications en base. Les d?cisions historiques restent intactes. La synth?se du PV compte les candidats distincts s?par?ment des ?valuations. Les deux tests de calendrier passent, neuf tests unitaires au total. Le contr?le TypeScript a d?tect? les imports Angular inutilis?s et des mod?les incomplets. Recontr?ler apr?s int?gration.

Contr?le apr?s publication et choix final : neuf tests Maven r?ussis, tsc --noEmit -p tsconfig.app.json r?ussi et build Vite r?ussi.

## Tests isol?s

Dans back-end lancer mvn test. H2 est limit? au scope test. La configuration de test cr?e uniquement le sch?ma en m?moire et ?choue ? la premi?re erreur DDL. Onze tests passent. Le test d'int?gration persiste une commission, un sujet sans examen et les entit?s li?es, valide, vide le contexte JPA, relit le statut et le sujet puis refuse un autre directeur. Cette op?ration est transactionnelle et annul?e en fin de test. La relecture ne simule pas un red?marrage du serveur.

## Coordination et directions

GET /api/coordonnateur/inscrits/ et /coordonnateur-dashboard utilisent le groupe coordonnateur et la relation FormationDoctorale.coordonnateur. Attribuer le groupe et affecter le professeur ? chaque formation autoris?e. Aucun compte ou groupe cr?? automatiquement. La colonne facultative coordonnateur_professeur_id pointe vers professeur_professeur.id. Si l?application utilise validate, pr?parer cet ajout avant d?marrage. Le dossier est projet? sur une vue limit?e. Les trois directions de centre utilisent leur relation Ced.directeur. Les rapports restent au format CSV. Le centre est recherch? par username, les inscriptions valid?es sont regroup?es par formation. Le p?le couvre le p?rim?tre global existant.

Les tests H2 obtiennent une inscription valid?e pour la personne affect?e, z?ro pour une autre et z?ro apr?s invalidation. Le profil professeur seul est refus?. Pour le PV du responsable sans participation le test reproduit le statut 403, puis 200 apr?s ajout du membre, puis 403 pour un sujet hors commission. Onze tests Maven r?ussis. TypeScript et Vite passent apr?s correction de replaceAll. Compte r?el et parcours graphique non exerc?s.

## Commissions, acc?s aux pi?ces et authentification

PUT et DELETE /api/commission/{id}/ utilisent un verrou et v?rifient le laboratoire, le statut et les examens. PUT accepte une nouvelle composition compl?te si participantIds et sujetIds sont fournis ensemble. Le formulaire courant modifie date, lieu et heure. Les sujets sont d?pliables dans la liste.

Le dossier candidat et le parcours sont accessibles par CNE aux enseignants concern?s par les candidatures ou les commissions, aux responsables du laboratoire comp?tent et ? la scolarit? pour les dossiers d'inscription. GET /api/dossiers/{cne}/documents renvoie les r?f?rences autoris?es. GET /api/dossiers/{cne}/documents/{type} et GET /api/dossiers/{cne}/documents/{id}/{type} rev?rifient les liens et renvoient les pi?ces en téléchargement priv?. Les utilisateurs sans dossier autoris? re?oivent 404. Les fichiers des candidats sont hors du r?pertoire static. Les v?rifications de contenu contr?lent l'enveloppe PDF et les dimensions des photos.

Les nouveaux comptes candidats utilisent la validation par courriel. Tester le relais avant ouverture. Le test Spring remplace le service d'envoi par un double et v?rifie l'activation et l?absence de privil?ge professeur. L'acc?s au PV et les invitations sont exerc?s sur donn?es H2. Le test d?int?gration envoie deux fois la m?me sélection, refuse un lot avec une candidature inconnue et v?rifie le nombre d?examens, de convocations et les notes non saisies. L?import CSV est test? sur un doublon, en pr?visualisation puis en confirmation. Les tests H2 couvrent la limite de trois, le refus du quatri?me, le sujet non publi?, la confirmation, le choix apr?s publication et son idempotence.

## Parcours v?rifi?s sur donn?es isol?es

Validation et modification des commissions utilisent des transactions et des verrous. Les sujets du professeur utilisent /api/professeur/sujets et DTO de cr?ation et modification. Les comptes candidats sont inactifs jusqu?? v?rification, sans auto-attribution des r?les. Le fichier propri?t?s de travail configure MySQL sur le port HTTP 8000. Le d?marrage avec une URL PostgreSQL forc?e est incompatible avec ce pilote. Le serveur de d?veloppement frontend est configur? par le script local.

## V?rification compl?mentaire des dossiers

La suite Maven de 13 tests inclut les tests JPA H2, la v?rification des pi?ces avant et apr?s candidature, la lecture du PV, les limites de candidature, le courriel simul? et la persistance des associations. TypeScript sans ?mission r?ussi. La modification package.json pr?existante porte le port Vite ? 3000. Les rapports H2 sont dans target/surefire-reports.
