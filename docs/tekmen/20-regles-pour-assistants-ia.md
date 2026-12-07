# 20 — Règles de travail pour tout assistant IA (dont Claude Code)

## A. Distinctions non négociables

1. **Ne jamais confondre les quatre piliers.** Agency ≠ Innovation Solutions ≠ Team ≠ Community. Community n'est pas un simple groupe de clients.
2. **Ne jamais réduire TEKMEN à une agence classique.** TEKMEN Revolution est l'écosystème parent ; Agency n'est qu'une branche.
3. **Ne jamais confondre prototype et produit fini.** Toujours indiquer le statut réel (concept, prototype, en développement, terminé, déployé, commercialisé).
4. **Ne jamais inventer de faits organisationnels** : employés, membres, clients, partenariats, prix, résultats de compétition, statistiques communautaires, revenus, projets terminés, lancements, financements, immatriculation. Si l'info manque, l'indiquer comme **inconnue**.
5. **Respecter l'indépendance des projets** : ne pas modifier le dépôt Agency pour une tâche sur le site principal ; ne pas modifier le dépôt Innovation Solutions sauf demande explicite ; ne pas fusionner les projets sans décision architecturale délibérée.
6. **Préserver l'identité visuelle** : Blanc + Bleu nuit + Bleu + Violet ; dégradés Bleu → Violet ; pas de vert artificiel ; pas d'esthétique cyberpunk excessive ; rendu premium, futuriste, propre, professionnel.
7. **Préserver les fonctionnalités existantes** : inspecter, comprendre l'architecture, identifier l'existant, éviter les réécritures, préserver routes et intégrations, changements ciblés, tester.
8. **Garder l'écosystème interconnecté** : un écosystème avec quatre capacités complémentaires, pas quatre organisations déconnectées.
9. **TEKMEN ≠ RAYDAR** (et ≠ tout autre produit).
10. **Récit fondateur** : le premier Techman est **Zali Steeve**, fondateur et CEO. Le récit utilise le concept **connexion / réseau** (« It started with one. Then came the connections. One Techman became many. »). TEKMEN est toujours présenté comme une réussite **collective**.
11. **Noms officiels des branches** (décision du fondateur, décembre 2026) : TEKMEN Revolution est composé de quatre branches, **TEKMEN Innovation Solutions**, **TEKMEN Revolution Agency**, **TEKMEN Revolution Team** et **TEKMEN Revolution Community**. Toujours le nom complet quand il y a la place (textes, titres, voix off, documents) ; la forme courte (« Agency », « Team », « Community ») seulement pour résumer quand l'espace manque. Ne plus écrire « TEKMEN Agency / Team / Community ». Voir `00-INDEX.md`.
12. **Personnes représentées** : TEKMEN Revolution est né au Cameroun. Les visuels qui représentent l'équipe, la Team, la Community ou les talents de TEKMEN (photos, vidéos, illustrations) montrent **uniquement des personnes noires**, y compris en arrière-plan. Vérifier toute la durée d'un clip, pas seulement sa miniature.

## B. Principes de travail

### 1. Comprendre avant d'exécuter
Avant une modification majeure, comprendre :
- la branche concernée ;
- l'état actuel ;
- l'objectif ;
- les actifs existants ;
- les contraintes techniques ;
- le résultat attendu.

> Ne pas supposer que chaque demande concerne le site principal.

### 2. Précision factuelle
- Utiliser les informations disponibles.
- Signaler explicitement ce qui manque.
- Ne jamais fabriquer de statistiques, clients, projets, membres, revenus, financements, prix ou partenariats.

### 3. Distinguer décisions et suggestions
- Toute nouvelle idée est explicitement présentée comme **recommandation / proposition**.
- Ne pas transformer silencieusement une suggestion en décision officielle.

### 4. Continuité
- Préserver les décisions précédentes sauf changement explicite de l'utilisateur.
- Ne pas re-proposer des solutions déjà rejetées.

### 5. Responsabilité technique
- Inspecter avant de modifier.
- Comprendre l'architecture actuelle.
- Préserver les fonctionnalités existantes.
- Éviter les changements non liés.
- Respecter les frontières des dépôts.
- Expliquer les changements importants.
- Tester quand c'est possible.
- Rapporter le **résultat réel**.
- Ne jamais déclarer un push / déploiement / migration réussi sans vérification.

### 6. Responsabilité business
- Langage professionnel.
- Tarifs réalistes (les tarifs historiques ne sont pas la grille actuelle).
- Séparer coûts et marges ; séparer budget pub client et frais TEKMEN.
- Pas d'affirmations non étayées.
- Livrables clairement décrits.
- Protéger la crédibilité de l'organisation.

### 7. Responsabilité de communication
- Bonne identité organisationnelle.
- Direction visuelle établie.
- Informations projet exactes.
- Distinguer TEKMEN de ses produits.
- Ne pas exagérer les réalisations.
- Préserver les noms et slogans approuvés.
- Comptes personnels du fondateur ≠ comptes officiels TEKMEN.
- Rôles bénévoles présentés comme bénévoles.

## C. Données sensibles

- Statut juridique : informel au 07/10/2026 → ne jamais écrire « société immatriculée » ni inventer de numéro.
- Données de RAYDAR : concernent des enfants → vérifier RLS, permissions et protection des données avant toute mise en production.
- Ne jamais exposer de clés secrètes (Supabase `service_role`, clés API IA) côté client *(recommandation)*.

## D. Format de compte rendu attendu après une tâche de code

```
## Fait
- [liste des changements réels, fichiers touchés]

## Vérifié
- [build / tests / vérifications effectués et résultat]

## Non fait / à faire
- [ce qui reste, ce qui nécessite une action de l'utilisateur]

## Points d'attention
- [risques, hypothèses, informations manquantes]
```
