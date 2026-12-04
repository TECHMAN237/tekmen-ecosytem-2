# Pack de documentation TEKMEN Revolution pour Claude Code

Ce pack contient toute la documentation institutionnelle, stratégique, organisationnelle, commerciale et technique de TEKMEN Revolution, découpée en fichiers Markdown thématiques.

## Contenu

```
CLAUDE.md                      ← mémoire projet (résumé + règles + workflow)
README-TEKMEN-DOCS.md          ← ce fichier
docs/tekmen/
  00-INDEX.md
  01-identite-et-origines.md
  02-vision-mission-positionnement.md
  03-ecosysteme-quatre-piliers.md
  04-tekmen-agency.md
  05-tekmen-innovation-solutions.md
  06-tekmen-team.md
  07-tekmen-community.md
  08-architecture-digitale-sites-web.md
  09-identite-visuelle-design-system.md
  10-principes-developpement-web.md
  11-stack-technique-infrastructure.md
  12-projet-raydar.md
  13-business-model-tarifs-clients.md
  14-organisation-leadership.md
  15-marque-communication-seo.md
  16-evenements-competitions-partenariats.md
  17-finances-risques-priorites.md
  18-roadmap.md
  19-statut-actuel-actifs-references.md
  20-regles-pour-assistants-ia.md
  templates/
    fiche-projet-portfolio.md
    proposition-commerciale.md
    fiche-evenement-competition.md
```

## Installation dans un dépôt

1. Copier `CLAUDE.md` et le dossier `docs/tekmen/` **à la racine** du dépôt (site principal, Agency, Innovation Solutions, RAYDAR…).
2. Ouvrir `CLAUDE.md` et **remplir la section « 1. Ce dépôt »** (projet concerné, repo, stack, hébergement, backend). C'est ce qui empêche Claude Code de confondre les projets.
3. Si le dépôt a déjà un `CLAUDE.md`, fusionner les deux plutôt que d'écraser l'existant.
4. Claude Code lit automatiquement le `CLAUDE.md` à la racine du projet. Pour donner un fichier précis à Claude dans un prompt, le mentionner avec `@`, par exemple :
   `@docs/tekmen/09-identite-visuelle-design-system.md refais le hero en respectant la charte`.

Documentation officielle de Claude Code (configuration, mémoire, CLAUDE.md) : https://docs.claude.com/en/docs/claude-code/overview

## Maintenance

- Mettre à jour `19-statut-actuel-actifs-references.md` à chaque nouvel actif (URL du site principal, site Innovation Solutions, immatriculation, etc.).
- Mettre à jour les tarifs dans `13-business-model-tarifs-clients.md` dès qu'une grille officielle est validée.
- Les sections marquées **« À vérifier »** ou **« À compléter »** signalent des informations datées ou manquantes dans les sources.
- Garder le `CLAUDE.md` court : le détail va dans `docs/tekmen/`.
