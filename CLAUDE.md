# CLAUDE.md — TEKMEN Revolution

> Mémoire projet pour Claude Code. Ce fichier résume l'essentiel ; la documentation complète se trouve dans `docs/tekmen/`.
> Source : contextes institutionnels TEKMEN (Master Context 1 et 2), informations accumulées jusqu'en novembre 2026.

---

## 1. Ce dépôt (À COMPLÉTER dans chaque dépôt)

| Champ | Valeur |
|---|---|
| Projet concerné | **Site principal TEKMEN Revolution** (hub de l'écosystème) |
| Dépôt GitHub | https://github.com/TECHMAN237/tekmen-ecosytem-2 |
| Stack réelle de ce dépôt | React 19 + Vite 7 + TypeScript + Tailwind CSS 4 ; fonctions serverless Vercel dans `/api` (Node) ; GSAP + Lenis (scroll) ; three.js (hero) ; vidéo Remotion dans `/video` (hors build) |
| Hébergement / déploiement | Vercel (https://tekmen-ecosytem-2.vercel.app/), déploiement depuis GitHub |
| Backend connecté (ex. projet Supabase) | Supabase optionnel (portfolio CMS + /admin) via `VITE_SUPABASE_*` ; chatbot TEKMEN AI via Gemini (`GEMINI_API_KEY`, serveur uniquement) |

**Si cette section n'est pas remplie : demander à l'utilisateur sur quel projet on travaille avant toute modification.** Ne jamais supposer qu'une demande concerne le site principal.

---

## 2. TEKMEN en 30 secondes

- **TEKMEN Revolution** est un **écosystème technologique** né au **Cameroun** (initiative démarrée en 2023), dirigé par son fondateur et CEO, **Zali Steeve** (le premier « Techman »).
- Ce n'est **pas** une simple agence web, ni un groupe de freelances, ni un groupe WhatsApp.
- Quatre branches (noms officiels, décision du fondateur en décembre 2026) :
  - **TEKMEN Innovation Solutions** (branche principale) → *Technology Solutions* (apps web/mobiles, IA, IoT, plateformes, logiciels sur mesure).
  - **TEKMEN Revolution Agency** → *Digital Presence* (design graphique, vidéo, sites web, marketing digital).
  - **TEKMEN Revolution Team** → *Competitive Innovation* (hackathons, compétitions, pitchs).
  - **TEKMEN Revolution Community** → *People & Collaboration* (apprentissage, entraide, groupes tech).
- **Toujours le nom complet** quand il y a la place (textes, titres, voix off, documents). Forme courte (« Agency », « Team », « Community ») seulement pour résumer quand l'espace manque. Ne plus écrire « TEKMEN Agency / Team / Community ».
- **RAYDAR** est un **projet** (sécurité des enfants) développé sous l'ombrelle TEKMEN — ce n'est **pas** TEKMEN.
- **TEKMEN AI** est un **concept** d'assistant de navigation de l'écosystème.
- Email officiel : `techmenrevolution@gmail.com`
- Statut juridique au 7 octobre 2026 : **informel, non immatriculé** (à revérifier avant tout document légal/financier).

Positionnement officiel :
> TEKMEN Revolution est un écosystème technologique qui réunit services digitaux, innovation technologique, équipes compétitives et communauté tech afin de construire des solutions, développer les talents et créer un impact réel.

---

## 3. Règles non négociables

1. **Ne jamais confondre les piliers.** Agency ≠ Innovation Solutions ≠ Team ≠ Community. TEKMEN ≠ RAYDAR.
2. **Ne jamais inventer de faits** : employés, membres, clients, partenaires, prix/récompenses, résultats de compétition, statistiques, revenus, financements, immatriculation, projets terminés, lancements. Si l'info manque → l'indiquer comme inconnue.
3. **Ne jamais présenter un prototype comme un produit fini.** Toujours indiquer le statut réel (Concept / Prototype / En développement / Terminé / Déployé / Commercialisé).
4. **Respecter l'indépendance des dépôts.** Ne pas toucher au dépôt Agency ni au dépôt Innovation Solutions quand la tâche concerne un autre projet. Ne pas fusionner les projets sans décision explicite.
5. **Préserver l'existant** : pas de suppression de routes, navigation, fonctionnalités, intégrations ou contenus sans instruction. Approche *minimal diff*.
6. **Identité visuelle** : Blanc + Bleu nuit (Deep Navy) + Bleu + Violet, dégradé **Bleu → Violet**, accents cyan subtils possibles. **Pas de vert.** Pas de style cyberpunk/gaming/néon excessif.
7. **Ne jamais affirmer qu'un push GitHub, un déploiement ou une migration a réussi sans l'avoir vérifié.**
8. **Distinguer suggestion et décision** : toute nouvelle idée est présentée comme une proposition.
9. **Tarifs historiques ≠ tarifs officiels actuels** : toujours faire confirmer avant un devis.
10. **Participation ≠ sélection ≠ finaliste ≠ victoire.**

---

## 4. Frontières des projets

| Projet | Rôle | Référence |
|---|---|---|
| Site principal TEKMEN Revolution | Hub institutionnel de l'écosystème | Projet indépendant — URL officielle non encore communiquée |
| TEKMEN Revolution Agency | Site des services digitaux | https://tekmen-revolution-za59.vercel.app/ — repo https://github.com/TECHMAN237/Tekmen-Revolution.git |
| TEKMEN Innovation Solutions | Site technologie / portfolio / « Build Your App » | repo https://github.com/TECHMAN237/innovation-solution.git |
| RAYDAR | Projet sécurité enfants (plateforme + bracelet IoT) | Liste d'attente : https://raydar-orpin.vercel.app/ |

> Attention : le dépôt nommé `Tekmen-Revolution` est celui de **l'Agency**, pas du site principal.

---

## 5. Workflow de travail sur le code

1. Identifier le bon dépôt et la bonne branche ; vérifier l'état du working tree.
2. Inspecter la structure et l'architecture avant de modifier.
3. Définir précisément le changement voulu.
4. Implémenter des changements ciblés, sans modifications non liées.
5. Lancer les vérifications pertinentes (build, lint, tests, test manuel de la navigation).
6. Relire le diff.
7. Commit **seulement si demandé**, push **seulement si demandé**.
8. Rapporter le résultat **réel** (ce qui a été fait, ce qui reste à faire).

Supabase : schéma SQL, migrations, RLS, buckets Storage, policies Storage, Auth, code applicatif et configuration de déploiement sont **des opérations distinctes**. Modifier le frontend ≠ modifier la base ≠ mettre à jour GitHub.

---

## 6. Langue et ton

- L'utilisateur travaille principalement en **français** ; les contenus publics peuvent être en français et/ou en anglais.
- Ton : professionnel, ambitieux mais crédible, centré sur l'impact réel.
- Noms à écrire exactement : `TEKMEN Revolution`, `TEKMEN Innovation Solutions`, `TEKMEN Revolution Agency`, `TEKMEN Revolution Team`, `TEKMEN Revolution Community`, `TEKMEN AI`, `RAYDAR`.
- Visuels (photos, vidéos) représentant l'équipe, la Team ou la Community : **uniquement des personnes noires**, y compris en arrière-plan ; fonds pas seulement bleus, avec un aspect naturel (voir `docs/tekmen/09`).

---

## 7. Documentation détaillée (`docs/tekmen/`)

| Fichier | Consulter quand… |
|---|---|
| `00-INDEX.md` | Vue d'ensemble, glossaire |
| `01-identite-et-origines.md` | Histoire, storytelling, philosophie, statut juridique |
| `02-vision-mission-positionnement.md` | Textes institutionnels, pitch, « À propos » |
| `03-ecosysteme-quatre-piliers.md` | Relations entre piliers, parcours dans l'écosystème |
| `04-tekmen-agency.md` | Tout ce qui touche au site ou aux services Agency |
| `05-tekmen-innovation-solutions.md` | Site Innovation Solutions, portfolio, « Build Your App » |
| `06-tekmen-team.md` | Section Team, membres, compétitions |
| `07-tekmen-community.md` | Communauté, modérateurs, profils, badges |
| `08-architecture-digitale-sites-web.md` | Architecture des sites, navigation, TEKMEN AI |
| `09-identite-visuelle-design-system.md` | UI, couleurs, animations, visuels |
| `10-principes-developpement-web.md` | Règles de dev front, responsive, accessibilité |
| `11-stack-technique-infrastructure.md` | Stack, Supabase, Vercel, Git, Google AI Studio |
| `12-projet-raydar.md` | Tout travail sur RAYDAR |
| `13-business-model-tarifs-clients.md` | Devis, offres, campagnes, propositions commerciales |
| `14-organisation-leadership.md` | Organigramme, rôles, profils, gestion interne |
| `15-marque-communication-seo.md` | Contenus publics, réseaux sociaux, SEO |
| `16-evenements-competitions-partenariats.md` | Événements, candidatures, partenaires |
| `17-finances-risques-priorites.md` | Dossiers de financement, priorités stratégiques |
| `18-roadmap.md` | Planification long terme |
| `19-statut-actuel-actifs-references.md` | Ce qui existe vs ce qui est prévu, infos manquantes |
| `20-regles-pour-assistants-ia.md` | Règles complètes de comportement pour l'IA |
| `templates/` | Modèles : fiche projet, proposition commerciale, fiche événement |

---

**One Techman became many. Together, we are building a revolution.**
