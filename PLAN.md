# Plan — AI Models Comparator

> Établi le 1er décembre 2026 à partir de l'état de `main`, de `RECAP_PROJET.md`, des stories Jira ouvertes et des sujets TP6/TP7.
> 4 étapes × 4 parties. Difficulté sur 5 : estimation à recaler en équipe.

## Méthode

- **Par bloc** : une story Jira = une branche `feature/SCRUM-x-...` = une PR liée à la story, mergée après CI verte.
- **TDD pour toute nouvelle fonctionnalité** (à partir de maintenant, pas rétroactif), visible dans l'historique git :
  1. `test(SCRUM-x): ...` — le test qui échoue (rouge)
  2. `feat(SCRUM-x): ...` — le code minimal qui le fait passer (vert)
  3. `refactor(SCRUM-x): ...` — nettoyage si besoin, tests toujours verts
- **Refactorings** (ex. MVC du Lab 7) : pas de TDD, le comportement ne change pas. Les tests doivent exister et passer **avant** de toucher au code.

## Profils

| Profil   | Membre          | GitHub          | Fil conducteur              |
| -------- | --------------- | --------------- | --------------------------- |
| **dev1** | Valentin GEMPP  | `valgempp`      | Qualité + classements       |
| **dev2** | Noé WALES       | `CHAAIISE`      | Catalogue + tests + comptes |
| **dev3** | Vivien GRUEL    | `Viviengrl7503` | Contrat API + front         |
| **dev4** | Maxence TESSIER | `maxence244`    | Base de données + sources   |

### Répartition

|                   | Étape 1                 | Étape 2                 | Étape 3                  | Étape 4                  |
| ----------------- | ----------------------- | ----------------------- | ------------------------ | ------------------------ |
| **dev1** Valentin | 1.1 CI + tests front    | 2.2 `RankingService`    | 3.1 Refacto MVC          | 4.2 Votes + communauté   |
| **dev2** Noé      | 1.2 Jira + docs         | 2.1 CRUD Labs           | 3.2 Tests                | 4.1 Comptes, RBAC, RGPD  |
| **dev3** Vivien   | 1.3 Assainissement      | 2.4 Conformité Rankings | 3.4 Middleware + helpers | 4.3 Commentaires + admin |
| **dev4** Maxence  | 1.4 Collections Postman | 2.3 CRUD Sources        | 3.3 Décision BDD         | 4.4 Sources + news       |

⚠️ Les assignations du plan diffèrent de celles de Jira : mettre Jira à jour (1.2).

---

## Étape 1 — Rattrapage (TP1 → TP5 + dettes)

### Ordre de travail

1. **dev3** commence par commiter `frontend/src/api/generated/index.ts`. Ce fichier est régénéré automatiquement depuis `openapi.json` et la version commitée est en retard : chaque dev le voit modifié chez lui. Tant qu'il n'est pas commité une fois pour toutes, chacun risque de l'embarquer dans sa PR, et ces PR entreront en conflit.
2. **dev1** merge la nouvelle CI tôt, pour que les PR suivantes passent par elle.
3. **dev4** en parallèle : complète les collections Postman.
4. **dev2** met Jira à jour pendant toute l'étape, puis finit par README et RECAP une fois l'état stabilisé.

### 1.1 CI unique + tests front — dev1 (Valentin)

Difficulté 3/5

