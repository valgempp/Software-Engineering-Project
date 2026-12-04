# Plan — AI Models Comparator

> Établi le 1er décembre 2026 à partir de l'état de `main`, de `RECAP_PROJET.md`, des stories Jira ouvertes et des sujets TP6/TP7 ; étape Lab 8 ajoutée le 2 décembre (TP8).
> 5 étapes × 4 parties. Difficulté sur 5 : estimation à recaler en équipe.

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

|                   | Étape 1                 | Étape 2                 | Étape 3                  | Lab 8                         | Étape 4                  |
| ----------------- | ----------------------- | ----------------------- | ------------------------ | ----------------------------- | ------------------------ |
| **dev1** Valentin | 1.1 CI + tests front    | 2.2 `RankingService`    | 3.1 Refacto MVC          | 8.1 Page `/compare`           | 4.2 Votes + communauté   |
| **dev2** Noé      | 1.2 Jira + docs         | 2.1 CRUD Labs           | 3.2 Tests                | 8.2 Comparaisons sauvegardées | 4.1 Comptes, RBAC, RGPD  |
| **dev3** Vivien   | 1.3 Assainissement      | 2.4 Conformité Rankings | 3.4 Middleware + helpers | 8.3 Page suggestions          | 4.3 Commentaires + admin |
| **dev4** Maxence  | 1.4 Collections Postman | 2.3 CRUD Sources        | 3.3 Décision BDD         | 8.4 Navigation + E2E          | 4.4 Sources + news       |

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

