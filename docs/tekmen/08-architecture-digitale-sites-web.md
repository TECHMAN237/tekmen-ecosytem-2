# 08 — Architecture digitale et sites web

## 1. Principe général

La présence digitale repose sur des **sites indépendants mais interconnectés**.

| # | Site | Rôle | État |
|---|---|---|---|
| 1 | **TEKMEN Revolution — site principal** | Hub institutionnel de l'écosystème | Projet indépendant, en développement |
| 2 | **TEKMEN Revolution Agency** | Services digitaux et travail créatif | Existant : https://tekmen-revolution-za59.vercel.app/ |
| 3 | **TEKMEN Innovation Solutions** | Solutions tech, produits, portfolio | Prévu (dépôt existant) |
| 4 | **TEKMEN Revolution Team** | Membres, compétitions, projets, réalisations | Section du site principal au départ |
| 5 | **TEKMEN Revolution Community** | Activités, groupes, membres, opportunités | Section du site principal au départ |

> Team et Community peuvent d'abord être des **sections du site principal** avant de devenir des plateformes indépendantes si nécessaire.
> Principe : **ne pas forcer toutes les activités dans un seul site surdimensionné.**

## 2. Site principal TEKMEN Revolution

Il doit répondre à trois questions :
1. **Qui est TEKMEN Revolution ?**
2. **Que fait TEKMEN ?**
3. **Où le visiteur doit-il aller ?**

Fonction principale : **passerelle centrale vers l'écosystème**. Il ne doit pas vendre chaque service en détail sur la même page.

### Contenus du site principal
- Hero
- À propos de TEKMEN
- Histoire / origin story
- Mission et vision
- Présentation de l'écosystème
- Les quatre piliers
- Membres d'équipe mis en avant (6)
- Community
- Projets et réalisations sélectionnés
- Impact
- Contact
- TEKMEN AI (bouton flottant)

### Navigation vers les branches

| Lien | Destination |
|---|---|
| Agency | Site Agency indépendant (lien externe) |
| Innovation Solutions | Site Innovation Solutions indépendant (lien externe) |
| Team | Section ou page Team |
| Community | Section ou plateforme Community |

> La navigation doit être **fonctionnelle, cohérente et testée**.

### Exemples de CTA et destinations attendues

| CTA | Destination / action |
|---|---|
| Agency | Site Agency |
| Innovation Solutions | Site Innovation Solutions |
| View All Team Members | Page Team complète |
| Join Community | Destination communauté (ex. lien WhatsApp officiel validé) |
| Start a Project | Processus de demande de projet |
| Contact | Canal de contact approprié (`techmenrevolution@gmail.com`) |

> Pas de liens placeholder ni de boutons décoratifs présentés comme fonctionnels. Si une destination n'est pas encore connue, le signaler à l'utilisateur.

## 3. TEKMEN AI

Concept d'**assistant intelligent** qui rend l'écosystème plus facile à comprendre et à parcourir.

- Accessible via un **bouton d'assistant flottant** sur le site principal.
- C'est un **guide de l'écosystème**, pas un chatbot générique.
- Ses réponses doivent reposer sur des **informations organisationnelles vérifiées** (cette documentation).

### Questions types
- What is TEKMEN Revolution?
- What services do you provide?
- What is TEKMEN Innovation Solutions?
- I need a mobile application for my business. Who should I contact?
- How can I join TEKMEN Revolution Community?
- Does TEKMEN participate in hackathons?

### Logique de routage

| Demande du visiteur | Orientation |
|---|---|
| Marketing digital, visuels, vidéo, site vitrine, publicité | **TEKMEN Revolution Agency** |
| Application mobile/web, logiciel, IA, IoT, plateforme | **TEKMEN Innovation Solutions** |
| Hackathons, compétitions | **TEKMEN Revolution Team** |
| Apprentissage tech, collaboration, rejoindre des groupes | **TEKMEN Revolution Community** |

> Statut (décembre 2026) : **implémenté sur le site principal**, propulsé par Google Gemini via la route serveur `/api/chat` (clé `GEMINI_API_KEY` côté serveur uniquement). Base de connaissances générée à chaque build depuis les données du site et cette documentation (`src/ai/knowledge.md`). Sans clé configurée, le widget passe en mode guidé (réponses pré-écrites). Ne pas le présenter comme opérationnel en production tant que la clé n'est pas ajoutée sur Vercel.

*Recommandation technique (ajoutée, non issue des sources) :* ne jamais exposer de clé API d'un fournisseur d'IA côté client ; passer par une fonction serveur (ex. route API / fonction serverless).

## 4. Indépendance des projets et des dépôts (contrainte technique dure)

- Le site principal est un **projet indépendant**.
- Les dépôts Agency et Innovation Solutions **ne doivent pas être modifiés involontairement** lors du développement du site principal.
- Le code existant doit être respecté.
- Séparation claire des projets + navigation croisée entre sites.
- Aucune fusion de projets sans **décision architecturale délibérée**.