- [ ] Remplacer `lab4-ci.yml` et `lab5-ci.yml` par un seul `.github/workflows/ci.yml`
- [ ] La CI lance `npm run check` **et** `npm run test:integration` (Testcontainers, Docker dispo sur `ubuntu-latest`)
- [ ] Seuil de couverture 80 % dans `backend/vitest.config.ts` (la CI échoue en dessous)
- [ ] Tests de `RankingPage.tsx` (aucun fichier de test aujourd'hui)

**Fini quand** : une PR qui casse un test d'intégration ou fait passer la couverture sous 80 % est rouge.

### 1.2 Jira + documentation — dev2 (Noé)

Difficulté 1/5

- [x] Réassigner les stories Jira selon ce plan (voir « Couverture Jira » en fin de fichier)
- [x] Créer les stories des travaux de TP absents de Jira : CI, CRUD Labs, CRUD Sources, refacto MVC, tests, middleware/helpers
- [x] Clarifier les incohérences : SCRUM-15 (story « import », mais le CRUD des scores a été mergé sous ce numéro), SCRUM-20 « Terminé » alors que les rangs sont vides, SCRUM-4 sans description, SCRUM-34 (retirer le critère sur les logos, hors plan)
- [x] Critères d'acceptation et story points sur chaque story
- [ ] Sprint board à jour, burndown, velocity, sprint review, rétrospective (exports/captures)
- [x] `README.md` : section Status et liste complète des endpoints (`/ranking`, `PUT/DELETE /api/models/:slug`, `/api/benchmarks`, `/api/model-suggestions`, `/api/comparisons`, `/api/saved-comparisons`, `/api-docs`)
- [x] `RECAP_PROJET.md` : cocher les cases Sprint 1 déjà produites

**Fini quand** : le board reflète le dépôt et ce plan, et le README décrit ce qui tourne réellement.

### 1.3 Assainissement du dépôt — dev3 (Vivien)

Difficulté 1/5

- [x] Commiter le client généré `frontend/src/api/generated/index.ts` (exports `benchmarks`, `updateModel`, `deleteModel` manquants)
- [x] Supprimer les branches distantes déjà mergées et `feature/SCRUM-15-benchmarks` (remplacée)

**Fini quand** : `git status` propre sur `main`, seules les branches actives restent.

### 1.4 Collections Postman — dev4 (Maxence)

Difficulté 1/5

- [ ] Créer la collection Saved comparisons (absente de `postman/`)
- [ ] Ajouter `PUT` et `DELETE /api/models/:slug` à la collection Catalog

**Fini quand** : chaque groupe de routes a sa collection Postman exportée dans `postman/`.

---

## Étape 2 — Lab 6 (CRUD complet)

Rappel : `/api/benchmarks` **est** le CRUD des scores (ID composite `modelId-benchmarkId`).

### Ordre de travail

1. **Premier jour, dev3** : faire trancher `kind` ou `type` par l'équipe.
2. **En parallèle** : dev1 (`RankingService`), dev2 (Labs), dev4 (Sources), dev3 (OpenAPI de Rankings).
3. Tout le monde touche `openapi.json` : **une PR mergée à la fois**, client régénéré après chaque merge.

### 2.1 CRUD Labs — dev2 (Noé)

Difficulté 2/5

- [ ] `GET /api/labs/:id`, `POST`, `PUT`, `DELETE` (seul `GET /api/labs` existe)
- [ ] Règles : nom unique, suppression refusée (409) si le lab a encore des modèles
- [ ] Tests unitaires + intégration, collection Postman, `openapi.json`

**Fini quand** : les 5 routes passent leurs tests en CI. Base de la création de labs par l'admin (SCRUM-34).

### 2.2 `RankingService` — classement benchmarks (SCRUM-16, 19) — dev1 (Valentin)

Difficulté 4/5

- [ ] `benchmark_score` = moyenne des scores valides du modèle
- [ ] `benchmark_rank` seulement si ≥ 3 benchmarks distincts ; départage par nombre de résultats, puis par nom
- [ ] Sans résultat valide : ni score ni rang (jamais un `0`)
- [ ] Écriture en une transaction dans `models`
- [ ] Appelé après chaque `POST/PUT/DELETE` sur `/api/benchmarks`, et après chaque import réussi (4.4)
- [ ] TDD : moyenne, seuil (2 vs 3 benchmarks), égalités, modèle sans score
- [ ] `RankingPage.tsx` : « Not enough benchmarks » pour les modèles sous le seuil, « No ranked models yet » si aucun modèle classé

**Fini quand** : modifier un score change le classement visible sur `/ranking`.
**Dépend de** : rien. Débloque le classement communautaire (étape 4).

### 2.3 CRUD Sources — dev4 (Maxence)

Difficulté 2/5

- [ ] 5 routes `/api/sources` + validation Zod (enum `source_type`)
- [ ] Suppression refusée si des scores y sont rattachés
- [ ] Tests unitaires + intégration, Postman, `openapi.json`

**Fini quand** : les 5 routes passent leurs tests en CI.

### 2.4 Mise en conformité de Rankings — dev3 (Vivien)

Difficulté 2/5

- [ ] Déclarer `GET /api/rankings` dans `backend/openapi.json`
- [ ] Trancher le paramètre `kind` (code) contre `type` (SDD §5.1), puis aligner code **ou** SDD

**Fini quand** : la route est documentée dans Swagger, code et SDD disent la même chose.

---

## Étape 3 — Lab 7 (MVC + tests)

Hypothèse : on reste sur PostgreSQL/TypeORM. Si le prof impose MongoDB, 3.3 devient une migration complète de la base et passe avant tout le reste.

### Ordre de travail

1. **Premier jour, dev4** : question au prof (Mongo ou Postgres). Tout le monde attend la réponse.
2. **dev2** écrit les tests d'intégration manquants (benchmarks, saved-comparisons, rankings, comparisons) ; **dev1** refactore en même temps catalog, déjà testé, comme entité de référence.
3. **Point d'équipe** : revue de la convention MVC sur catalog.
4. **dev1** refactore les autres entités au fur et à mesure que les tests de dev2 sont mergés.
5. **dev3** attaque 3.4 après le merge de la référence MVC (les helpers servent aux controllers).
6. **dev4**, une fois 3.3 faite, relit les PR.

### 3.1 Refacto MVC — dev1 (Valentin)

Difficulté 3/5

- [ ] Créer `backend/src/controllers/` : la logique (validation, règles, choix du code HTTP) quitte les routes
- [ ] Routes réduites au mapping `méthode + chemin → controller`
- [ ] Erreurs transmises par `next(err)` au `errorHandler` existant
- [ ] Une entité de référence d'abord (catalog), revue en équipe, puis benchmarks, suggestions, saved-comparisons, rankings, comparisons, labs, sources

**Fini quand** : aucun fichier de routes ne contient de logique, et tous les tests existants passent sans modification de comportement.
**Dépend de** : 3.2 pour les entités sans tests d'intégration (filet de sécurité avant refacto).

### 3.2 Tests unitaires + intégration — dev2 (Noé)

Difficulté 3/5

- [ ] Intégration (PostgreSQL réel) pour `benchmarks`, `rankings`, `comparisons`, `saved-comparisons` (seuls `catalog` et `suggestions` en ont)
- [ ] Unitaires sur les controllers et la validation, sans Express ni base
- [ ] Couverture ≥ 80 % maintenue

**Fini quand** : chaque entité a au moins un test unitaire et un test d'intégration en CI.

### 3.3 Base de données — dev4 (Maxence)

Difficulté 1/5 (bien plus si MongoDB imposé)

- [ ] Demander au prof : MongoDB Atlas obligatoire ou PostgreSQL accepté ?
- [ ] Documenter la configuration `.env` et la connexion dans le README

**Fini quand** : décision écrite et appliquée.

### 3.4 Middleware + query helpers — dev3 (Vivien)

Difficulté 3/5

- [ ] Hooks de cycle de vie TypeORM là où ils ont du sens (ex. normalisation avant insertion)
- [ ] Méthodes de repository réutilisables pour les requêtes répétées (ex. recherche par slug, par lab)
- [ ] Tests associés

**Fini quand** : plus de requête dupliquée entre controllers.

---

## Étape 4 — Futur (fonctionnalités de la spec)

TDD obligatoire pour toutes les règles métier.

### Ordre de travail

1. **dev2** commence l'auth en premier : c'est le chemin critique.
2. **En parallèle, sans dépendre de l'auth** :
   - **dev1** écrit en TDD les règles du vote et du rang communautaire, puis l'entité `Vote` et sa migration ;
   - **dev3** crée l'entité `Comment` et le `GET` du fil ;
   - **dev4** choisit les sources, écrit l'`ImportService` et les news.
3. **Une fois le middleware auth mergé** : dev1 branche `POST /vote`, dev3 branche `POST/DELETE` des commentaires.
4. **dev3** fait la page admin en dernier (elle a besoin du rôle `ADMIN`).

```mermaid
flowchart LR
  A[4.1 Auth - dev2] --> B[Route vote - dev1]
  A --> C[POST comments - dev3]
  C --> D[Admin - dev3]
  E[Règles vote TDD - dev1] --> B
  F[Sources + imports - dev4] --> D
```

### 4.1 Comptes, RBAC, RGPD (SCRUM-26, 27, 28, 29) — dev2 (Noé)

Difficulté 5/5

- [ ] Reprendre la PR #10 (`feature/SCRUM-26-create-account`, écrite par Valentin) et l'aligner sur le SDD : colonnes `role` (`USER`/`ADMIN`) et `status` (`ACTIVE`/`BLOCKED`)
- [ ] Remplacer les sessions en base de SCRUM-26 par un **JWT de 7 jours en cookie `HttpOnly`, `Secure`, `SameSite`** (SDD + SCRUM-27)
- [ ] Inscription : e-mail valide et unique, pseudo unique, mot de passe ≥ 8 caractères haché bcrypt, consentement obligatoire, connexion automatique
- [ ] `POST /api/auth/login` (refus si `BLOCKED` : « Your account is blocked »), `POST /api/auth/logout` (efface le cookie)
- [ ] JWT expiré ou invalide : actions protégées refusées, retour en mode visiteur
- [ ] `DELETE /api/users/me` avec confirmation : cascade votes + commentaires, recalcul du classement communautaire, cookie effacé
- [ ] Middleware auth + RBAC : session, existence, statut et rôle relus en base à chaque requête (blocage immédiat)
- [ ] Protéger toutes les routes d'écriture existantes
- [ ] Front : `/login` (onglets, case confidentialité), `/account` (pseudo, e-mail, suppression), navigation « Log in » ↔ « Account » + « Log out »

### 4.2 Votes + classement communautaire (SCRUM-17, 18) — dev1 (Valentin)

Difficulté 4/5

- [ ] Entité `Vote` + migration (PK `(user_id, model_id)`, enum `UP`/`DOWN`, cascade sur user, restrict sur model, index `model_id`)
- [ ] `POST /api/models/:slug/vote`, réservé aux comptes actifs connectés : créer, retirer au re-clic, inverser
- [ ] `RankingService` : `community_score` = up ÷ total × 100, rang seulement si ≥ 10 votes, départage par nombre de votes ; recalcul après chaque vote, y compris quand un retrait fait repasser sous le seuil
- [ ] `GET /api/models/:slug` enrichi (`voteCount`, `myVote`)
- [ ] `ModelPage.tsx` : flèches, compteur, mise à jour sans rechargement, « Log in to vote », « No votes yet », « Not ranked »
- [ ] `RankingPage.tsx` : « Not enough votes » pour les modèles sous le seuil de 10 votes

**Dépend de** : 2.2 et 4.1.

### 4.3 Commentaires + administration (SCRUM-21, 22, 23, 30, 31, 32, 33, 34) — dev3 (Vivien)

Difficulté 4/5

- [ ] Entité `Comment` + migration (1–1000 caractères, cascade sur user, index `model_id`)
- [ ] `GET /api/models/:slug/comments` : public, plus récent en haut, pagination par 20 sans doublons
- [ ] `POST /api/models/:slug/comments` : comptes actifs connectés, refus des textes vides ou composés d'espaces
- [ ] `DELETE /api/comments/:id` : propriété vérifiée côté serveur (auteur ou admin)
- [ ] Fil sur `ModelPage.tsx` : formulaire au-dessus, « Log in to comment », « No comments yet », « Load more » visible seulement s'il en reste, rendu en **texte brut** (pas de HTML exécuté)
- [ ] Routes `/api/admin/*` : utilisateurs (lister, bloquer/débloquer, supprimer avec confirmation et recalcul), commentaires (lister, supprimer), statut des imports par source, alias (lier à un modèle ou créer le modèle), création de lab
- [ ] Page `/admin` sans lien dans le menu, « Access denied » si non-admin

**Dépend de** : 4.1.

### 4.4 Sources réelles + news (SCRUM-15, 24, 25) — dev4 (Maxence)

Difficulté 4/5

- [ ] Choisir l'API de benchmarks en % et le flux RSS, reporter le choix dans BRD/SRS/SDD
- [ ] Entités `model_aliases` (unique par source + nom externe) et `news` (URL unique) + migrations
- [ ] `ImportService` : un importeur par source, scores 0–100 uniquement, un résultat par couple modèle/benchmark, réimport sans doublon, échecs journalisés sans écraser les dernières données valides, noms inconnus envoyés en alias et jamais de création automatique de modèle
- [ ] Planification : benchmarks toutes les 24 h + recalcul `RankingService`, news toutes les 6 h
- [ ] Enregistrement de la date du dernier import réussi et de la dernière erreur par source (lu par l'admin en 4.3)
- [ ] `GET /api/news` + page `/news` (plus récent en premier, nouvel onglet, états chargement/erreur/vide) + liens dans `HomePage.tsx` (3 boutons) et `Layout.tsx`
- [ ] Données réelles : ≥ 30 modèles, ≥ 5 labs, ≥ 80 % classés (critères BRD)

**Dépend de** : 2.2, et 4.3 pour la liaison des alias par l'admin.

---

## Couverture Jira

Les 19 stories ouvertes sont toutes couvertes. Assignation Jira actuelle → assignation du plan :

| Story    | Sujet                            | Jira actuel | Plan                                          |
| -------- | -------------------------------- | ----------- | --------------------------------------------- |
| SCRUM-15 | Import des benchmarks            | Vivien      | 4.4 Maxence                                   |
| SCRUM-16 | Scores et rangs benchmarks       | Vivien      | 2.2 Valentin                                  |
| SCRUM-17 | Voter                            | Noé         | 4.2 Valentin                                  |
| SCRUM-18 | Classement communautaire         | Noé         | 4.2 Valentin                                  |
| SCRUM-19 | Affichage du classement          | Maxence     | 2.2 Valentin                                  |
| SCRUM-21 | Lire les commentaires            | Valentin    | 4.3 Vivien                                    |
| SCRUM-22 | Publier un commentaire           | Vivien      | 4.3 Vivien                                    |
| SCRUM-23 | Supprimer ses commentaires       | Vivien      | 4.3 Vivien                                    |
| SCRUM-24 | Import RSS                       | Vivien      | 4.4 Maxence                                   |
| SCRUM-25 | Page news                        | Valentin    | 4.4 Maxence                                   |
| SCRUM-26 | Créer un compte                  | Valentin    | 4.1 Noé                                       |
| SCRUM-27 | Connexion / déconnexion          | Maxence     | 4.1 Noé                                       |
| SCRUM-28 | Consulter / supprimer son compte | Maxence     | 4.1 Noé                                       |
| SCRUM-29 | Accès admin                      | Noé         | 4.1 Noé (middleware RBAC) + 4.3 Vivien (page) |
| SCRUM-30 | Modérer les commentaires         | Noé         | 4.3 Vivien                                    |
| SCRUM-31 | Bloquer / supprimer des comptes  | Noé         | 4.3 Vivien                                    |
| SCRUM-32 | Suivi des imports                | Vivien      | 4.4 Maxence (données) + 4.3 Vivien (écran)    |
| SCRUM-33 | Alias de modèles                 | Maxence     | 4.4 Maxence (import) + 4.3 Vivien (écran)     |
| SCRUM-34 | Création des labs                | Maxence     | 2.1 Noé (CRUD) + 4.3 Vivien (admin)           |

---

## Décisions à trancher

| #   | Question                                                                                                       | Bloque      |
| --- | -------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | MongoDB Atlas imposé ou PostgreSQL accepté pour le Lab 7 ? (prof)                                              | 3.3, 3.1    |
| 2   | Lab 7 noté par personne ou par équipe ? (prof)                                                                 | répartition |
| 3   | `kind` ou `type` pour `/api/rankings` ?                                                                        | 2.4         |
| 4   | Garder les endpoints Lab 5/6 (`model-suggestions`, `comparisons`, `saved-comparisons`) dans le produit final ? | 1.2, docs   |
| 5   | Quelles sources externes (benchmarks en %, RSS) ?                                                              | 4.4         |

Tranché : authentification par **JWT en cookie `HttpOnly`** (SDD + SCRUM-27), la branche SCRUM-26 doit s'aligner.
