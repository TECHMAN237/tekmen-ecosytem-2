# 11 — Stack technique et infrastructure

## 1. Environnement technique connu

| Couche | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript, React, Next.js |
| Mobile | React Native, Expo, Flutter |
| Backend | Node.js, Express.js |
| Bases de données | PostgreSQL, Supabase, Firebase |
| Déploiement | Vercel, Netlify, Hostinger |
| Infrastructure & intégrations | Supabase Storage, Firebase Cloud Messaging, REST APIs, authentification, hébergement cloud, intégrations IA, intégration hardware/software IoT |
| Outils IA de dev | Google AI Studio (utilisé ou exploré), Claude / Claude Code |

> Ce sont des technologies connues ou utilisées — **pas une obligation** de toutes les utiliser. Le choix dépend des besoins du projet.

## 2. Supabase

Supabase est une technologie importante dans les projets TEKMEN. Usages :
- gestion de base PostgreSQL ;
- services backend ;
- authentification ;
- stockage de fichiers ;
- gestion des données applicatives ;
- Row Level Security (RLS) ;
- accès API.

### Opérations distinctes (ne pas confondre)

| Opération | Ce qu'elle touche |
|---|---|
| Schéma de base | Tables, colonnes, relations |
| Migrations SQL | Évolution versionnée du schéma |
| Policies RLS | Droits d'accès aux lignes |
| Buckets Storage | Conteneurs de fichiers (public/privé) |
| Policies Storage | Droits d'upload / lecture des fichiers |
| Authentification | Utilisateurs, sessions, fournisseurs |
| Code applicatif | Frontend / backend qui appelle Supabase |
| Configuration de déploiement | Variables d'environnement, hébergeur |

> Modifier le frontend ≠ modifier la base. Modifier la base ≠ mettre à jour le dépôt GitHub. **Chaque opération est traitée séparément.**

Bonnes pratiques (recommandations) :
- Ne jamais exposer la clé `service_role` côté client.
- Vérifier RLS et policies Storage avant toute mise en production.
- Documenter les changements de schéma sous forme de migrations.

## 3. Workflow Google AI Studio + Supabase existant

Contexte : un workflow a été discuté pour connecter Google AI Studio à un backend Supabase **existant**. L'utilisateur **ne voulait pas recréer un backend existant**.

Procédure lors de la modification d'un projet connecté à un Supabase existant :
1. Inspecter la base et l'architecture applicative existantes.
2. Identifier les changements exacts nécessaires.
3. Préserver les fonctionnalités backend existantes.
4. Ne modifier que le code nécessaire.
5. Vérifier que l'application communique toujours avec le backend existant.
6. Confirmer les fichiers et changements finaux.
7. Commit et push vers le **bon dépôt**.

> **Ne jamais affirmer qu'un changement a été poussé sur GitHub tant que le push n'a pas réellement réussi.**

## 4. Dépôts GitHub

| Projet | Dépôt |
|---|---|
| TEKMEN Revolution Agency | https://github.com/TECHMAN237/Tekmen-Revolution.git |
| TEKMEN Innovation Solutions | https://github.com/TECHMAN237/innovation-solution.git |
| Site principal TEKMEN Revolution | Projet indépendant — dépôt non communiqué dans les sources |

- Clarifier la propriété et le périmètre du dépôt avant toute modification.
- Une tâche sur un site ne doit pas affecter l'autre.

## 5. Déploiement (Vercel et autres)

Problèmes rencontrés par le passé :
- erreurs **404 NOT_FOUND** ;
- problèmes de déploiement et de routage ;
- vérification de domaine ;
- indexation dans les moteurs de recherche ;
- accessibilité du site après déploiement.

### Diagnostic : distinguer

| Catégorie | Exemple de symptôme |
|---|---|
| Erreur de build | Le build échoue sur Vercel |
| Erreur de déploiement | Build OK mais déploiement en échec |
| Configuration de routage | 404 sur les routes d'une SPA au rafraîchissement |
| Configuration de domaine | Domaine personnalisé non vérifié |
| DNS | Enregistrements incorrects / non propagés |
| Indexation moteur de recherche | Site en ligne mais absent de Google |
| Erreur runtime | Le site se charge puis plante |

> Un déploiement réussi **ne signifie pas** une indexation réussie.

## 6. Workflow Git attendu

1. Identifier le bon dépôt.
2. Inspecter la structure du projet.
3. Identifier la branche courante et l'état du working tree.
4. Relire le code concerné.
5. Définir le changement visé.
6. Éviter les modifications non liées.
7. Implémenter.
8. Lancer les vérifications pertinentes.
9. Relire le diff.
10. Commit **quand c'est demandé**.
11. Push **quand c'est demandé**.
12. Confirmer le résultat réel.

> L'utilisateur tient à la **clarté** sur ce qui a été changé et ce qui reste à faire.

## 7. Complexité technique (risque)

Plusieurs dépôts, backends, hébergeurs et services externes créent des défis de maintenance. Maintenir une documentation technique claire et éviter la duplication inutile.
