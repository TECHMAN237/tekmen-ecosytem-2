# 12 — Projet RAYDAR (technologie pour la sécurité des enfants)

## 1. Relation avec TEKMEN

> **RAYDAR — A TEKMEN Revolution technology project.**
> *(RAYDAR — un projet technologique de TEKMEN Revolution.)*

- TEKMEN Revolution est **l'organisation** ; RAYDAR est **un projet** développé sous son ombrelle.
- TEKMEN Revolution **n'est pas** RAYDAR. Ne jamais présenter RAYDAR comme l'identité entière de TEKMEN.
- RAYDAR n'est pas une branche organisationnelle.
- Dans le contexte de compétition, TEKMEN Revolution représentait l'identité organisationnelle et RAYDAR était le produit présenté.

## 2. Idée centrale

> **Every child deserves to come home safe.**
> **Chaque enfant mérite de rentrer chez lui en toute sécurité.**

**Objectif :** améliorer la sécurité des enfants en **centralisant les signalements d'enfants disparus** et en soutenant le **suivi géolocalisé** via du matériel connecté.

## 3. Problème adressé

- Quand un enfant disparaît, le localiser rapidement peut être difficile.
- Les informations sur les enfants disparus sont dispersées sur plusieurs canaux.
- RAYDAR vise un environnement digital centralisé pour faciliter les signalements et les recherches.

## 4. Composants

### A. Plateforme digitale (web)
Doit permettre :
- signalements d'enfants disparus ;
- centralisation des informations ;
- soumission de signalements ;
- gestion des preuves ;
- workflows de communication et de signalement ;
- point d'entrée public.

### B. Bracelet IoT connecté
Basé sur :
- **GPS** (positionnement) ;
- **GSM** (communication cellulaire) ;
- **SOS** (signal d'urgence).

Objectif : alertes d'urgence et transmission de la position.

> Distinction technique à préserver : un récepteur **GPS fournit une position mais ne transmet rien** à longue distance. La transmission passe par le **GSM** (carte SIM / réseau cellulaire).

## 5. V1 — plateforme web

| Élément | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Backend / base | Supabase, PostgreSQL |
| Fichiers | Supabase Storage |
| Notifications | Firebase Cloud Messaging |

### Landing page liste d'attente
- URL partagée : https://raydar-orpin.vercel.app/
- Champs du formulaire discutés :
  - Full Name
  - Email Address
  - Phone Number
  - WhatsApp Phone Number
  - « I'm interested as » (sélection)

### Buckets Supabase Storage

| Bucket | Usage | Visibilité (configuration discutée) |
|---|---|---|
| `missing-reports` | Fichiers liés aux signalements | **Public** |
| `report-evidence` | Preuves des signalements | **Privé** |

L'utilisateur a signalé des vérifications réussies pour ces buckets.

> ⚠️ Une configuration de stockage et des tests réussis **ne prouvent pas** que le modèle de sécurité est prêt pour la production. À vérifier avant toute mise en production : **policies RLS, permissions d'upload, accès aux fichiers, authentification, protection des données**. Les données concernent des **mineurs** : niveau d'exigence élevé sur la confidentialité (recommandation).

## 6. Matériel — références historiques

| Composant | Prix historique |
|---|---:|
| Module SIM808 | 15 000 FCFA |
| Batterie LiPo 1000 mAh, 3,7 V | 6 500 FCFA |
| Condensateur | 500 FCFA |

- Les **antennes GPS et GSM ont ensuite été retirées** de la liste de composants discutée.
- Ce sont des références d'approvisionnement **historiques** — pas des prix de marché vérifiés ni une nomenclature (BOM) finale complète.

### Sujets matériels et énergétiques discutés
- Positionnement GPS
- Communication GSM
- Connectivité par carte SIM
- Consommation d'énergie
- Exigences de tension
- Courant de crête (pics lors des émissions GSM)
- Capacité de la batterie
- Transmission SOS

## 7. Équipe (contexte Code4Safety)

| Membre | Responsabilité déclarée |
|---|---|
| Tanyi Ferdinand | Hardware Engineer |
| Tanto Einstein | Backend Developer |
| Brayan Noumbissi | PowerPoint et tâches générales |
| Zali Steeve | Project Management et Frontend Engineer |

Rôles propres à ce projet, pas la hiérarchie permanente de TEKMEN.

## 8. Comment présenter RAYDAR

Ordre recommandé :
1. Le problème de la sécurité des enfants.
2. La solution technologique proposée.
3. La plateforme digitale de signalement.
4. Le bracelet connecté.
5. La fonctionnalité d'urgence (SOS).
6. L'architecture d'implémentation.
7. L'impact social.
8. Le **statut réel** de développement.

### Interdits
Ne jamais affirmer, sans preuve, que RAYDAR est :
- déployé à grande échelle ;
- certifié (médicalement ou autrement) ;
- officiellement adopté par une institution ;
- en train de protéger un nombre précis d'enfants.

### Statut connu (à confirmer)
- Concept et architecture définis.
- Landing page liste d'attente en ligne (déployée sur Vercel).
- Buckets Storage configurés et testés.
- Bracelet : stade composants / prototype — **statut exact à confirmer**.
- Résultat de la compétition Code4Safety : **non communiqué dans les sources — ne pas supposer**.
