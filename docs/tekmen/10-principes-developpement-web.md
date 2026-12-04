# 10 — Principes de développement web

## 1. Préserver le travail existant

Décision clé issue des travaux précédents : un site qui a déjà une structure pertinente doit être **amélioré plutôt que reconstruit inutilement**.

Sauf instruction explicite contraire :
- ne pas supprimer de routes ;
- ne pas supprimer la navigation ;
- ne pas supprimer de fonctionnalités qui marchent ;
- ne pas remplacer du contenu arbitrairement ;
- ne pas casser les layouts responsive ;
- ne pas supprimer d'intégrations existantes ;
- ne pas faire de changements non liés à la demande.

> **Approche minimal diff.** Comprendre l'architecture existante avant de la modifier.

### Procédure d'amélioration d'un projet existant
1. Inspecter le code actuel.
2. Comprendre son architecture.
3. Identifier les fonctionnalités existantes.
4. Éviter les réécritures inutiles.
5. Préserver routes et intégrations.
6. Faire des changements ciblés.
7. Tester l'implémentation finale.

## 2. Exigences fonctionnelles

Un site doit être **réellement fonctionnel** :
- un bouton ne doit pas seulement *avoir l'air* cliquable ;
- chaque CTA doit avoir une destination ou une action réelle ;
- tester la navigation et les interactions ;
- pas de liens placeholder ni de boutons décoratifs présentés comme fonctionnels.

Correspondances attendues → voir `08-architecture-digitale-sites-web.md`.

## 3. Responsive design

Doit fonctionner sur : **desktop, laptop, tablette, mobile**. Le mobile est essentiel.

Points d'attention :
- Navigation (menu mobile)
- Sections hero
- Typographie
- Cartes
- Images
- Boutons
- Espacements
- **Débordement horizontal** (aucun scroll latéral)
- Performance de chargement

## 4. Accessibilité et performance

- HTML sémantique
- Navigation accessible
- Contraste approprié
- Typographie lisible
- Accessibilité clavier
- Images optimisées
- Chargement efficace
- Usage raisonnable des animations
- Gestion claire des erreurs

> L'apparence professionnelle **ne doit pas se faire au détriment de l'utilisabilité**.

## 5. Philosophie de développement

Priorités :
1. Comprendre les exigences
2. Choisir une architecture appropriée
3. Construire des systèmes maintenables
4. Assurer la sécurité
5. Tester les fonctionnalités
6. Optimiser la performance
7. Déployer de façon fiable
8. Maintenir et améliorer

Règles :
- Code lisible, organisé, maintenable.
- Éviter la complexité inutile.
- **Ne pas introduire de nouveau framework ou service sans raison technique claire.**
- Les choix technologiques dépendent des besoins du projet, pas de la liste des technologies connues.

## 6. Checklist avant de rendre un travail

- [ ] Bon dépôt, bonne branche
- [ ] Aucune route / fonctionnalité / intégration supprimée sans demande
- [ ] Aucun changement non lié
- [ ] Tous les CTA ont une vraie destination
- [ ] Testé sur mobile, tablette, desktop ; pas de débordement horizontal
- [ ] Contraste, sémantique, clavier OK
- [ ] Build OK
- [ ] Diff relu
- [ ] Compte rendu honnête de ce qui a été fait / reste à faire
