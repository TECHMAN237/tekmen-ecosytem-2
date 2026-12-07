# 09 — Identité visuelle et design system

## 1. Palette principale

| Couleur | Rôle |
|---|---|
| **White (Blanc)** | Clarté, respiration, fonds lumineux |
| **Deep Navy (Bleu nuit)** | Profondeur, sérieux, overlays, fonds sombres |
| **Blue (Bleu)** | Couleur technologique principale |
| **Violet** | Couleur d'innovation, fin de dégradé |
| *Cyan (accent subtil)* | Accents ponctuels, si pertinent |

- Dégradé principal : **Blue → Violet**.
- **Pas de vert** introduit artificiellement dans l'écosystème.
- L'**équilibre** entre blanc, bleu nuit, bleu et violet est important : ne pas laisser une couleur dominer chaque interface sans raison de design.

> **Codes hexadécimaux officiels : non définis dans les sources.** Avant de créer des tokens CSS, vérifier s'ils existent déjà dans le dépôt (variables CSS, config Tailwind, logo) ou demander à l'utilisateur. Ne pas en inventer comme « officiels ».

Exemple de structure de tokens (valeurs à remplir) :

```css
:root {
  --tekmen-white:   /* À COMPLÉTER */;
  --tekmen-navy:    /* À COMPLÉTER */;
  --tekmen-blue:    /* À COMPLÉTER */;
  --tekmen-violet:  /* À COMPLÉTER */;
  --tekmen-cyan:    /* À COMPLÉTER — accent optionnel */;
  --tekmen-gradient: linear-gradient(135deg, var(--tekmen-blue), var(--tekmen-violet));
}
```

## 2. Personnalité visuelle

Le langage visuel doit être :
- Premium
- Futuriste
- Technologique
- Moderne
- Professionnel
- Épuré (clean)
- Lumineux
- Innovant
- Sophistiqué

L'esthétique doit communiquer une **organisation technologique crédible**.

### À éviter
- Style cyberpunk excessif
- Interface qui ressemble à un site de gaming
- Effets néon excessifs
- Bordures lumineuses inutiles
- Surcharge visuelle

> Objectif : **un écosystème technologique premium, pas une affiche de science-fiction.**

## 3. Concept visuel de la landing page principale

Visualisation centrale de l'écosystème :
- **Au centre :** TEKMEN Revolution.
- **Autour :** TEKMEN Revolution Agency, TEKMEN Innovation Solutions, TEKMEN Revolution Team, TEKMEN Revolution Community.
- Les quatre piliers sont **visuellement connectés** à l'identité centrale.

Éléments possibles :
- Nœuds flottants
- Connexions lumineuses
- Glow subtil
- Effets de pulsation contrôlés
- Dégradés doux
- Animations élégantes
- Hiérarchie visuelle claire

Chaque branche a sa **représentation visuelle distinctive** tout en restant cohérente avec l'identité mère.

### Concept narratif visuel : la connexion / le réseau

Un **seul nœud de lumière** se connecte par des lignes lumineuses à d'autres nœuds jusqu'à former un **réseau vivant** : « Un Techman est devenu plusieurs » = l'écosystème. Fond bleu nuit, halo bleu → violet. Sur le site : composant animé `NetworkVisual` (canvas, net à toute taille, respecte `prefers-reduced-motion`) plutôt qu'une image stock.

## 4. Images de fond et traitement

- Différentes images de fond à thème technologique.
- **Overlay bleu nuit**.
- Opacité d'overlay d'environ **30–40 %** comme référence de départ.
- Saturation contrôlée.
- Atmosphère professionnelle.
- Les images **complètent** le contenu, elles ne lui font pas concurrence.
- Éviter la même image partout si des sections différentes bénéficieraient d'images différentes.
- **Pas seulement du bleu** (retour du fondateur, décembre 2026) : les fonds doivent aussi avoir l'air **naturels**. Mêler au bleu nuit de vraies images (paysages et villes d'Afrique, lumière naturelle, tons chauds) et garder des tons de peau naturels : le bleu → violet sert d'accent et d'étalonnage léger, il ne doit pas recouvrir les personnes.
- **Personnes représentées** : uniquement des personnes noires pour l'équipe, la Team, la Community et les talents TEKMEN (y compris en arrière-plan). Vérifier un clip sur toute sa durée avant de l'utiliser.

## 5. Animations et interactions

Possibles :
- Fade-in
- Fade-up
- Effets de survol sur les cartes
- Zoom subtil
- Parallaxe légère
- Éléments flottants
- Transitions douces
- Glow contrôlé
- Navigation fluide

> Les animations doivent être **légères et utiles**. **Performance, responsive et accessibilité passent avant les effets décoratifs.**
> Recommandation : respecter `prefers-reduced-motion`.

## 6. Génération d'images et cohérence des assets

- Respecter l'identité TEKMEN approuvée.
- Maintenir la palette établie.
- Ne pas introduire de couleurs sans rapport.
- Utiliser des images différentes pour chaque branche si nécessaire.
- Garder une typographie cohérente.
- Éviter les effets visuels excessifs.
- S'assurer que les images servent le message.
- Si un **logo ou design de référence** existe, **préserver son identité essentielle** — ne pas le redessiner sans autorisation.

## 7. Checklist UI rapide

- [ ] Palette Blanc / Bleu nuit / Bleu / Violet respectée, aucun vert
- [ ] Dégradé Blue → Violet utilisé avec mesure
- [ ] Pas d'excès néon / cyberpunk / gaming
- [ ] Contraste suffisant (texte sur overlay bleu nuit)
- [ ] Animations légères, désactivables
- [ ] Logo existant préservé
- [ ] Noms officiels correctement orthographiés