- [x] Remplacer `lab4-ci.yml` et `lab5-ci.yml` par un seul `.github/workflows/ci.yml`
- [x] La CI lance `npm run check` **et** `npm run test:integration` (Testcontainers, Docker dispo sur `ubuntu-latest`)
- [x] Seuil de couverture 80 % dans `backend/vitest.config.ts` (la CI échoue en dessous)
- [x] Tests de `RankingPage.tsx` (aucun fichier de test aujourd'hui)

**Fini quand** : une PR qui casse un test d'intégration ou fait passer la couverture sous 80 % est rouge.

### 1.2 Jira + documentation — dev2 (Noé)

Difficulté 1/5

- [x] Réassigner les stories Jira selon ce plan (voir « Couverture Jira » en fin de fichier)
- [x] Créer les stories des travaux de TP absents de Jira : CI, CRUD Labs, CRUD Sources, refacto MVC, tests, middleware/helpers
- [x] Clarifier les incohérences : SCRUM-15 (story « import », mais le CRUD des scores a été mergé sous ce numéro), SCRUM-20 « Terminé » alors que les rangs sont vides, SCRUM-4 sans description, SCRUM-34 (retirer le critère sur les logos, hors plan)
- [x] Critères d'acceptation et story points sur chaque story
- [x] Sprint board à jour, burndown, velocity, sprint review, rétrospective (exports/captures)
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

- [x] Créer la collection Saved comparisons (absente de `postman/`)
- [x] Ajouter `PUT` et `DELETE /api/models/:slug` à la collection Catalog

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

- [x] `GET /api/labs/:id`, `POST`, `PUT`, `DELETE` (seul `GET /api/labs` existe)
- [x] Règles : nom unique, suppression refusée (409) si le lab a encore des modèles
- [x] Tests unitaires + intégration, collection Postman, `openapi.json`

**Fini quand** : les 5 routes passent leurs tests en CI. Base de la création de labs par l'admin (SCRUM-34).

### 2.2 `RankingService` — classement benchmarks (SCRUM-16, 19) — dev1 (Valentin)

Difficulté 4/5

- [x] `benchmark_score` = moyenne des scores valides du modèle
- [x] `benchmark_rank` seulement si ≥ 3 benchmarks distincts ; départage par nombre de résultats, puis par nom
- [x] Sans résultat valide : ni score ni rang (jamais un `0`)
- [x] Écriture en une transaction dans `models`
- [x] Appelé après chaque `POST/PUT/DELETE` sur `/api/benchmarks` (le recalcul après import fait partie de la 4.4)
- [x] TDD : moyenne, seuil (2 vs 3 benchmarks), égalités, modèle sans score
- [x] `RankingPage.tsx` : « Not enough benchmarks » pour les modèles sous le seuil, « No ranked models yet » si aucun modèle classé

**Fini quand** : modifier un score change le classement visible sur `/ranking`.
**Dépend de** : rien. Débloque le classement communautaire (étape 4).

### 2.3 CRUD Sources — dev4 (Maxence)

Difficulté 2/5

- [x] 5 routes `/api/sources` + validation Zod (enum `source_type`)
- [x] Suppression refusée si des scores y sont rattachés
- [x] Tests unitaires + intégration, Postman, `openapi.json`

**Fini quand** : les 5 routes passent leurs tests en CI.

### 2.4 Mise en conformité de Rankings — dev3 (Vivien)

Difficulté 2/5

- [x] Déclarer `GET /api/rankings` dans `backend/openapi.json`
- [x] Trancher le paramètre `kind` (code) contre `type` (SDD §5.1), puis aligner code **ou** SDD

**Fini quand** : la route est documentée dans Swagger, code et SDD disent la même chose.

---

## Étape 3 — Lab 7 (MVC + tests)

Base de données : **PostgreSQL + TypeORM**, pas de migration vers MongoDB Atlas (3.3).

### Ordre de travail

1. **Premier jour, dev4** : question au prof (Mongo ou Postgres). Tout le monde attend la réponse.
2. **dev2** écrit les tests d'intégration manquants (benchmarks, saved-comparisons, rankings, comparisons) ; **dev1** refactore en même temps catalog, déjà testé, comme entité de référence.
3. **Point d'équipe** : revue de la convention MVC sur catalog.
4. **dev1** refactore les autres entités au fur et à mesure que les tests de dev2 sont mergés.
5. **dev3** attaque 3.4 après le merge de la référence MVC (les helpers servent aux controllers).
6. **dev4**, une fois 3.3 faite, relit les PR.

### 3.1 Refacto MVC — dev1 (Valentin)

Difficulté 3/5

- [x] Créer `backend/src/controllers/` : la logique (validation, règles, choix du code HTTP) quitte les routes
- [x] Routes réduites au mapping `méthode + chemin → controller`
- [x] Erreurs transmises par `next(err)` au `errorHandler` existant
- [x] Une entité de référence d'abord (catalog), revue en équipe, puis benchmarks, suggestions, saved-comparisons, rankings, comparisons, labs, sources

**Fini quand** : aucun fichier de routes ne contient de logique, et tous les tests existants passent sans modification de comportement.
**Dépend de** : 3.2 pour les entités sans tests d'intégration (filet de sécurité avant refacto).

### 3.2 Tests unitaires + intégration — dev2 (Noé)

Difficulté 3/5

- [x] Intégration (PostgreSQL réel) pour `benchmarks`, `rankings`, `comparisons`, `saved-comparisons` (seuls `catalog` et `suggestions` en ont)
- [x] Unitaires sur les controllers et la validation, sans Express ni base
- [x] Couverture ≥ 80 % maintenue

**Fini quand** : chaque entité a au moins un test unitaire et un test d'intégration en CI.

### 3.3 Base de données — dev4 (Maxence)

Difficulté 1/5

- [x] Choisir la base du Lab 7 : **PostgreSQL + TypeORM**, pas de MongoDB Atlas
- [x] Documenter la configuration `.env` et la connexion dans le README

**Fini quand** : décision écrite et appliquée.

### 3.4 Middleware + query helpers — dev3 (Vivien)

Difficulté 3/5

- [x] Hooks de cycle de vie TypeORM là où ils ont du sens (ex. normalisation avant insertion)
- [x] Méthodes de repository réutilisables pour les requêtes répétées (ex. recherche par slug, par lab)
- [x] Tests associés

**Fini quand** : plus de requête dupliquée entre controllers.

---

## Lab 8 — Front React (CRUD depuis l'interface)

Le TP8 demande des composants, des appels à l'API, un formulaire contrôlé, React Router, une suppression sans rechargement et des hooks. Déjà en place : Vite, proxy `/api`, composants, hook `useApi`, React Router, pages en lecture seule. **Manque : créer, modifier et supprimer depuis l'interface.** Les props sont typées par TypeScript : pas de `prop-types`, redondant (justifié dans le README en 8.4).

### Ordre de travail

1. **dev1** merge d'abord un squelette de `/compare` (route, page, état de sélection) : 8.2 s'y branche.
2. **En parallèle** : dev1 (sélection + tableau), dev2 (comparaisons sauvegardées, dans son propre composant), dev3 (page suggestions).
3. **dev4** en dernier : navigation, scénarios E2E, README.

**Contrat 8.1 ↔ 8.2** : `ComparePage` possède `selected: string[]` et rend `<SavedComparisons selection={selected} onOpen={setSelected} />`.

### 8.1 Page `/compare` — dev1 (Valentin)

Difficulté 3/5

- [x] Route `/compare` et `ComparePage.tsx`, qui possède l'état de sélection (`selected: string[]`)
- [x] Sélection de 2 à 10 modèles du catalogue (`GET /api/models`), dans l'ordre de sélection
- [x] Tableau comparatif via `compareModels` (`GET /api/comparisons?models=…`) : une colonne par modèle, une ligne par benchmark, cellule vide sans score
- [x] États chargement, erreur et « sélectionnez au moins 2 modèles » ; cartes sur mobile
- [x] Tests de composant : sélection, ordre, erreur de l'API

**Fini quand** : choisir 3 modèles affiche leurs scores côte à côte sans recharger la page.

### 8.2 Comparaisons sauvegardées — dev2 (Noé)

Difficulté 3/5

- [x] Hook `useSavedComparisons` (client généré) : liste, création, renommage, suppression, états chargement et erreur
- [x] Composant `SavedComparisons`, branché dans `ComparePage` selon le contrat ci-dessus
- [x] Formulaire contrôlé « Enregistrer la sélection » : nom de 1 à 100 caractères, bouton désactivé sous 2 modèles, message d'erreur de l'API (400, 404)
- [x] Liste : ouvrir (recharge la sélection), renommer (`PUT`), supprimer (`DELETE`) sans rechargement
- [x] Tests de composant : création, renommage, suppression, erreur de l'API

**Fini quand** : créer, renommer et supprimer une comparaison met la liste à jour sans recharger la page.
**Dépend de** : squelette de 8.1.

### 8.3 Page suggestions — dev3 (Vivien)

Difficulté 2/5

- [x] Route `/suggestions` : liste des suggestions (`GET /api/model-suggestions`)
- [x] Formulaire contrôlé : nom et fournisseur de 1 à 100 caractères, erreurs de validation affichées
- [x] Suppression sans rechargement (`DELETE`)
- [x] Tests de composant : ajout, suppression, erreur de l'API

**Fini quand** : une suggestion ajoutée ou supprimée apparaît ou disparaît sans recharger la page.

### 8.4 Navigation, E2E, documentation — dev4 (Maxence)

Difficulté 2/5

- [x] Liens « Compare » et « Suggestions » dans `Layout.tsx`, même style actif pour tous les liens (dont « Ranking »), boutons dans `HomePage.tsx` (fait par Vivien, PR #36)
- [x] Scénarios Playwright : comparer 2 modèles ; enregistrer puis supprimer une comparaison ; ajouter puis supprimer une suggestion (sans laisser de données)
- [x] README : pages `/compare` et `/suggestions`, et « props typées par TypeScript, d'où pas de `prop-types` »

**Fini quand** : les scénarios E2E passent en CI.
**Dépend de** : 8.1, 8.2 et 8.3.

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

- [x] Reprendre la PR #10 (`feature/SCRUM-26-create-account`, écrite par Valentin) et l'aligner sur le SDD : colonnes `role` (`USER`/`ADMIN`) et `status` (`ACTIVE`/`BLOCKED`) (PR #32)
- [x] Remplacer les sessions en base de SCRUM-26 par un **JWT de 7 jours en cookie `HttpOnly`, `Secure`, `SameSite`** (SDD + SCRUM-27)
- [x] Inscription : e-mail valide et unique, pseudo unique, mot de passe ≥ 8 caractères haché bcrypt, consentement obligatoire, connexion automatique
- [x] `POST /api/auth/login` (refus si `BLOCKED` : « Your account is blocked »), `POST /api/auth/logout` (efface le cookie)
- [ ] JWT expiré ou invalide : actions protégées refusées, retour en mode visiteur
- [ ] `DELETE /api/users/me` avec confirmation : cascade votes + commentaires, recalcul du classement communautaire, cookie effacé
- [x] Middleware auth + RBAC : session, existence, statut et rôle relus en base à chaque requête (blocage immédiat) (PR #33)
- [x] Protéger toutes les routes d'écriture existantes : catalogue (modèles, labs, scores, sources) réservé aux admins, comparaisons sauvegardées et suggestions aux utilisateurs connectés
- [ ] Front : `/login` (onglets, case confidentialité), `/account` (pseudo, e-mail, suppression), navigation « Log in » ↔ « Account » + « Log out » — pages faites par Valentin (PR #37) ; manquent les onglets, la suppression et la bascule du menu (affiche toujours « Login », « Register » et « Account »)

### 4.2 Votes + classement communautaire (SCRUM-17, 18) — dev1 (Valentin)

Difficulté 4/5

- [x] Entité `Vote` + migration (PK `(user_id, model_id)`, enum `UP`/`DOWN`, cascade sur user, restrict sur model, index `model_id`)
- [x] `POST /api/models/:slug/vote`, réservé aux comptes actifs connectés : créer, retirer au re-clic, inverser
- [ ] `RankingService` : `community_score` = up ÷ total × 100, rang seulement si ≥ 10 votes, départage par nombre de votes ; recalcul après chaque vote, y compris quand un retrait fait repasser sous le seuil — **seuil abaissé à 2 par la PR #37, à trancher (SDD + SCRUM-18 disent 10)**
- [x] `GET /api/models/:slug` enrichi (`voteCount`, `myVote`)
- [ ] `ModelPage.tsx` : flèches, compteur, mise à jour sans rechargement, « Log in to vote », « No votes yet », « Not ranked » — textes présents, reste à vérifier à l'écran
- [ ] `RankingPage.tsx` : « Not enough votes » pour les modèles sous le seuil de 10 votes — dépend du seuil ; absent pour un modèle à 0 vote

**Dépend de** : 2.2 et 4.1.

### 4.3 Commentaires + administration (SCRUM-21, 22, 23, 30, 31, 32, 33, 34) — dev3 (Vivien)

Difficulté 4/5

- [x] Entité `Comment` + migration (1–1000 caractères, cascade sur user, index `model_id`)
- [ ] `GET /api/models/:slug/comments` : public, plus récent en haut, pagination par 20 sans doublons — le curseur filtre sur `id` mais trie sur `created_at` : doublons ou trous possibles
- [x] `POST /api/models/:slug/comments` : comptes actifs connectés, refus des textes vides ou composés d'espaces
- [x] `DELETE /api/comments/:id` : propriété vérifiée côté serveur (auteur ou admin)
- [x] Fil sur `ModelPage.tsx` : formulaire au-dessus, « Log in to comment », « No comments yet », « Load more » visible seulement s'il en reste, rendu en **texte brut** (pas de HTML exécuté)
- [x] Routes `/api/admin/*` : utilisateurs (lister, bloquer/débloquer, supprimer avec confirmation et recalcul), commentaires (lister, supprimer), statut des imports par source, alias (lier à un modèle ou créer le modèle), création de lab
- [x] Page `/admin` sans lien dans le menu, « Access denied » si non-admin

**Dépend de** : 4.1.

### 4.4 Sources réelles + news (SCRUM-15, 24, 25) — dev4 (Maxence)

Difficulté 4/5

- [x] Choisir l'API de benchmarks en % et le flux RSS, reporter le choix dans BRD/SRS/SDD (Hugging Face Open LLM Leaderboard + blog Hugging Face)
- [x] Entités `model_aliases` (unique par source + nom externe) et `news` (URL unique) + migrations
- [ ] `ImportService` : un importeur par source, scores 0–100 uniquement, un résultat par couple modèle/benchmark, réimport sans doublon, échecs journalisés sans écraser les dernières données valides, noms inconnus envoyés en alias et jamais de création automatique de modèle — absence de doublon au réimport non vérifiée
- [x] Planification : benchmarks toutes les 24 h + recalcul `RankingService`, news toutes les 6 h (active seulement avec `ENABLE_EXTERNAL_IMPORTS=true`)
- [x] Enregistrement de la date du dernier import réussi et de la dernière erreur par source (lu par l'admin en 4.3)
- [x] `GET /api/news` + page `/news` (plus récent en premier, nouvel onglet, états chargement/erreur/vide) + liens dans `HomePage.tsx` (3 boutons) et `Layout.tsx`
- [ ] Données réelles : ≥ 30 modèles, ≥ 5 labs, ≥ 80 % classés (critères BRD) — 6 modèles réels et 4 labs dans `seed-presentation-models.ts` (PR #37), scores seulement dans la base locale de Valentin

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

| #   | Question                                          | Bloque      |
| --- | ------------------------------------------------- | ----------- |
| 1   | Lab 7 noté par personne ou par équipe ? (prof)    | répartition |
| 2   | Quelles sources externes (benchmarks en %, RSS) ? | 4.4         |

Tranché :

- base de données du Lab 7 : **PostgreSQL + TypeORM**, pas de MongoDB Atlas (3.3) ;
- authentification par **JWT en cookie `HttpOnly`** (SDD + SCRUM-27), la branche SCRUM-26 doit s'aligner ;
- paramètre de `/api/rankings` : **`type=benchmark|community`**, comme le SDD (PR #13) ;
- endpoints `model-suggestions`, `comparisons` et `saved-comparisons` **gardés** : ils ont leur interface au Lab 8 ;
- écriture des comparaisons sauvegardées et des suggestions **réservée aux utilisateurs connectés** (4.1).
