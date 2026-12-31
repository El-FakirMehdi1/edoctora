# Authentification locale sous Windows

Depuis la racine ou back-end, seul le profil dev hors production importe le fichier back-end/.env au format Java Properties (sans guillemets, antislashs doublés). Les variables du processus sont prioritaires. Utiliser une clé JWT_SECRET aléatoire neuve de 64 octets encodée en Base64, DB_USERNAME et DB_PASSWORD pour MariaDB locale. Définir SPRING_JPA_HIBERNATE_DDL_AUTO=none pour la base existante.

Dans IntelliJ, ouvrir le projet Maven avec JDK 26, choisir back-end comme répertoire de travail de la classe principale et dev comme profil actif. Dans PowerShell depuis back-end :

```powershell
$env:SPRING_PROFILES_ACTIVE = 'dev'
mvn spring-boot:run
```

Le port 8000 doit être libre. Pour les tests locaux uniquement, définir ALLOW_PROFESSOR_PASSWORD=true dans back-end/.env avec le profil dev seul. En production, exclure les profils locaux et utiliser une clé JWT distincte. Les jetons déjà émis restent valides jusqu’à expiration avec la même clé.

Depuis front-end, lancer npm run dev sur le port 3000. Définir VITE_GOOGLE_CLIENT_ID identique à GOOGLE_CLIENT_ID et VITE_API_BASE_URL=http://localhost:8000. Autoriser http://localhost:3000 dans les origines JavaScript du client Web Google. Redémarrer Vite après modification. La vérification du jeton Google utilise l’identifiant public. Révoquer l’ancien secret Google exposé.

Pour SendGrid, renseigner SENDGRID_API_KEY, SENDER_EMAIL (expéditeur vérifié) et FRONTEND_URL=http://localhost:3000. SMTP est inutilisé.

## Production

Activer prod sans dev. Fournir DB_URL (JDBC), DB_USERNAME, DB_PASSWORD, JWT_SECRET, GOOGLE_CLIENT_ID et FRONTEND_URL via l?environnement du service. D?finir CORS_ORIGINS avec des origines HTTPS exactes s?par?es par des virgules, sans chemin ni barre finale. Une liste vide bloque les requ?tes CORS. Le sch?ma est g?r? s?par?ment. Aucun fichier .env requis.
