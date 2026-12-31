# Démarrage local

1. Dans chaque dossier, copier `.env.example` vers `.env` si le fichier local est absent. Garder les secrets dans `back-end/.env` et utiliser le format Java Properties sans guillemets. Les variables du processus sont prioritaires.
2. Démarrer MariaDB avec la base existante `edoctorat_db` sur localhost:3306. Renseigner `DB_USERNAME`, `DB_PASSWORD` et une clé `JWT_SECRET` propre au poste (64 octets aléatoires en Base64). Pour autoriser les professeurs de test avec BCrypt, définir `ALLOW_PROFESSOR_PASSWORD=true`.
3. Utiliser le même identifiant public Web pour `GOOGLE_CLIENT_ID` et `VITE_GOOGLE_CLIENT_ID`. Autoriser http://localhost:3000 dans les origines JavaScript Google. La validation du jeton Google utilise uniquement cet identifiant.
4. Dans IntelliJ, importer le projet Maven back-end avec JDK 26 et cliquer sur Run dans `EDoctoratApplication` (port 8000). Le profil par défaut dev charge automatiquement le .env depuis la racine du dépôt ou depuis back-end. En terminal, utiliser `mvn spring-boot:run` depuis back-end.
5. Depuis front-end, exécuter `npm ci` à la première installation puis `npm run dev`. Ouvrir http://localhost:3000/login. Redémarrer le service concerné après modification du .env.

Pour les notifications, renseigner `SENDGRID_API_KEY` et `SENDER_EMAIL` avec un expéditeur vérifié.

## Production

Définir explicitement `SPRING_PROFILES_ACTIVE=prod`. Fournir DB_URL (JDBC), DB_USERNAME, DB_PASSWORD, JWT_SECRET distinct, GOOGLE_CLIENT_ID et FRONTEND_URL via l’environnement du service. Définir CORS_ORIGINS avec des origines HTTPS exactes séparées par des virgules. Une liste vide bloque les requêtes CORS. Le schéma est géré séparément. Le profil prod ignore les fichiers .env locaux et réserve la connexion professeur à Google.
