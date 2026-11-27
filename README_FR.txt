SITE DE VOTE — L'IA JUGÉE — VERSION GITHUB PAGES
=================================================

Cette version est statique : GitHub Pages héberge les pages HTML/CSS/JS et Supabase conserve les votes.
Elle remplace le premier ZIP Flask/SQLite qui ne peut pas tourner sur GitHub Pages.

FICHIERS À ENVOYER À LA RACINE DU DÉPÔT GITHUB
- index.html
- admin.html
- results.html
- config.js
- dossier css/
- dossier js/
- .nojekyll

ÉTAPE A — CONFIGURER SUPABASE
1. Ouvrir le SQL Editor du projet Supabase.
2. Ouvrir setup_supabase.sql depuis ce dossier.
3. AVANT d'exécuter, remplacer chaque occurrence de CHANGE-ME-TO-YOUR-ADMIN-CODE-2026 par un code privé de 12 caractères ou plus.
4. Exécuter tout le script. Il crée/met à jour les fonctions utilisées par le site.
5. Ne jamais partager le code administrateur.

ÉTAPE B — AJOUTER LA CLÉ PUBLIQUE SUPABASE
1. Supabase > Project Settings > API Keys.
2. Copier la Publishable key qui commence par sb_publishable_.
3. Ouvrir config.js et remplacer PASTE_SB_PUBLISHABLE_KEY_HERE par cette clé.
4. L'URL de projet est déjà renseignée : https://gsafwffmqbykeupeeajp.supabase.co
5. Ne JAMAIS utiliser sb_secret_ ou service_role dans config.js.

ÉTAPE C — ENVOYER LES FICHIERS SUR GITHUB
1. Ouvrir le dépôt GitHub créé (ia-jugee-vote).
2. Cliquer Add file > Upload files.
3. Extraire le ZIP sur l'ordinateur.
4. Envoyer les fichiers du dossier ia_vote_githubpages à la racine du dépôt : pas le dossier parent lui-même.
5. Vérifier que index.html est visible à la racine, à côté de config.js.
6. Cliquer Commit changes.

ÉTAPE D — ACTIVER GITHUB PAGES
1. Dépôt > Settings > Pages.
2. Build and deployment > Source : Deploy from a branch.
3. Branch : main ; Folder : /(root).
4. Cliquer Save.
5. Attendre le déploiement et ouvrir l'adresse affichée par GitHub Pages.

ÉTAPE E — TESTER
- Page publique : https://VOTRE-NOM.github.io/ia-jugee-vote/
- Administration : ajouter admin.html à la fin de l'adresse.
- Résultats : ajouter results.html à la fin de l'adresse.
- L'administration affiche un QR code pour la page publique.
- Saisir le code administrateur configuré dans setup_supabase.sql.
- Tester un vote depuis un téléphone, puis vérifier le compteur admin.
- Clôturer le vote et révéler les résultats depuis le tableau admin.

LIMITES / SÉCURITÉ
- Le site ne demande ni nom ni e-mail.
- La publishable key est visible dans le navigateur par conception. La sécurité repose sur RLS et les fonctions SQL SECURITY DEFINER limitées. Ne jamais publier une secret/service_role key.
- Le système limite à un vote par identifiant de navigateur et par session, pas à une personne vérifiée. Effacer le stockage du navigateur ou utiliser un autre appareil permet de revoter.
- Le site a besoin d'Internet sur l'ordinateur et les téléphones.
- L'administration est protégée par un code vérifié côté base ; choisissez un code long et gardez-le confidentiel.
- Ce vote est consultatif et ne remplace pas le verdict du juge.
