# Spec

Traduction de [MODEL.md](./MODEL.md) en code pour la slice de [SLICE.md](./SLICE.md). Ce document fait foi pour l'implémentation ; une divergence trouvée en codant = retour ici, pas de patch. Décisions et alternatives écartées : [DECISIONS.md](./DECISIONS.md). Budgets et mesures : [PERF.md](./PERF.md).

Règle du repo : public et générique. Aucun nom de produit, société, client ou personne ; aucun code, texte ou image propriétaire.

## 1. Idée centrale

Le registry est une donnée, pas du code généré :

- Les fichiers `x.sql` des sujets (§3 : tables, projections, puis queries des views et des effets) et ceux du kernel = tout le SQL, statique, compilé par sqlc
- sqlc produit un manifest JSON (`gen/sqlc.json`) : texte des queries, params nommés, commentaires
- Postgres est l'autorité des types : au démarrage le kernel prépare chaque query (types des params et des colonnes) et lit le catalog (tables, colonnes, FK, commentaires)
- Les déclarations Go d'un sujet (`x.go`) ajoutent ce que le SQL ne dit pas : roots, anchors, permissions, actions, commands, jobs, écrans
- De ce registry sortent, sans code par opération : HTTP + OpenAPI (Huma), MCP, CLI, métadonnées de l'UI générique, client TypeScript

Aucun Go généré. Un aggregate = un fichier SQL + quelques lignes de déclarations.

## 2. Stack

| Rôle | Choix |
|---|---|
| Langage | Go 1.27, `net/http`, `log/slog` |
| DB | Postgres 18, pgx v5 (pool, pipeline/batch) |
| SQL compile | sqlc 1.31.1, codegen `json` seul, analyseur statique |
| Migrations | pgschema 2.0 (diff déclaratif, plan DB externe), squawk 2.74 (lint du plan) |
| HTTP / OpenAPI | Huma v2.41, adapter `humago`, opérations enregistrées dynamiquement |
| MCP | `modelcontextprotocol/go-sdk` v1.8, Streamable HTTP stateless |
| Jobs | River v0.51, driver `riverpgxv5`, schema `river` |
| Object storage | SeaweedFS 4.55 (S3), AWS SDK Go v2 |
| OIDC | `navikt/mock-oauth2-server` 7.0 ; `coreos/go-oidc` v3 + `x/oauth2` |
| PDF / OCR | Typst 0.15 (CLI), tesseract 5 (CLI, fra+deu+eng) |
| UI | Svelte 5 (runes) + TypeScript + Vite 8, bits-ui 2 (primitives headless), tokens maison, `unplugin-icons` (Fluent System Icons, Tabler, Material Symbols, Lucide), polices Inter et Roboto embarquées |
| Client TS | `openapi-typescript` 7 (types) + `fetch` |
| Perf | Playwright 1.65 |

## 3. Layout

Pas de module (D60) : un fichier par sujet, à la place que son sujet donne.

```
kernel/             package kernel + schema.sql + queries.sql : stores (Postgres, S3), pipeline et ses aggregates (file, run,
                    saved_view, connection, delivery : tables et mécanique)
platform/           x.sql + x.go (ou x.go seul) : ce que l'application déclare sur un aggregate du kernel : connection,
                    delivery, file
domain/             x.sql + x.go par aggregate, rien d'autre
views/              x.sql : une view dont la row n'est la row d'aucun aggregate
screens/            x.go : un écran par fichier, dashboard compris ; nav.go : l'ordre de la navigation, les icônes des groupes
services/<s>/       fonctions simples : render/ (+ gabarits .typ), ocr/ ; plus tard mail/, notify/
connectors/<sys>/   traduction d'un système externe et particularités de son API ; aucun job (ici fakeacct/)
cmd/sor/            binaire : up, serve, migrate, seed, check, schema, openapi, docs, job, call, view, meta ;
                    docs.html : la page du site de documentation, fonts/ : Geist et Geist Mono
cmd/fakeacct/       faux système comptable (main.go lit l'env ; server/ testé depuis test/)
test/               tests Go par l'API publique ; cases/<sujet>.sql ; testmod/ : sujet factice des tests du kernel
seed/  labels/  gen/  ui/  deploy/  perf/  docs/
gen.go (package sor : le build, ses sujets), go.mod, go.sum, compose.yaml, sqlc.yaml, README.md, LICENSE, THIRD_PARTY.md,
CLAUDE.md ; les entrées nommées par un point (.squawk.toml, .gitignore) ne sont pas le build
```

- `x.sql` d'un aggregate : ses tables (root et children), sa projection `x_p`, les views SQL qui servent sa projection ou ses effets (`folder_spent`, `invoice_item`, `invoice_line`), ses views (une row = une row de l'aggregate, lue dans l'aggregate et en amont) et les queries de ses effets ; le schema d'abord, les queries à partir du premier `-- name:` ; `x.go` : déclarations (table, under, anchor, tampons, actions, commands), jobs et reactions du domaine ; un job du domaine appelle un service comme une fonction
- Une view va dans `views/` quand sa row n'est celle d'aucun aggregate ou qu'elle lit en aval de l'aggregate de sa row (`invoice_activity`, `folder_task_allowed`, `principal`)
- Le nom du fichier est le sujet : le root pour `domain/`, l'aggregate du kernel pour `platform/`, la view pour `views/`, l'écran pour `screens/`
- Un fichier Go déclare son sujet : `var _ = kernel.Declare(func(r *kernel.Registry) { … })` ; le kernel lit sa place et son nom dans le chemin du fichier ; `gen.go` embarque les `x.sql` de `platform/`, `domain/`, `views/` et les joint aux déclarations (`kernel.Subjects`)
- Ordre des schemas (sqlc et pgschema), calculé : kernel, puis `platform/`, `domain/`, `views/` ; dans chaque place, l'ordre topologique des noms que le SQL d'un sujet utilise (tables, views, fonctions, types créés par un autre sujet) et des `Under`, à égalité par nom ; un sujet qui utilise un nom d'une place suivante, ou un cycle, échoue au chargement ; `sor schema` écrit `gen/schema.sql`, le schema de sqlc, qui lit les queries dans les dossiers
- Un tampon posé par l'aval garde sa FK dans le fichier de l'aval (`alter table activity … references invoice` dans `invoice.sql`) et s'y déclare (`Stamps` sur la command qui le pose) : l'amont ne nomme pas l'aval
- L'ordre de la navigation (écrans déclarés puis écrans génériques des tables) est une déclaration, `r.Nav(ids…)` dans `screens/nav.go` : un fichier par écran ne porte pas d'ordre
- `services/` n'importe ni le kernel ni le domaine ; `connectors/` n'importe pas le kernel : le platform l'appelle avec des rows et reçoit des commands
- Un connector expose : vers le système (rows d'une view → chemin, type, corps, ou appels de son API) et depuis le système (item → command et arguments) ; auth, pagination, appels en plusieurs étapes, signature des webhooks sont dans le connector ; l'état d'un appel en plusieurs étapes (id externe obtenu) est une donnée de la `delivery`. `platform/connection.go` branche chaque kind de connection sur son connector : `r.Out(kind, Out)` (§12) et le pull générique
- `cases/<sujet>.sql` : du SQL simple, sans commandes psql ; `test/` exécute chaque fichier dans une transaction annulée, sur une base au schema du build et au domaine vide, avec les queries du manifest préparées sous leur nom et deux aides : `pg_temp.eq(label, got, want)` lève une erreur si `got` ≠ `want`, `pg_temp.exec(statement)` exécute une instruction construite ; un cas échoue en levant une erreur ; les cas d'une view de `views/` sont dans le fichier de l'aggregate dont ils partagent les fixtures (`activity.sql`, `invoice.sql`)
- Aucun `_test.go` hors de `test/`
- `sor check` impose (`kernel/place.go`, `kernel/arch.go`) :
  - chaque fichier à la place de son sujet (`CheckPlacement`) : racine dans la liste ci-dessus ; `platform/` et `domain/` : `x.sql` et `x.go`, un `x.sql` a son `x.go`, `domain/x.sql` crée la table `x` ; `views/x.sql` crée la view `x` ou déclare la query `X` ; `screens/x.go` déclare l'écran `x`, ou `nav.go` ; `services/` et `connectors/` : des dossiers ; `test/cases/x.sql` nomme un sujet ; un fichier Go qui ne déclare rien
  - le graphe des roots sans cycle (`Load`, avec l'ordre des schemas) : un sujet vient après ceux dont son SQL utilise un nom (table, view, fonction, type) et après le root qu'il a en `Under` ; un cycle est nommé arête par arête (« domain/a uses x of domain/b, … ») ; une table child est déclarée par le sujet de son root
  - les écritures (`CheckArchitecture`) : un effet écrit les tables de l'aggregate de sa command, les tampons que sa command pose ou efface, ou ajoute une row à un registre (table `append_only`) d'un autre aggregate (une `delivery`, MODEL §14) ; aucune autre command n'écrit une colonne tampon ; un tampon est posé par une seule command, par un de ses effets
  - les imports (`CheckArchitecture`) : `platform/` importe le kernel et `connectors/` ; `domain/` le kernel, `platform/` et `services/` ; `screens/` le kernel, `platform/` et `domain/` ; le kernel, `services/` et `connectors/` rien du dépôt
  - les lectures, contre la database (`CheckReads`, `sor check` sans `--static`) : une view SQL ou une view du registry d'un aggregate, ou de `views/`, lit une table d'un autre aggregate qui a une projection seulement dans les colonnes que sa projection passe telles quelles, ou dans les tampons que les commands de l'aggregate lecteur posent ; une table sans projection est sa projection (MODEL §2) ; une view ou une fonction créée par le fichier d'un aggregate est publiée par lui. Postgres dit ce que chaque view lit, colonne par colonne (`pg_depend` ; une view du registry au travers d'une view temporaire, params nuls), et d'où vient chaque colonne d'une projection (l'origine des colonnes de sa définition). Le corps d'une fonction n'est pas lu : Postgres n'en garde pas les dépendances
- `sor docs` écrit le site de documentation (§14 Documentation)

## 4. Conventions SQL

- snake_case, singulier ; identifiants toujours quotés par le kernel (`"user"`)
- Toute table : `id bigint generated always as identity primary key` ; unicité composite par contrainte `unique`
- Une colonne FK porte le même nom partout où elle cible la même table (`user_id`, `manager_id`, `validated_by` → `user`) ; le kernel résout « colonne → table référencée » par nom, depuis le catalog ; un nom ambigu échoue au check
- Le dernier mot du nom d'une colonne = son format : `min` durée en minutes (h:mm), `tod` minute du jour (HH:MM), `pct`, `coef` ; `amount`, `rate`, `cost`, `price` = montant (2 décimales) ; dates et instants par leur type. Une colonne calculée suit la même règle : c'est son nom qui la formate
- `archived boolean not null default false` sur les données de base ; archiver = update
- Description anglaise de chaque table, colonne et view par `comment on` ; de chaque query par ses lignes de commentaire
- Enum Postgres pour toute liste fermée
- Projection de `t` : view `t_p` = colonnes de `t` + valeurs calculées + conditions (booléens) ; `left join` sur clés uniques et sous-requêtes scalaires gardées par `case`, pour que le planner retire ce qu'une query n'utilise pas
- Aucune syntaxe propre à PG18 dans `schema.sql` et `queries.sql` (le parser de sqlc suit PG17) ; le SQL construit par le kernel l'utilise (`returning old, new`)
- Le temps : `sor_now()` uniquement, jamais `now()` ni l'horloge de Go
- Fuseau de la database : `Europe/Zurich`
- Invariants structurels dans la DB : FK, unique, check, not null, exclusion ; trigger seulement pour `append_only`

## 5. Kernel : schema

```sql
create function sor_now() returns timestamptz language sql stable parallel safe as
$$ select coalesce(nullif(current_setting('sor.now', true), '')::timestamptz, transaction_timestamp()) $$;
create function sor_today() returns date language sql stable parallel safe as $$ select sor_now()::date $$;
create function sor_diff(o jsonb, n jsonb) returns jsonb language sql immutable as
$$ select coalesce(jsonb_object_agg(k, jsonb_build_array(o->k, n->k)), '{}'::jsonb)
   from jsonb_object_keys(coalesce(n, o)) k where (o->k) is distinct from (n->k) $$;
create function sor_append_only() returns trigger ...  -- raise, errcode 23514
```

| Table | Colonnes | Notes |
|---|---|---|
| `file` | hash (sha256 hex, unique), size, type, name, created_at | blob = clé `hash` dans le bucket |
| `event` | at, call uuid, command, principal_id, for_id, tbl, row_id, root_table, root_id, changes jsonb | partitionnée par semaine ISO sur `at` ; partitions dans le schema `event_parts` ; index (root_table, root_id, at) |
| `run` | name, input jsonb, owner_id, principal_id, for_id, state (queued, running, done, cancelled, failed), total, done, rejected jsonb, error, cancel_requested, created_at, finished_at | root ; anchor owner_id, reach `self` |
| `archive` | tbl, period daterange, part, file_id → file, rows, first_root, last_root, created_at ; unique (tbl, period, part) | registre du kernel : une partition archivée = un ou plusieurs fichiers |
| `saved_view` | owner_id, screen, name, state jsonb ; unique (owner_id, screen, name) | root ; anchor owner_id, reach `self` |
| `connection` | kind, name, endpoint, secret_name, subject, cursor, pulled_at, pull_error | root ; `subject` = le principal sous lequel elle agit |
| `delivery` | connection_id, path, content_type, body, root_table, root_id, principal_id, created_at | root, append_only ; `body` envoyé à `endpoint` + `path` avec son `content_type` |
| `delivery_result` | delivery_id, at, ok, status, detail | child de delivery, append_only |

`principal_id`, `for_id` : tampons de log, ids de la table des principals (`user`, `domain/user`), sans FK. `owner_id` : l'identité effective (`@self`) à qui la row appartient. Une row qui désigne une identité sous laquelle agir porte son `subject`.

`event`, `run`, `file` et `archive` sont les registres du kernel : il les écrit lui-même (events par les effets, progress d'un run, enregistrement d'un blob). Toute autre row change par une command.

L'application complète une table ou une command du kernel en la déclarant à nouveau, dans `platform/` : les options s'ajoutent (`r.Table("delivery", Write("accounting_sync"))`, `r.Command("delivery.retry", Permission("invoice"))`).

## 6. Kernel : déclarations

```go
type Subject struct { Place, Name, SQL string; Register func(r *Registry) }   // var _ = kernel.Declare(register)

r.Table(name, opts...)
    ChildOf(root, fkColumn)      // ses commands lockent le root parent ; sans cette option la table est root
    Under(root)                  // ses commands tiennent ce root en for share (toutes ses rows : une seule pour un singleton)
    Anchor(column, reach)        // rows visibles et modifiables si column ∈ reach du principal
    Read(p) / Write(p)           // permission, obligatoires ; kernel.Any = tout principal authentifié, dit explicitement
    Guarded(columns...)          // colonnes hors CRUD générique (posées par des commands dédiées) ; les tampons le sont d'office
    Label(column)                // défaut "name"
    AppendOnly() / NoCRUD()
    Group(group) / Icon(name)    // écran générique de données de base dans ce groupe de navigation
    SubjectColumn(column)        // la colonne qui dit de quoi parle une row ; défaut : le label

r.Action(table, name, conditions...)          // action = AND de conditions de t_p
r.Command(name, opts...)
    On(table)                    // table root ou child ; input `ids` sauf Rootless
    Rootless()                   // pas de root existant (upsert, create dédié)
    When(action)                 // tenue par l'état avant l'effet
    Ensure(action)               // tenue par l'état après l'effet ; "table.action" = sur les roots touchés d'une autre table
    Effect(queries...)           // statements :exec du manifest, dans l'ordre
    Permission(p)                // la permission qu'elle demande
    Reach(name)                  // reach autre que celui de la table (ex. "team")
    Stamps(table, columns...)    // tampon (MODEL §1) qu'elle pose : elle seule le pose, une command Clears l'efface, aucune autre ne l'écrit
    Clears(command)              // efface les tampons de command
r.Job(kind, fn, opts...)         // As(subject), Every(d), Unique()
r.Reaction(command, jobKind)     // au commit de la command, le job est inséré dans la transaction
r.OnInsert(table, jobKind)       // idem, un job par row insérée dans la table (le kernel : delivery → delivery.send)
r.Run(name, candidatesView, perRootCommand, Permission(p))
r.Screen(spec)
r.Nav(screenIds...)              // ordre de la navigation (§19)
r.GroupIcon(group, icon)
r.Out(kind, fn)                  // traduction des deliveries vers les connections de ce kind (§12)
```

Dérivé, jamais déclaré :

- Les views : toute query `:many`/`:one` du manifest ; annotations dans son commentaire, toutes deux obligatoires : `@anchor <colonne> <reach>` ou `@anchor none` ; `@permission <p>` ou `@permission any`
- L'input d'une view ou d'une command : les params de ses queries moins les params du kernel (`@reach`, `@self`, `@ids`), typés par Postgres
- Les colonnes de sortie et leurs types : `PREPARE`
- Les roots dont dépend une view (live) : `EXPLAIN (GENERIC_PLAN)` de la query complète → tables lues → roots
- CRUD de toute table non `NoCRUD` : `t.create`, `t.update`, `t.delete` ; view liste `t` (sur `t_p` si elle existe) et `t.lookup` (id, label) ; un sujet remplace `t.lookup` en écrivant la query `TLookup`
- Actions par défaut : `editable` et `deletable`, sans condition, si rien ne les déclare
- Ce qu'écrit chaque statement d'un effet : insert, update ou delete d'une table, avec les colonnes posées (liste `set`, liste d'insert), ou lock (`select … for update`) ; lu dans son texte
- Les sources d'une condition : les roots que Postgres lit pour elle seule sur la projection (`EXPLAIN (GENERIC_PLAN) select <condition> from t_p`, le planner retirant les joins inutiles, §4)
- Le graphe des roots : les roots en amont d'un root, dont le SQL de son aggregate utilise un nom (FK, projection, view, fonction), et son `Under`
- Le sujet d'une view (le fichier qui l'écrit ; pour une view générique, le sujet qui déclare sa table) et son owner : le root dont l'aggregate a une row par row de la view, celui d'un sujet de `domain/` ou de `platform/` ; aucun pour `views/` et le kernel

Nom d'une view dans le registry = nom sqlc en snake_case (`ActivityGrid` → `activity_grid`). Command = `table.verbe`.

## 7. Exécution

### View

1. principal → permission → reach (1 aller-retour)
2. `select coalesce(json_agg(t), '[]') from (<wrap>) t` : Postgres produit le JSON, le kernel le transmet tel quel (1 aller-retour)

Wrap = `select <cols | group, agg> from (<query>) v where <filter> group by … order by … limit … offset …`. Colonnes validées contre les colonnes de sortie, valeurs en params. `@reach` reste dans la query.

```json
{"params": {...}, "filter": [{"col","op","value"}], "sort": [{"col","dir"}],
 "group": ["col"], "agg": [{"col","fn"}], "limit": 200, "offset": 0}
```

`op` : eq, ne, lt, le, gt, ge, in, contains, null, notnull. `fn` : sum, count, min, max, avg. `limit` ≤ 5000, défaut 200.

- Filtre par action : `{"action": "validatable"}` = les rows où l'action est vraie ; le kernel le développe en ses conditions. Une liste de travail (« à valider ») est une view + ce filtre : les conditions ne sont écrites que dans la projection et la déclaration de l'action

- La colonne `id` d'une view est l'identité de sa row, unique dans la view (sélection, commands, drawer)
- Page d'une view qui a `id`, sans group ni agg : le kernel pagine sur les ids puis lit les rows — `with k as materialized (select id from (<query>) v where … order by … limit … offset …) select v.* from (<query>) v where v.id = any(array(select id from k)) order by …`. Les rows sautées ne paient que les colonnes du tri et du filtre ; la page se lit par clé primaire
- Plans : une view s'exécute en statement non nommé, planifiée avec ses valeurs (sélectivité des intervalles, parallélisme) ; les statements d'une command (lock, projection par ids, effets) sont préparés et gardent leur plan (`set local plan_cache_mode = force_generic_plan` en tête du premier batch de la command)
- Une projection se lit par ses clés : `id = any(array(select …))` ou `left join` sur sa clé ; jamais en `join` interne ni en `in (select …)` depuis une autre relation (elle serait calculée en entier). Une view de prédicat réutilisable porte sur une seule relation
- Ordre des joins = ordre écrit (`join_collapse_limit = 1`, `from_collapse_limit = 1`) : le root d'abord, ses lookups ensuite ; le planner ne cherche pas d'ordre, la planification d'une projection de 16 relations reste sous la milliseconde
- Les réglages dont le model dépend sont posés sur la database par `sor migrate` (`alter database … set`) : timezone, `jit = off`, limites de collapse, seuils de scan parallèle (`min_parallel_table_scan_size`, `min_parallel_index_scan_size`) ; compose ne porte que les ressources (mémoire, workers)

### Command

Même ordre pour humain, agent, reaction et job.

1. principal → permission → reach (aller-retour 1)
2. `begin` ; roots `Under` en `for share` ; roots en `for update`, ordre (table, id) ; lecture de la projection des roots (aller-retour 2)
3. Root absent ou anchor hors reach → `not_found`
4. `When` fausse sur un root → Rejection : pour chaque root, les conditions fausses et sa row de projection
5. Effets, puis relecture de la projection des roots touchés (aller-retour 3)
6. Anchor hors reach après l'effet → `not_found` ; `Ensure` fausse → Rejection ; rollback
7. Jobs des reactions (River `InsertTx`), `pg_notify`, `commit` (aller-retour 4)

Règles :

- Root d'une command sur une table child = la row parente ; `When`/`Ensure` sont des actions du root
- CRUD générique : create = `Ensure(editable)` ; update = `When(editable)` + `Ensure(editable)` ; delete = `When(deletable)` et supprime d'abord les rows des tables child
- CRUD d'une table child : `When(editable)` + `Ensure(editable)` du root ; create sans la FK du root = le défaut de la colonne
- Chaque statement d'effet est un DML simple (pas de `with` en tête, pas de `returning`). Le kernel l'exécute enveloppé : l'effet et ses events sont un seul statement

```sql
with eff as (<dml> returning to_jsonb(old) as o, to_jsonb(new) as n)
insert into event(call, command, principal_id, for_id, tbl, row_id, root_table, root_id, changes)
select $c, $cmd, $p, $f, '<tbl>', (coalesce(n,o)->>'id')::bigint,
       '<root>', (coalesce(n,o)->>'<fk du root | id>')::bigint, sor_diff(o, n)
from eff where o is distinct from n
returning tbl, row_id, root_table, root_id
```

- Les rows retournées = ce que la command a changé : réponse, clés de live, roots à relire, deliveries à envoyer
- Un effet qui change d'autres roots que les siens les locke d'abord : un statement `select id … order by id for update` dans la liste d'effets, exécuté tel quel ; les ids qu'il rend sont le param `@locked` des statements suivants, qui ont un snapshot postérieur au lock (un seul statement qui locke et calcule lirait des valeurs antérieures à l'attente) et n'agissent que sur les rows lockées
- Erreur de contrainte Postgres (23xxx) → `constraint` avec le nom de la contrainte
- Budget : ≤ 4 allers-retours DB par command, ≤ 2 par view ; une command qui enfile des jobs en fait un de plus (un seul `InsertManyTx` River, avant le batch de commit) ; aucun cache de principal

### Résultats

| HTTP | code | Corps |
|---|---|---|
| 200 | | `{"changed":[{"table","ids"}], "run": id?}` ou les rows d'une view |
| 401 | `unauthenticated` | |
| 403 | `forbidden` | `permission` |
| 404 | `not_found` | |
| 409 | `rejected` | `action`, `rejected: [{id, conditions: [...], row}]` |
| 409 | `constraint` | `constraint` |
| 422 | `invalid` | erreurs de schema (RFC 9457) |

## 8. Access

- Authentification : JWT de l'IdP, vérifié par JWKS ; cookie de session HttpOnly SameSite=Strict pour le navigateur (flow authorization code + PKCE côté serveur : `/auth/login`, `/auth/callback`, `/auth/logout`), `Authorization: Bearer` pour agents, CLI et services (client credentials)
- `sub` → `user.subject` ; sujet inconnu → 403 ; claim `act_for` = sujet de l'humain pour qui l'agent agit
- Contrat de l'application : la query `Principal(@subjects)` (`views/principal.sql`) rend par sujet `subject, id, kind, name, lang, permissions permission[], reach jsonb` (`{"team":[…],"user":[…]}`)
- Agent pour un humain : permissions et reach = intersection des deux rows ; `@self` = l'humain ; l'event porte `principal_id` (agent) et `for_id` (humain)
- `self` est le reach du kernel : l'identité effective (`@self`), l'humain quand un agent agit pour lui ; les autres reach viennent de la query `Principal`
- Reach, dans `Principal` : `team` = l'union des étendues que ses groupes donnent ; `user` = `self` ∪ `team`. L'étendue d'un groupe est une donnée, la view `user_group_team` (`domain/user_group.sql`, view du registry du même nom) : `direct` = ses subordonnés directs (`scope_direct`), `tree` = tout son arbre (`scope_tree`), `all` = tous les humains sauf lui (`scope_all`) ; un groupe `admin` donne les trois
- Permissions (enum `permission`, accordées à un groupe par `user_group_permission`) : activity, expense, invoice, invoice_state, period_lock, validation, cost, master_data, scope_direct, scope_tree, scope_all, accounting_sync, ocr, system ; un groupe `admin` les a toutes ; un principal a l'union de ses groupes ; `scope_*` sont les permissions qui donnent l'étendue du reach `team` (`user_group_team`)
- Rien n'est ouvert par défaut : une table sans `Read` et `Write`, une view sans `@permission` échouent au build ; `any` se dit
- Le registry servi à un principal (`/api/meta`, tools MCP) ne contient que ce que ses permissions permettent : une seule fonction le filtre
- Build : `sor check --static` (dans `go generate` et dans le Dockerfile) refuse une query sans `@anchor` ou sans `@permission`, et une query anchorée sans param `reach` ; il refuse aussi une permission hors enum `permission`, une query `:exec` sans command, un label fr manquant
- Donnée sensible = table ou view séparée avec sa permission : `cost_rate`, `activity_cost`, `profitability_cost`
- L'émetteur OIDC est une seule URL (`http://localhost:8090/default`) pour le navigateur et l'app ; dans compose, le client HTTP OIDC de l'app compose l'adresse `localhost:8090` vers `idp:8080`

## 9. Event log et live

- Une row `event` par row changée ; `call` regroupe une invocation ; seed = chargement en masse, sans events
- Historique d'une row : view kernel `history(root_table, root_id)`, servie après lecture du root par sa view liste (permission, reach)
- Partitions : une par semaine ISO (lundi 00:00 UTC), créées par `sor migrate` (semaine courante −1 à +4) et par le job `event.partition` (quotidien), dans `event_parts`
- Archive (D58) : une table `append_only` partitionnée par semaine peut se déclarer `Archive(hot, retain)` (le kernel le fait pour `event` : 4 semaines chaudes, 10 ans gardés ; un réglage du tenant peut les changer). Le job kernel `archive` (quotidien, unique) prend chaque partition entièrement plus vieille que `hot` : il l'écrit en Parquet (zstd, rows triées par l'index de la table, pour `event` (root_table, root_id, at)), en un ou plusieurs fichiers : on passe au suivant au-delà de 256 MB, chaque fichier couvre donc une tranche de roots ; chaque fichier est enregistré par la primitive `file`, son pied relu et son nombre de rows comparé ; puis, dans une transaction, insère les rows `archive` et détache puis supprime la partition. Rejouable à chaque étape : une partition déjà archivée est vérifiée puis supprimée, un fichier déjà présent n'est pas réécrit (hash)
- Rétention : une row `archive` plus vieille que `retain` est supprimée ; `file.gc` supprime alors son blob
- Lecture : `history(root_table, root_id)` pagine par `at` décroissant ; passé la plus vieille partition chaude, le kernel continue dans les fichiers de `archive`, du plus récent au plus ancien ; il n'ouvre que les fichiers dont la tranche de roots contient le root, et y saute les row groups dont les statistiques l'excluent. Le client ne voit qu'une seule liste
- Live : au commit, `pg_notify('sor_live', {"t": root_table, "ids": […], "a": [anchors], "c": command, "e": call})` ; plus de 200 ids → `ids` omis (toute la table)
- Chaque instance a une connexion `LISTEN` et garde les 1024 dernières clés numérotées dans une epoch (un re-LISTEN ouvre une epoch) ; `GET /api/live?after=<cursor>` répond dès qu'une clé suit le curseur, sinon après 25 s (long-poll) ; un curseur d'une autre epoch ou trop en retard reçoit `reset` et le client revalide tout ; ; une lecture reçoit une clé si la table n'a pas d'anchor ou si `a` ∩ son reach ≠ ∅
- Le client relance ses views dont les roots contiennent `t` (debounce 50 ms) ; reconnexion = tout relancer ; le serveur ne garde aucun état d'abonnement
- Un stream ne perd jamais une clé en silence : s'il ne peut pas la recevoir, ou si la connexion `LISTEN` du serveur est rétablie, le stream est fermé ; le navigateur se reconnecte et le client revalide tout. C'est ce qui permet au cache client de tenir une entrée pour fraîche
- Progress d'un run : update de sa row `run` hors transaction du run, même canal
- `e` identifie l'invocation qui a commité : un job (run, reaction) a son propre id, distinct de celui de la command qui l'a enfilé ; le client qui a lancé un run reçoit donc son progress

## 10. Jobs, reactions, runs

- Un seul kind River (`sor`) : `{kind, args, subjects}` → `JobFunc(ctx, k, job)` ; un job appelle views et commands par le kernel, avec ses principals
- Reaction : au commit de la command, un job par invocation, args `{ids, call}`, unique par (kind, call)
- Jobs périodiques : `Every`
- Run : `POST /api/c/<run>` insère la row `run` et son job dans une transaction → `{"run": id}`. Le job : candidats = rows de la view (chaque row = input de la command par root) ; une seule transaction ; un savepoint par root ; Rejection d'un root → noté dans `run.rejected`, on continue ; `done` mis à jour toutes les 200 ms ; `run.cancel` pose `cancel_requested`, le job le lit entre deux roots → rollback, state `cancelled`
- Jobs du kernel : `run.execute`, `delivery.send`, `event.partition` (quotidien), `archive` (quotidien), `file.gc` (quotidien : rows `file` sans référence FK, puis leur blob)

## 11. Fichiers

- Upload : le client calcule le sha256 ; `POST /api/files/presign {hash, size, type}` → URL PUT signée 5 min, checksum sha256 signé (le storage refuse un contenu différent), ou `exists` ; `POST /api/files {hash, name, type}` → `HEAD` du blob → row `file` → `{id}` ; puis une command attache l'id à une row
- Download : `POST /api/file {view, params, id, column}` → le kernel exécute la view (permission, reach) filtrée sur `id`, lit la colonne (id de file) → URL GET signée 5 min `{url, name, type}`
- URLs signées pour l'endpoint public du storage (`http://localhost:8333`) ; l'app parle au storage par son nom interne
- Généré : job → view (JSON) + template Typst → PDF → blob par son hash → row `file` → command d'attache ; `typst compile --ignore-system-fonts --creation-timestamp <epoch de la donnée>` ; même donnée = mêmes octets = même hash

## 12. Systèmes externes

- Secret d'une connection : variable d'environnement `SECRET_<secret_name>` (le vault du POC)
- Sortant : un effet insère dans `delivery` ce que le domaine livre : `path` = le nom d'une view, `body` = ses rows en JSON, `content_type` `application/json` ; au commit le kernel enfile `delivery.send` ; le job applique la traduction déclarée pour le kind de la connection (`r.Out(kind, fn)` : rows → chemin, type, corps du système ; un échec de traduction est une tentative échouée), poste le résultat à `endpoint` + chemin avec `Idempotency-Key: <delivery id>`, écrit une `delivery_result` ; échec → retry River (5 tentatives, backoff) ; `delivery.retry` (command) renfile le job
- Entrant pull : job périodique `connection.pull` du platform, sur les connections dont le kind a un connector ; le connector lit les items changés depuis le curseur (auth, pages) et donne chacun avec sa command ; le job appelle la command avec les champs de l'item qui sont son input (dédup par `external_id` unique) ; puis `connection.advance` enregistre curseur et instant, ou l'erreur
- Entrant push (webhook) : hors slice

## 13. Surfaces

### HTTP

| Route | |
|---|---|
| `POST /api/v/{view}` | view enveloppée |
| `POST /api/c/{command}` | command ou run |
| `GET /api/live?after=<cursor>` | long-poll JSON |
| `GET /api/meta` | registry pour l'UI et les agents |
| `GET /api/me` | principal, permissions, reach |
| `GET /api/labels/{lang}` | labels |
| `POST /api/files/presign`, `POST /api/files`, `POST /api/file` | fichiers |
| `GET /openapi.json` | une opération par view et par command, schemas exacts |
| `/mcp` | MCP |
| `/auth/*` | session navigateur |
| `/` | SPA embarquée |

Opérations Huma construites à la main (`huma.Schema` depuis les types Postgres), handler brut, validation `huma.Validate`, erreurs RFC 9457. En-tête `Server-Timing: db;dur=<ms>;desc="<n> rt", app;dur=<ms>` sur chaque réponse ; une ligne slog par request (name, principal, ms, rt).

### Contrat JSON

Le serveur et l'UI s'accordent sur ces formes, exactement.

```ts
// GET /api/me
type Me = { id: number; self: number /* identité effective */; name: string; kind: string; lang: "fr"|"de"|"en";
            permissions: string[]; reach: Record<string, number[]>; for?: { id: number; name: string } }

// GET /api/meta
type Col = { name: string;
             type: string;      // nom du type Postgres : int8, int4, int2, numeric, text, bool, date, timestamptz, jsonb, int4range, _int4, ou le nom d'un enum
             format: "" | "min" | "tod" | "pct" | "coef" | "money";
             nullable: boolean;
             ref?: string;      // table référencée (colonne FK, résolue par nom)
             enum?: string;     // nom de l'enum
             description?: string }
type Table = { name: string; root: string /* elle-même si root */; child_fk?: string; under?: string;
               anchor?: { column: string; reach: string }; read: string; write: string; label: string; crud: boolean;
               columns: (Col & { guarded: boolean; stamp?: string /* command qui pose le tampon */; has_default: boolean })[];
               conditions: string[]; condition_sources: Record<string, string[]> /* roots lus par condition */;
               actions: Record<string, string[]>; upstream: string[] /* roots en amont, d'un root */; description?: string }
type View = { name: string; params: Col[]; columns: Col[]; roots: string[]; permission: string;
              anchor?: { column: string; reach: string }; subject: string /* <place>/<name> */; owner?: string /* root du grain */;
              description?: string }
type Command = { name: string; table: string; kind: "create" | "update" | "delete" | "custom" | "run";
                 ids: boolean /* prend des ids de rows */; rootless: boolean; input: Col[] /* hors ids */; when?: string; ensure?: string;
                 reach?: string; permission: string;
                 effects: { query: string; op: "insert" | "update" | "delete" | "lock"; table: string; columns: string[] }[];
                 stamps: { table: string; columns: string[] }[]; clears?: string; description?: string }
type Wrap = { filter?: ({ col: string; op: string; value?: unknown } | { action: string })[]; sort?: { col: string; dir: "asc" | "desc" }[];
              group?: (string | { col: string; by: "day" | "week" | "month" | "year" })[];   // { col, by } : colonne date groupée par période, rendue sous le nom "<col>_<by>"
              agg?: { col: string; fn: string }[]; limit?: number; offset?: number }
type Tile = { title: string /* clé de label, à défaut le texte */; view: string; params?: Record<string, string>; wrap?: Wrap;
              form: "number" | "bar" | "line" | "donut" | "progress" | "heatmap" | "table";
              stacked?: boolean; horizontal?: boolean; span?: 1 | 2 | 3 | 4 /* largeur, sur 4 colonnes */; link?: string /* écran ouvert au clic */ }
type Screen = { id: string; group: string; icon?: string /* nom d'icône de l'app */; views: string[]; defaults: Record<string, string>; table?: string;
                commands: string[]; wrap?: Wrap; children: Screen[]; link?: Record<string, string>; component?: string; tiles: Tile[] }
type Meta = { version: string /* empreinte du registry */; tables: Table[]; views: View[]; commands: Command[]; screens: Screen[];
              enums: Record<string, string[]>; permissions: string[]; groups: string[] }

// POST /api/v/{view}       body: { params?: Record<string, unknown> } & Wrap
//   200: tableau JSON des rows, tel que produit par Postgres ; avec group/agg : colonnes de group + "<fn>_<col>" ("count" pour count)
// POST /api/c/{command}    body: create {…colonnes} | update {ids, …colonnes} | delete {ids} | custom {ids, …input} | rootless {…input} | run {…params}
//   200: { call: string /* = e du live */; changed: { table: string; ids: number[] }[];
//          ids: number[] /* roots de la command, créés compris ; une row enfant créée est dans changed */; run?: number }
// erreurs: application/problem+json { status, title, code, permission?, action?, rejected?: { id: number; conditions: string[]; row: object }[], constraint?, errors? }
// GET /api/live?after=      { cursor: string; keys: { t: string; ids?: number[]; c: string; e: string }[]; reset: boolean }
// GET /api/labels/{lang}   { [key: string]: string }
// POST /api/files/presign  { hash, size, type } → { exists: boolean; url?: string; headers?: Record<string, string> }
// POST /api/files          { hash, name, type } → { id: number }
// POST /api/file           { view, params, id, column } → { url, name, type }
// view history             params { root_table, root_id } → { at, command, principal_id, for_id, tbl, row_id, changes }[]
```

`Me` et `Meta` sont des opérations OpenAPI comme les autres : les types TypeScript du contrat sont générés, jamais recopiés.

Règles de lecture du contrat :

- Écho : tant qu'une de ses commands est en vol, le client retient les clés reçues du live ; à la réponse il écarte celles dont `e` est son `call`

- Une colonne de view qui porte le nom d'une condition d'une table root lue par la view, et `id`, ne s'affichent pas : elles servent aux boutons et à l'identité
- Les actions d'une table child sont celles de son root ; le client lit leurs conditions sur la row parente (celle du drawer)
- `ref` d'une colonne qui n'est pas une FK (tampons `principal_id`, `for_id`, `owner_id`) : déclaré par `r.Ref(colonne, table)` dans `domain/user.go`
- Tri sur une colonne `ref` = tri sur le label de la table référencée (le wrap joint la table par son `Label`)

### MCP

- Un tool par command et par view permises au principal (`tools/list` filtré par permission) ; nom = nom du registry ; input schema = le même que HTTP ; views : `params` + champs du wrap
- Rejection → `isError: true` + `structuredContent` identique au corps HTTP
- Resource `screen://{id}` : l'arbre de l'écran (views, commands, enfants), ids stables

### CLI

`sor call <command> '<json>'`, `sor view <view> '<json>'`, `sor meta` : client HTTP avec token client credentials (`SOR_URL`, `SOR_TOKEN_URL`, `SOR_CLIENT_ID`).

### TypeScript

`gen/openapi.json` → `openapi-typescript` → `ui/src/gen/api.d.ts` ; `api.view(name, body)` et `api.call(name, input)` typés par nom.

## 14. Build, migration, check

- `go generate ./...` : `sor schema` → `gen/schema.sql` ; sqlc (image Docker) → `gen/sqlc.json` ; puis `sor check --static`
- `sor migrate` : crée l'extension `btree_gist`, le schema `river` (rivermigrate), puis `pgschema apply` du schema du build (§3, dans l'ordre des schemas) sur `public` (plan DB = database `sorplan` du même serveur) ; puis partitions d'events
- `sor check` : `--static`, puis démarre le registry contre la DB (prépare toutes les queries, vérifie déclarations ↔ catalog ↔ labels), puis les lectures (§3) et sort ; `sor check --static` : manifest, déclarations, labels, place des fichiers, graphe des roots, écritures, imports
- `sor openapi` : écrit `gen/openapi.json`
- `sor docs [--out <fichier>]` : écrit `gen/docs.html` (§14 Documentation) ; hors de `go generate` : il démarre le registry contre la DB, comme `sor openapi`
- Lint des migrations : `pgschema plan` de `gen/schema.sql` `--output-sql stdout | squawk` (script `deploy/lint-migration`)
- `sor up` (compose) : migrate, seed `demo` si la DB est vide, serve

### Documentation

`sor docs` écrit un seul fichier HTML, sans réseau : la page `cmd/sor/docs.html` (embarquée), ses fonts Geist et Geist Mono en data URI, et un objet JSON que son script lit pour construire chaque page (routes `#/…`, barre latérale, palette Ctrl+K, clair et sombre).

- Données : le registry tel que `/api/meta` le sert à un admin (tables et colonnes, tampons, conditions et leurs sources, actions, commands et ce qu'écrit chaque statement, views avec sujet et owner, `upstream` de chaque root, écrans, enums, permissions) ; les déclarations que `/api/meta` ne porte pas : le sujet qui déclare chaque table, les jobs (`As`, `Every`, `Unique`), les reactions, les `OnInsert`, la description de chaque statement d'effet et de la query `Principal` ; les groupes de la database (`user_group`, leurs permissions, `user_group_team`)
- La database est nécessaire : les colonnes, les conditions, leurs sources (`EXPLAIN`), les colonnes des views viennent du catalog au démarrage du registry, et les rôles sont des rows
- Pages : Overview (aggregates métier par profondeur dans le graphe des roots ; platform à part = tables déclarées hors de `domain/`), aggregate (composition, voisins à un saut, lifecycle, commands, accès, views, jobs), command (le pipeline), Access (vérificateur sur un arbre d'exemple, chaîne d'attribution, reach), Views et view (lignée : roots lus → view → écrans), rôle, condition, Declared, How it works
- Voisins : les arêtes `upstream` ; le lien est une colonne FK (hors tampon), un tampon (`Stamps` d'une command de l'aval), sinon un nom que le SQL de l'aggregate utilise
- Lifecycle : une dimension par command qui pose un tampon sur une table de l'aggregate ; elle est remise à vide par les commands qui la `Clears` ; les états sont toutes les combinaisons des dimensions, chaque arête porte sa command et son When ; aucun état n'est nommé autrement que par les commands dont les tampons sont posés
- Reach : `self` (kernel) ; `team` = les étendues que les groupes donnent (`team_scope` : direct, tree, all) ; une autre reach (`user`) n'est définie que dans la query `Principal` : le site la nomme sans la dessiner
- `gen/docs.html` est commité, comme `gen/openapi.json`, généré contre la base `demo`

## 15. Domaine : schema

Données de base (`domain/` : user, user_group, company, account, project, folder, task, user_task_rate, work_period, cost_rate, public_holiday, hour_class) :

| Table | Colonnes | Déclaration |
|---|---|---|
| `company` | name, address, vat_no, currency ; une seule row (`id = 1`) | root ; Write master_data |
| `user` | kind (human, agent, service), subject unique, name, manager_id, lang, archived | root ; Write master_data |
| `user_group` | name unique, admin | root ; Write master_data |
| `user_group_member` | user_group_id, user_id | child de user_group |
| `user_group_permission` | user_group_id, permission | child de user_group |
| `account` | external_id unique, name, address, archived | root ; Write master_data |
| `project` | external_id unique, account_id, name, rate, entry_closed, archived, lead_user_id | root ; Write master_data |
| `folder` | project_id, parent_id, name, rate, estimated_min, entry_closed | root ; Write master_data |
| `folder_task` | folder_id, task_id ; unique | child de folder |
| `task` | name, kind (service, absence, vacation), billing (always, sometimes, never), requires_validation, counts_hours, rate, archived | root ; Write master_data |
| `user_task_rate` | user_id, task_id, rate ; unique | root ; Write master_data |
| `work_period` | user_id, valid_from, week_min int[7], vacation_days, activity_pct ; unique (user_id, valid_from) | root ; anchor user_id/user ; Write master_data |
| `cost_rate` | user_id, valid_from, hourly_cost ; unique (user_id, valid_from) | root ; Read cost, Write cost |
| `public_holiday` | date unique, label, deducted_min (null = journée entière) | root ; Write master_data |
| `hour_class` | label, hours_coef, rate_coef, requires_validation | root ; Write master_data |
| `hour_class_slot` | hour_class_id, day_type 1..8, span_tod int4range ; exclusion (day_type =, span_tod &&) | child de hour_class |

Temps (`domain/activity`, `domain/expense_type` ; `period_lock` dans `domain/company`) :

| Table | Colonnes | Déclaration |
|---|---|---|
| `activity` | user_id, date, start_tod, duration_min (> 0, start + durée ≤ 1440), billed_min, folder_id, task_id, description ; tampons : validated_by, validated_at (`activity.validate`) ; invoice_id, frozen_rate, frozen_billed_min, frozen_amount (`invoice.mark_invoiced`) | root ; Under company ; anchor user_id/user ; Write activity |
| `expense_type` | name, by_quantity, unit_price, billing_unit_price, mode (both, user_only, billing_only), archived | root ; Write master_data |
| `expense` | activity_id, expense_type_id, quantity, amount, mode (null = celui du type), receipt_file_id, ocr_amount ; tampons : frozen_user_amount, frozen_billed_amount (`invoice.mark_invoiced`) | child de activity ; Write expense ; Guarded receipt_file_id, ocr_amount |
| `period_lock` | company_id (défaut 1), date_from, date_to, user_id (null = tous) | child de company ; Write period_lock |

Facturation (`domain/invoice`) :

| Table | Colonnes | Déclaration |
|---|---|---|
| `invoice` | project_id, date_from, date_to, pdf_file_id ; tampons : invoiced_at, invoiced_by (`invoice.mark_invoiced`) | root ; Write invoice ; Guarded pdf_file_id |

Sémantique :

- `day_type` d'une date : 8 si férié journée entière, sinon son jour ISO (1..7)
- Une classe d'heures = des créneaux (day_type, minutes du jour) ; l'exclusion garantit qu'une minute appartient à une classe au plus
- Tarif du folder = sa propre colonne ; estimé dépassé = somme des durées réelles du folder > `estimated_min`
- Tampon : ce qu'une décision pose sur la row, en colonnes gardées écrites par sa seule command. Valider pose `validated_by`, `validated_at`. Facturer pose `invoice_id` et les valeurs observées à cet instant (`frozen_*`, lues dans la projection) ; revenir en cours les efface ; check `(invoice_id is null) = (frozen_amount is null)`
- Le compte d'une invoice = celui de son project
- Une invoice prend les activities facturables : sans `invoice_id`, dans la période, dont la task n'est pas « jamais » ; une activity jamais facturable n'est rattachée à aucune invoice

## 16. Domaine : projections

`activity_p` (colonnes de `activity` +) :

| Colonne | Définition |
|---|---|
| project_id | du folder |
| day_type, kind | de la date ; de la task |
| billed_min | figé, sinon : always → durée ; sometimes → `billed_min` saisi, à défaut durée ; never → 0 |
| rate | figé, sinon : user × task, sinon folder, sinon project, sinon task, sinon 0 |
| amount | figé, sinon `rate × billed_min / 60 × (minutes pondérées par rate_coef) / durée`, arrondi à 2 |
| counted_min | 0 si la task ne compte pas d'heures ; sinon durée + Σ chevauchement × (hours_coef − 1), arrondi à la minute (entier) |
| to_validate | la task le demande, ou la durée touche un créneau d'une classe qui le demande, ou l'estimé du folder est dépassé |
| conditions | `not_locked`, `not_invoiced`, `not_validated`, `is_validated`, `entry_open` (folder et project ouverts, project non archivé), `task_allowed` |

Formulation d'une projection agrégée en masse (`activity_p` : 600k rows par query d'analyse), validée avant d'écrire le code (lecture d'une row 0.3 ms, d'un jour 0.5 ms, agrégat sur tout l'historique en plan parallèle) :

- Tout ce qu'une query n'utilise pas doit disparaître de son plan : `left join` sur clé unique, `left join … on true` vers une view d'une row ; jamais de `join` interne ni de `cross join` vers une table
- Tout doit rester parallel-safe : pas de sous-requête corrélée (`exists`, scalaire, lateral agrégé) dans une colonne ; à la place un join sur clé, une containment de multirange, ou une fonction `stable parallel safe`
- `day_profile` (view) : par day_type, multirange des créneaux (`classed`) et de ceux à valider (`validating`) ; le chevauchement (`hour_class_extra(day_type, span, coef)`) n'est calculé que si `span && classed`
- `not_locked` : la date n'est pas contenue dans le multirange des verrous du user, verrous pour tous compris (`lock_user`)
- `task_allowed` : `left join folder_task` sur sa clé unique
- Estimé dépassé : `left join folder_spent` (une row par folder, son total)
- `cost_rate_span` : auto-jointure + `min`, pas de window function
- Index de `activity` : `(user_id, date) include (start_tod, duration_min, task_id)`, `(date, id)`, `(folder_id) include (duration_min)`, `(invoice_id) where invoice_id is not null`

Une projection lue par pages (`invoice_p`, l'état d'une delivery) calcule par root : sous-requêtes et agrégats corrélés y sont à leur place.

- `activity_class` (view) : une row par activity et par classe touchée, plus la part hors classe ; elle lit `activity_p` (tarif, durée facturée, span, day_type) et n'y ajoute que le chevauchement par créneau : aucune formule n'est réécrite
- `activity_cost` : coût par activity = `counted_min × hourly_cost / 60` du `cost_rate` en vigueur à la date
- `expense_p` : mode effectif ; `user_amount` (figé, sinon 0 si billing_only, quantité × unit_price, ou amount) ; `billed_amount` (figé, sinon 0 si user_only, quantité × billing_unit_price, ou amount)
- `invoice_p` : account_id, `state` (draft, invoiced), activity_count, services_amount, expenses_amount, total_amount — en draft sur les activities facturables du project dans la période, facturée sur ses activities rattachées ; `export_state` (none, created, exported, failed) ; conditions `is_draft`, `is_invoiced`, `has_activities`, `not_exported`

Actions :

| Table | Action | Conditions |
|---|---|---|
| activity | editable | not_locked, not_invoiced, not_validated, entry_open, task_allowed |
| activity | deletable | not_locked, not_invoiced, not_validated |
| activity | validatable | to_validate, not_validated |
| activity | unvalidatable | is_validated, not_invoiced |
| invoice | editable, deletable | is_draft |
| invoice | invoiceable | is_draft, has_activities |
| invoice | billed | is_invoiced, has_activities |
| invoice | revertible, exportable | is_invoiced, not_exported |

## 17. Domaine : commands

| Command | Déclaration | Effet |
|---|---|---|
| CRUD de chaque table | générique | |
| `activity.validate` | When validatable ; Permission validation ; Reach team ; Stamps activity | validated_by = @self, validated_at = sor_now() |
| `activity.unvalidate` | When unvalidatable ; Permission validation ; Reach team ; Clears activity.validate | remet à null |
| `expense.attach_receipt` | On expense ; When + Ensure editable ; Permission expense | receipt_file_id ; reaction → `ocr.read` |
| `expense.apply_ocr` | On expense ; When editable ; Permission ocr | ocr_amount ; amount s'il est vide |
| `invoice.mark_invoiced` | When invoiceable ; Ensure billed ; Permission invoice_state ; Stamps invoice, activity, expense | 1. lock des activities candidates par id ; 2. tampon des activities lockées (`@locked`) : `invoice_id` et `frozen_*` lus dans `activity_p`, en un statement ; 3. tampon de leurs expenses ; 4. invoiced_at/by |
| `invoice.back_to_draft` | When revertible ; Permission invoice_state ; Clears invoice.mark_invoiced | efface les tampons des expenses et des activities, puis invoiced_at/by |
| `invoice.print` | Permission invoice | aucun ; reaction → `invoice.render` |
| `invoice.attach_pdf` | Permission invoice | pdf_file_id |
| `invoice.export` | When exportable ; Permission invoice | insère la `delivery` : les rows de `invoice_line` (une par activity, puis une par frais) en JSON ; le connector de la connection en fait le CSV à l'envoi |
| `invoice.run` | Run ; candidats `invoice_run_candidates(date_from, date_to)` ; par root `invoice.create` ; Permission invoice | |
| `delivery.retry` | Permission invoice | aucun ; reaction → `delivery.send` |
| `delivery.result` | interne (principal de la connection) | insère `delivery_result` |
| `connection.pull` | Permission master_data | aucun ; reaction → job `connection.pull` |
| `connection.advance` | Permission accounting_sync | cursor, pulled_at, pull_error |
| `account.upsert_from_accounting`, `project.upsert_from_accounting` | Rootless ; Permission accounting_sync | `insert … on conflict (external_id) do update` |
| `run.cancel` | On run | cancel_requested |

Jobs : `ocr.read` (`domain/activity.go`, As svc-ocr : blob → `ocr.Amount` (tesseract, montant) → `expense.apply_ocr`), `invoice.render` (`domain/invoice.go`, principal de la command : `invoice_document` → `render.PDF` (Typst) → file → `invoice.attach_pdf`), `connection.pull` (`platform/connection.go`, As svc-accounting, Every 5 min et sur la command `connection.pull`).

Montant OCR : plus grand montant des lignes « total / montant / summe / betrag / à payer » hors sous-total et TVA ; à défaut le plus grand montant.

## 18. Domaine : views

| View | Params | Anchor | Permission | Contenu |
|---|---|---|---|---|
| `timesheet` | user_id, date_from, date_to | user_id / user | | activities (projection) |
| `timesheet_day` | user_id, date_from, date_to | user_id / user | | par jour : due_min, done_min, férié, verrouillé |
| `folder_task_allowed` | folder_id | none | | tasks permises |
| `activity_grid` | date_from, date_to | user_id / user | | activities + labels |
| `activity_team` | date_from, date_to | user_id / team | validation | activities des autres, dans le scope ; l'écran validation la filtre par l'action `validatable` |
| `activity_class` | activity_id | user_id / user | | répartition par classe |
| `expense_by_activity` | activity_id | user_id / user | | lignes + montants |
| `balance` | date_from, date_to | user_id / user | | par user : carried, due, done, balance ; vac_carried, vac_available, vac_taken, vac_balance (minutes) |
| `profitability` | date_from, date_to | none | invoice | par project, folder : durées, prestations, frais facturés, frais collaborateur, réalisé, facturé, solde |
| `profitability_cost` | idem | none | cost | + prix de revient, marge sur prestations, marge sur solde |
| `invoice_activity` | invoice_id | none | invoice | activities de l'invoice (draft : candidates) |
| `invoice_document` | invoice_id | none | invoice | un JSON : company, account, project, lignes, frais, totaux |
| `invoice_run_candidates` | date_from, date_to | none | invoice | project_id, date_from, date_to des projects avec activities non facturées |
| `accounting_export` | invoice_id | none | invoice | deliveries de l'invoice : state, tentatives, dernier détail |
| `user_group_team` | | none | master_data | par groupe : les étendues du reach `team` qu'il donne (§8) |
| `history` | root_table, root_id | — | celle du root | events |
| listes et lookups génériques | | celui de la table | Read | |

Soldes (pour un user, intervalle [a, b], rien après `sor_today()`) :

- due = Σ par work_period en vigueur : (Σ jours × `week_min[jour]` − Σ fériés `least(deducted_min ou week_min[jour], week_min[jour])`) × activity_pct / 100 ; le nombre de chaque jour de semaine dans un segment se calcule en forme close, sans dérouler les jours
- done = Σ `counted_min`
- vac_available = Σ jours du segment / jours de l'année × vacation_days × (Σ week_min / 5) × activity_pct / 100 ; vac_taken = Σ durée des activities de genre vacation
- carried = (done − due) depuis la première work_period jusqu'à a exclu ; balance = carried + done − due ; idem vacances

## 19. Écrans

```go
type Screen struct {
    ID, Group string
    Views     []string          // la première permise au principal
    Defaults  map[string]string // params : $today, $month_start, $year_start, $days(-90), $self
    Table     string            // CRUD, formulaire, historique ; "" = lecture seule
    Commands  []string          // barre de commands (row, sélection, global, run)
    Wrap      *Wrap             // tri, group, agrégats par défaut
    Children  []Screen          // onglets du drawer ; Link : param enfant ← colonne parente
    Link      map[string]string
    Component string            // écran fait main
    Tiles     []Tile            // écran à tuiles (dashboard) : view + params + wrap + forme
}
```

- `Link` : une clé qui est un param de la view enfant le renseigne ; sinon c'est un filtre d'égalité sur cette colonne de la view
- Une table déclarée avec `Group(g)` donne un écran généré : id = nom de la table, view liste, Table, et un enfant par table child (`Link {fk: "id"}`)
- Label d'un écran : `s.<id>`, à défaut le label de sa table
- Ordre de la navigation : les écrans déclarés dans l'ordre de `r.Nav`, ceux qu'il ne nomme pas ensuite dans leur ordre de déclaration (les écrans Système du kernel), puis les écrans génériques des tables, de même ; un groupe vient où vient son premier écran ; un id de `r.Nav` sans écran fait échouer le boot
- Une view ne répète pas en texte ce qu'une colonne `ref` affiche déjà (pas de `user_name` à côté de `user_id`)
- Un écran enfant n'affiche pas les colonnes de son `Link` ; le wrap par défaut d'un écran ne garde que les colonnes de la view retenue
- `ref` d'une colonne : toute FK, simple ou composite, dont elle est la colonne qui cible l'`id` de la table référencée

| # | Écran | Déclaration |
|---|---|---|
| 1 | calendar | Component `calendar` ; views timesheet, timesheet_day ; enfants : frais, classes, historique |
| 2 | frais d'une activity | enfant `expense_by_activity`, Table expense, `expense.attach_receipt` |
| 3 | validation | `activity_team` filtrée par l'action `validatable`, `activity.validate` ; défaut : 90 derniers jours |
| 4 | activities | `activity_grid`, Table activity, validate/unvalidate, enfants frais + classes, saved views |
| 5 | balances | `balance` ; défaut : année en cours |
| 6 | profitability | `profitability_cost`, `profitability` ; group project_id ; défaut : année en cours |
| 7 | invoicing | liste `invoice`, Table invoice, `invoice.run`, mark_invoiced, back_to_draft, print, export ; enfants : activities, exports (`delivery.retry`), PDF |
| 8 | locks | liste `period_lock`, Table period_lock |
| 9 | données de base | un écran par table `Screen(group)` |
| 10 | accounting | liste `connection`, `connection.pull` ; enfant : deliveries |
| 11 | historique | onglet de tout drawer dont l'écran a une Table |

## 20. UI

### Design system

Ce qui suit décrit `graphite`, le look par défaut : sérieux, dense, plat ; proche de Fluent. Les autres looks et la règle commune sont sous Looks. Chaque look a un thème clair et un thème sombre.

| Token | Clair | Sombre |
|---|---|---|
| bg-app / surface / surface-subtle | #F5F5F5 / #FFFFFF / #FAFAFA | #141414 / #1F1F1F / #292929 |
| header | #EDEDED | #2B2B2B |
| border / border-strong | #D1D1D1 / #A8A8A8 | #424242 / #666666 |
| text / text-muted | #242424 / #616161 | #F5F5F5 / #ADADAD |
| accent / hover / pressed | #0F6CBD / #115EA3 / #0F548C | #479EF5 / #62ABF5 / #2886DE |
| accent-subtle / selection | #EBF3FC / #E5F0FB | #12304D / #12304D |
| positive / warning / negative | #107C10 / #BC4B09 / #C50F1F | #54B054 / #F7630C / #E8484E |

- Police : `"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif` ; `tabular-nums` dans les grids
- Tailles : 11 caption, 12 grid, 13 corps et formulaires, 14 titre de section semibold, 18 titre de page semibold
- Densité : row 24 px, header de grid 28, row de groupe et de total 26, contrôle 28, command bar 40, onglet 32, item de nav 32
- Espacement : 2, 4, 6, 8, 12, 16, 24, 32 ; cellule `0 8px` ; panneau 12
- Radius : 2 (inputs, cellules), 4 (boutons, popovers), 6 (dialogs) ; bordure 1 px ; ombre seulement sur overlays et drawer
- Grid : pas de zèbre, filet horizontal, nombres à droite, sélection `selection`, négatif en `negative`, totaux en semibold sous un filet fort
- Icônes : Fluent System Icons 16 px (20 en nav)
- Composants (`ui/src/ds/`) : Button, IconButton, Icon, Input, NumberInput, DurationInput, TimeInput, DateInput, Checkbox, Select, Combobox, Dialog, Drawer, Tabs, Menu, Tooltip, Toast, Badge, Field, CommandBar, Grid

### Looks

Un look = des valeurs et une forme. L'app en a quatre ; le look et le thème (clair, sombre) sont deux préférences indépendantes du poste.

| Look | Caractère | Row | Police | Icônes |
|---|---|---|---|---|
| `graphite` (défaut) | sérieux, dense, plat ; décrit ci-dessus | 24 px | pile système | Fluent System Icons |
| `aluminium` | conventions d'une app de bureau macOS, portées au web ; accent `#0a6cf0` clair et sombre (blanc sur `#0a84ff` : 3.65:1) ; mouvement 160 ms | 24 px | pile système | Tabler |
| `ceramic` | Material Design 3 : schéma tonal tiré de `#3567a8` ; tailles, durées, courbes et opacités d'état de `@material/web` ; en sombre, fenêtre `surface`, cartes `surface-container-low` | 52 px (header 56) | Roboto | Material Symbols |
| `linen` | sobre, aéré, typographique ; gris neutres et un seul accent (`#c93b26`), texte atténué `#6b6b6b` ; filets plutôt que cartes et ombres ; mouvement court, ease-out ; total en 15 px | 40 px | Inter | Lucide |

Déclaration : un fichier par look, `ui/src/ds/looks/<look>.ts`, un objet typé (`LookDef`) :

- `tokens` : les valeurs qui ne dépendent pas du thème (tailles, espacements, radius, polices, durées, courbes)
- `light`, `dark` : les couleurs et les ombres
- `form` : une forme nommée par partie (table plus bas)
- `icons` : le jeu d'icônes

Règles :

- Le type exige de chaque look la même liste de tokens et une forme permise pour chaque partie : un look incomplet ne compile pas
- `ds/look.svelte.ts` est le seul à appliquer un look : il pose les tokens en propriétés CSS sur `<html>` et expose le look courant en état réactif (`form`, `size`, `icons`). Changer de look ou de thème ne remonte aucun écran
- Un composant lit des tokens et des formes, jamais le nom du look. Toute valeur visuelle d'un composant (couleur, taille, radius, ombre, durée, police) est un token
- Une forme existe quand deux looks diffèrent par l'anatomie d'une partie, pas par ses valeurs. Elle est écrite une fois, dans le composant de sa partie ; le contrat du composant (props, events) est le même pour toutes ses formes
- Une forme est lue dans `ds/`, `shell/`, `grid/` et les composants génériques de `screen/`. et `chart/`. Un écran fait main ne lit aucune forme : il compose les composants du design system. Un graphique a ses formes, comme toute partie : `target` (`bar`, `step` : la dernière série d'une tuile déclarée `Tile.Target` en ligne en escalier), `legend` (`inline`, `list`) ; l'ordre des couleurs des parts est en tokens (`part-1`…`part-6`)
- Une taille lue par du code (row, row de groupe et header du grid, row d'un graphique) vient du look courant ; le grid se redispose sans remonter l'écran
- Tout écran du registry existe dans chaque look sans rien écrire. Un look de plus = un fichier dans `ds/looks/`, une ligne dans la liste des looks, un label ; il choisit parmi les formes existantes
- Chaque look garde sa densité propre : aucun n'est comprimé pour montrer plus de rows
- Polices embarquées : Inter et Roboto (variables, `woff2`, `@font-face` dans `ds/fonts.css`) ; le navigateur ne charge que celle du look affiché. `aluminium` demande la police système du poste : exact sur un Mac, proche ailleurs
- Icônes : l'UI nomme une icône par un nom de l'app ; `ds/icons/<jeu>.ts` donne à chaque nom l'icône du jeu (`Record<IconName, Icon>` : un jeu incomplet ne compile pas) ; `Icon` rend celle du jeu courant. Jeux à licence libre seulement
- Mouvement : durées et courbes sont des tokens ; `prefers-reduced-motion: reduce` annule les durées de mouvement. Un temps d'affichage (la coche « sauvé ») n'est pas un mouvement : il a son propre token et reste
- Texte sur fond plein (bouton, badge, sélection) : contraste ≥ 4.5:1, clair et sombre
- Préférences du poste : `localStorage` `look` et `theme` ; sélecteurs dans le menu utilisateur
- Le grid marque ses rows impaires d'une classe, pour tout look (les rows sont virtuelles, `nth-child` changerait au défilement) ; le zèbre est la couleur `row-alt`, transparente quand le look n'en a pas
- Le nom du look courant n'est lu que par la session (préférence) et par le sélecteur du menu utilisateur
- `ui/dev/check-ds` (dans le build) refuse : une valeur visuelle écrite dans un composant, un `var(--x)` qui n'est ni un token ni une propriété que le composant déclare lui-même, une lecture du nom du look ailleurs que dans la session et le sélecteur
- Restent écrites dans les composants les valeurs de mise en page, les mêmes pour tout look : largeurs de formulaire et de dialog, gabarit de colonnes de la saisie, zones de clic, seuils des media queries, géométrie interne des graphiques

Formes :

| Partie | Formes | graphite | aluminium | ceramic | linen |
|---|---|---|---|---|---|
| `nav` | `sidebar` : barre latérale à deux niveaux · `rail` : rail du premier niveau (icône, label, indicateur), second niveau en onglets au-dessus du contenu | sidebar | sidebar | rail | sidebar |
| `primary` (créer) | `bar` : dans la barre de commands · `header` : dans l'en-tête de l'écran, avec son raccourci · `fab` : bouton flottant étendu | bar | bar | fab | header |
| `actions` (commands sur la sélection) | `bar` : dans la barre de commands · `contextual` : tant qu'il y a une sélection, une barre prend la place du titre et des commands de l'en-tête de l'écran ; recherche et menu utilisateur restent · `floating` : barre flottante en bas, avec raccourcis | bar | bar | contextual | floating |
| `search` | `none` · `field` : champ dans la barre du haut · `icon` | none | field | field | icon |
| `filters` | `fields` : barre de params et ligne de filtre · `chips` : puces de filtre · `sentence` : phrase lisible, valeurs en pastilles | fields | fields | chips | sentence |
| `list` | `scroll` : défilement virtuel · `pages` · `sections` | scroll | scroll | pages | sections |
| `selection` | `check` : colonne de cases, fond teinté · `fill` : fond d'accent plein, rows contiguës fusionnées, sans case · `lead` : marque en tête de row, remplacée par la case au survol et à la sélection | check | fill | check | lead |
| `detail` | `drawer` : colonne ouverte par une row, redimensionnable, fermée par Échap · `inspector` : colonne de la fenêtre, largeur fixe, ouverte ou fermée par un bouton de la barre (préférence du poste), montre la row sélectionnée seule ou en création, sinon le nombre de sélectionnées | drawer | inspector | drawer | drawer |
| `labels` (formulaire) | `left` · `right` : alignés à droite contre le champ · `stacked` · `properties` : liste de propriétés, valeur éditable au clic | left | right | stacked | properties |
| `field` | `box` : cadre · `floating` : contour et label flottant · `bare` : sans cadre au repos | box | box | floating | bare |
| `boolean` (champ d'un formulaire) | `check` · `switch` | check | check | switch | switch |
| `press` | `none` · `ripple` | none | none | ripple | none |
| `menu` | `list` · `searchable` : recherche intégrée | list | list | list | searchable |
| `dialog` | `dialog` · `alert` : icône, texte centré | dialog | alert | dialog | dialog |
| `feedback` (refus ; confirmation sauf en `alert`) | `toast` · `alert` : feuille modale · `snackbar` · `inline` : encart dans la région d'où la command est partie (liste ou détail) | toast | alert | snackbar | inline |
| `tabs` | `underline` · `segmented` | underline | segmented | underline | underline |
| `tiles` (dashboard) | `cards` · `sections` : sections séparées par des filets, sans carte | cards | cards | cards | sections |

- `primary` : la création de la Table de l'écran ; un écran sans Table n'a pas d'action principale. Le grid garde le focus du clavier : une row ou une case qui le prend le rend au grid, dans tout look
- `pages` : la liste montre une page ; pied : plage, taille de page (25, 50, 100 ; préférence du poste), précédent / suivant. Flèche bas sur la dernière row = page suivante. Une row de groupe compte comme une ligne de la page. Totaux et sélection portent sur l'ensemble, comme en `scroll`
- `pages` (suite) : la page suit la row active (flèches, Début, Fin, Page préc./suiv. traversent les pages) ; un changement du live garde la page, ramenée dans la plage ; un changement de tri, filtre, params ou group revient à la page 1. Le pied appartient à la liste : une liste enfant du détail a le sien ; la barre d'état du shell reste. Taille : `localStorage` `page.size`
- `rail` : label sur une ligne, « … » s'il dépasse, label entier en infobulle ; label courant en gras. Une destination est un groupe ; elle ouvre le dernier écran montré du groupe, sinon le premier. Les écrans du groupe sont des onglets soulignés en haut du contenu, au-dessus de l'en-tête de l'écran ; le détail garde ses propres onglets
- `fab` : bouton étendu au-dessus des totaux et du pied ; la taille du bouton de l'action principale est un token (`h-primary`, `r-primary`) dans toute forme ; `N` crée dans toute forme de `primary`, l'infobulle le montre
- `snackbar` : aucune région ne montre ses messages ; tout message va au toaster, dessiné en snackbars d'une ligne (titre · conditions, le titre seul quand le refus n'a pas de condition) au-dessus du pied de la liste, sans voile ; la snackbar s'élargit jusqu'à la fenêtre, puis « … », texte entier en infobulle ; un dialog refusé reste ouvert
- `floating` : le label est toujours sur le contour ; switch, case et fichier gardent leur label sur sa ligne, le contrôle en bout
- `ripple` : `ds/press.ts` écoute la page entière ; aucun composant ne s'inscrit
- `sections` : défilement virtuel ; une liste dont l'état ne dit rien du group s'ouvre groupée par sa première colonne de date, groupes ouverts, rows de groupe dessinées en titres de section. Le wrap par défaut de l'écran et un choix de l'utilisateur, « aucun » compris, l'emportent
- `lead` : la marque porte les initiales du premier `ref` vers `user` de la row, à défaut de sa valeur d'affichage
- `header` : le raccourci de la création est la touche `N` tapée hors d'un champ (Ctrl+N appartient au navigateur) ; le bouton montre `N`
- `floating` : la barre apparaît dès qu'une row est sélectionnée. Le raccourci d'une command est la première lettre de son label (langue courante) qu'aucune command précédente de la barre n'a prise, dans l'ordre du registry, `N` exclu quand l'écran a une création ; tapée hors d'un champ, elle lance la command ; le bouton montre sa lettre. `Échap` vide la sélection
- `inline` : un message nomme la région d'où sa command est partie (liste, détail, dialog) ; l'encart s'affiche dans cette région, un dialog refusé reste ouvert. Un message dont la région n'est pas à l'écran (saisie, dialog fermé, formulaire remonté après un create) va au toaster. La règle vaut pour toute forme de `feedback` : la forme dit comment une région montre ses messages, le toaster reçoit les autres
- `alert` (feedback) : un refus est une feuille modale suspendue sous la barre de sa région (ou sous le dialog d'où il vient, qui reste ouvert), fermée par OK (focus) ou Échap, jamais d'elle-même ; une confirmation va au toaster
- `alert` (dialog) : `Dialog` reçoit une icône dans toute forme, seul `alert` la dessine ; un dialog destructif (command `delete`) dessine l'avertissement en couleur `warning` ; la palette est un dialog et suit la forme
- `fill` : fond `accent-fill`, texte `text-on-accent` ; rows sélectionnées contiguës fusionnées en un bloc, une row de groupe le coupe ; ni case ni case « tout » : clic, Ctrl/Cmd, Maj, Espace, Ctrl/Cmd+A
- `segmented` : chaque segment a la largeur de son label plus une part égale de la place restante ; « … » seulement quand la place manque
- `searchable` : vaut pour toute liste de choix ouverte par un bouton (Menu, Select) ; le champ de recherche prend le focus à l'ouverture, flèches et Entrée sur les résultats. La Combobox cherche déjà dans tout look
- `bare` : sans cadre au repos, filet au survol, cadre d'accent au focus. Là où une maquette de `linen` dessine un champ cadré au repos (feuille de composants, formulaires), la maquette l'emporte
- `filters` est dessiné à trois endroits (barre de params, ligne de filtre du grid, pastilles) : chacun écrit sa forme une fois, dans son composant
- Formes ajoutées en reproduisant les maquettes (D49–D51) : `nav` `flat` (`linen` : nom de l'app en tête, groupes en labels discrets, compteurs, utilisateur en pied, sans barre d'état) et `source` (`aluminium` : nom de l'app et repli sur la ligne de la barre d'outils, utilisateur en pied, barre d'état gardée) ; partie `heading` (`bar` : `graphite`, `ceramic` · `title` : titre sur un sous-titre, `linen` · `toolbar` : titre sur un sous-titre, commands avec icône et label en bout, `aluminium`) ; partie `period` (`fields` · `presets` : Jour, Semaine, Mois, Trimestre, Année, Période, chaque preset du début de sa période à aujourd'hui, `aluminium`) ; partie `views` (`button` · `icon` : `linen` · `popup` : `aluminium`) ; `menu` `popup` (`aluminium` : coche à gauche) ; `tiles` `icons` (`aluminium`) ; `columns` `typed` (`aluminium` : ordre déclaré, colonnes dérivées et gardées cachées) ; `legend` `side` (`aluminium`) ; partie `ticks` (`value` · `number` : graduations en nombres simples, `linen`, `aluminium`) ; `refs` `chips` (`linen`)
- `ceramic` (D52, D54) : `heading` `tab` (aucune row d'en-tête : commands, inspecteur et création au bout de la rangée de chips, après Vues) ; `period` `range` (une chip des dates) ; `detail` `sheet` (carte latérale de 400 px à côté de la liste) ; `tiles` `inline` ; partie `meter` (`track` · `over` : nom et chiffres au-dessus d'une jauge linéaire, excédent en `negative`) ; `rail` avec barre d'app (nom de l'app, grand champ de recherche, réglages, avatar portant l'état du live), sans barre d'état ; `pages` avec totaux dans le pied, première et dernière page ; `contextual` avec la command principale pleine et un menu « plus » ; `chips` : une chip par colonne ref affichée et une chip par condition de la command principale ; `stacked` : champs courts deux par deux. Un groupe a son icône dans le registry (`GroupIcon`, `group_icons` dans la meta). La snackbar se pose au-dessus du pied de la liste, sans voile ; le FAB porte le label entier de la création
- Aucune row ne porte un seul contrôle : un outil ou une command seule rejoint la rangée voisine
- Largeur des colonnes : celle de son type ; au moins celle de son label posé sur `head-lines` lignes (token ; 0 = règle inactive, `graphite`, `linen`) et des valeurs de la page affichée ; la largeur libre va au sujet de la row (`Table.subject`, sinon la première colonne texte), jamais à une bande vide. Une table plus large que sa carte défile en largeur dans la carte, colonne des cases et colonnes de tête fixes. Une cellule coupée finit par « … », texte entier en infobulle
- Défilement : seules les rows défilent, dans la carte ; barre d'app, onglets, rangée de chips, en-tête de colonnes et pied restent ; filet sous l'en-tête seulement quand des rows passent dessous ; scrollbar fine au bord de la carte (tokens)
- Rows groupées : chevron dans la colonne des cases, label sous l'en-tête de sa colonne (tokens `group-inset`, `group-gap`, `group-indent`)
- Sous-titre d'un écran (feature de tout look, dessiné par `title` et `toolbar`) : liste = rows · premier total sommé dans son unité (`title`) ou rows · période (`toolbar`) ; dashboard = valeurs des params ; saisie = la semaine ou le jour. Compteur d'écran dans la nav : rows de l'écran pour la période affichée
- Dashboard : grille de 12 colonnes ; une rangée vient des spans du registry, la largeur d'une tuile dans sa rangée = son span × le poids de sa forme de graphique, un nombre donné par le look (`graphite` : 1 partout)
- `columns` : `declared` : colonnes de la view dans l'ordre déclaré · `reading` : colonnes ordonnées pour la lecture, déduites du registry : la personne (ref vers `user`) d'abord, le sujet de la row (`Table.subject`, déclaré par `kernel.Subject(col)`, par défaut le label) en gras, les autres refs, le texte libre atténué, puis drapeaux, dates, mesures, heures, la mesure principale en dernier en gras ; cachées par défaut : les colonnes que la table de l'écran n'a pas (dérivées par la view) et les colonnes gardées (validation, facture). Un menu Colonnes, montré seulement quand la forme cache des colonnes, rend le choix à l'utilisateur ; il est gardé dans l'état de l'écran et la saved view. `graphite`, `aluminium`, `ceramic` : `declared` ; `linen` : `reading`
- Les maquettes (`docs/looks/`) sont la cible de chaque look, écran par écran : tout ce qu'elles montrent est construit, comme forme, token ou feature de l'app pour tout look. Seuls les champs que l'app n'a pas restent dehors ; ses vraies données l'emportent
- La case de sélection du grid reste une case dans tout look ; `boolean` ne concerne que les champs
- Palette (Ctrl+K / Cmd+K, dans tout look) : écrans permis et commands de l'écran courant, depuis le registry ; au clavier et à la souris. `search` dit seulement ce qui l'ouvre à l'écran : rien, un champ, une icône

### Shell

Les parties sont les mêmes dans tout look ; leur forme vient du look. Dimensions données pour `graphite`.

- Navigation : groupes Temps, Facturation, Analyse, Données de base, Système ; écrans filtrés par permission. En `sidebar` : à gauche, 240 px, repliable à 48
- Barre du haut (40 px) : titre, commands de l'écran, recherche, à droite le menu utilisateur (langue, thème, look, déconnexion)
- Contenu : params et filtres (36 px), liste, totaux collants, barre d'état (24 px : rows, sélection, état du live ; en `pages`, le pied de pagination)
- Détail à droite (420 px, redimensionnable) : formulaire, onglets enfants, historique
- Palette : Ctrl+K / Cmd+K
- Routage : `/#/<screen>` ; état d'un écran (params, wrap) dans l'URL

### Écran générique

Un composant `ViewScreen` rend toute `Screen` :

- Params : un champ par param de la view, du type du param
- Grid virtualisé maison (hauteur de row fixe, fenêtre par `translateY`, pages de 200 par offset) ; tri, filtre par colonne, group avec agrégats et drill-down, totaux = le wrap ; colonnes FK affichées par leur lookup ; formats par suffixe
- Saved views : état (params, wrap, colonnes) dans `saved_view`
- Commands : bouton actif = action vraie sur toutes les rows sélectionnées ∧ permission ; inactif → tooltip avec les labels des conditions fausses ; input restant → dialog généré ; run → dialog de progress avec annulation
- Formulaire généré depuis les colonnes de la Table : FK → Combobox sur lookup ; enum → Select ; bool → Checkbox ; date, `_min`, `_tod`, range `_tod`, tableau `_min`, numérique, texte ; colonne vers `file` → upload et aperçu
- Rejection → Toast et marquage des rows, avec les labels des conditions

### Dashboard

Une tuile est une view enveloppée, dessinée. Un dashboard est un écran qui a des tuiles. Aucun endpoint, aucune query de plus.

- Déclaration : `Screen.Tiles` ; une tuile = view + params + wrap + forme. Le premier `group` du wrap est l'axe, le second la série ; sans second group, chaque agrégat est une série
- Formes : `number` (un agrégat, sans group), `bar` (verticale, `horizontal`, groupée, `stacked`), `line` (axe de temps), `donut` (cinq parts au plus, le reste regroupé), `progress` (deux agrégats par row : réalisé, cible), `heatmap` (un agrégat par jour, une année), `table` (les rows du wrap)
- Les tuiles `number` qui se suivent se partagent une rangée à parts égales, sur toute la largeur, à toute largeur d'écran ; une tuile seule prend la rangée
- Les params de l'écran (`Defaults`, barre de params) vont à chaque tuile dont la view a un param du même nom ; `Tile.params` les précise
- Une tuile dont la view n'est pas permise au principal n'existe pas pour lui : le registry servi est déjà filtré. Permission, reach et live s'appliquent sans rien ajouter
- Clic sur une tuile : l'écran `link` s'ouvre avec les params et le filtre de la tuile ; clic sur une marque : le même, filtré sur sa valeur d'axe
- Une requête par tuile : le wrap rend déjà les agrégats. Les tuiles par défaut sont bornées par la période de l'écran
- Dashboard personnel : l'état d'un écran à tuiles (params + tuiles) se sauve en `saved_view`, comme l'état d'un grid. Créer un dashboard = `saved_view.create` : faisable par un utilisateur ou par un agent via MCP, sans autre primitive. L'éditeur de tuiles dans l'UI n'est pas construit
- `sor check` refuse une tuile dont la view, une colonne de group ou d'agrégat n'existe pas, ou dont le titre n'a pas de label fr

Graphiques (`ui/src/chart/`) : SVG fait main, `d3-scale` et `d3-shape` pour les échelles et les tracés. Couleurs par tokens (`--chart-1` à `--chart-6`, clair et sombre), formats des axes et infobulles par le `format` de la colonne, légende, infobulle, focus clavier sur les marques, titre accessible.

Dashboard par défaut (groupe Analyse), tuiles selon les permissions :

| Tuile | Forme | View |
|---|---|---|
| À valider | number | `activity_team`, filtre par l'action `validatable`, count |
| Invoices en cours, montant | number | `invoice`, filtre `is_draft` |
| Exports en échec | number | `connection_delivery` |
| Heures faites / dues par semaine | bar groupée | `timesheet_day`, `$self`, date par semaine |
| Heures par genre de tâche | donut | `activity_grid`, group `kind` |
| Heures par jour | heatmap | `timesheet_day`, `$self`, année en cours |
| Prestations par mois, réalisé / facturé | bar groupée | `revenue`, date par mois |
| Non facturé par project, top 10 | bar horizontale | `profitability`, group `project_id` |
| Estimé / consommé par folder, top 10 | progress | `folder_budget` |
| Marge par project, top 10 | bar horizontale | `profitability_cost` |

Views ajoutées pour ces tuiles : `revenue(date_from, date_to)` (lignes de prestation et de frais avec leur date ; anchor none, permission invoice) et `folder_budget` (folders avec estimé : estimé, consommé ; anchor none, permission any).

Temps serveur par tuile sur 600k activities (une mesure) : 3 à 250 ms ; les plus lourdes agrègent `activity_p` sur l'année (« à valider » 234 ms, « marge par project » 246 ms). Le wrap ne trie pas sur un rapport de deux colonnes : « estimé / consommé » est trié par temps consommé.

### Cache client

Un seul module (`ui/src/app/cache.svelte.ts`) ; toute lecture de view y passe (grid, lookups, saisie, tuiles).

- Clé : identité effective + view + params + wrap. Valeur : les rows et l'instant de lecture
- À l'affichage : le résultat en cache d'abord, puis la relecture en arrière-plan
- Frais sans relecture : une entrée lue pendant que le stream du live est connecté sans interruption, et dont aucun root n'a reçu de clé depuis. Les roots d'une view viennent du registry
- Une clé du live sur un root : les entrées affichées se relisent, les autres sont jetées. Reconnexion du stream : tout est périmé
- Après sa propre command : les entrées des roots de `changed` se relisent tout de suite
- Persistance : `sessionStorage` (survit au rafraîchissement, meurt avec l'onglet), avec `me`, `meta` et les labels : au rechargement le shell et l'écran s'affichent depuis le cache, puis tout se revalide
- Vidé à la déconnexion, sur un 401, quand l'identité change, quand `meta.version` change. Taille bornée, éviction des entrées les plus anciennes ; un quota dépassé désactive la persistance, pas le cache
- Repères de mesure : `data-ready` = données affichées (du cache ou du serveur) ; `data-fresh` = confirmées par le serveur
- `history` lit le journal, pas la table dont elle rend l'historique : l'appelant passe le root concerné au cache
- Mesuré (seed de démo) : retour sur un écran déjà visité 25 ms, sans requête ; rechargement de la page → shell et écran affichés en 130 ms (p95)

### Calendrier (écran de saisie)

Le calendrier est l'écran où l'on saisit ses heures ; il remplace la grille de saisie. Écran `calendar`, premier du groupe Temps, écran d'accueil. Cible de chaque look : `docs/looks/calendar.pdf` et `docs/looks/screens/cal-*`.

- Vues : semaine (défaut) et mois. Pas de vue jour (elle servira au mobile). La semaine montre 7 jours ; le week-end est masqué, étroit ou replié selon le look
- En-tête de jour : date, fait / dû, férié, verrou, état de validation du jour. Pied ou marge : total de la semaine / dû, solde, heures par project, activities à valider
- Une activity = un bloc à son heure et sa durée : tâche, heure, « project / folder ». Validée et à valider se distinguent ; un bloc refusé montre son refus. Activities qui se chevauchent : côte à côte. Ligne de l'heure courante
- Personnes : soi par défaut ; le reach permet d'en superposer plusieurs, une couleur chacune. On crée et modifie pour une seule personne, celle choisie
- Créer : glisser sur des créneaux, ou cliquer un créneau ; le bloc s'ouvre en édition sur place. Déplacer : glisser le bloc (pas de 15 min, d'un jour à l'autre) ; redimensionner : glisser son bord bas. Chaque geste est une command `update`, refusée comme toute command
- Édition d'un bloc : début, durée, fin, folder, task, durée facturée (si la task est « parfois »), description. Saisie : durée `1.5`, `1:30`, `90m` ; début `8`, `830`, `8:30`, défaut = fin de l'activity précédente du jour ; folder par sous-chaînes de « project / folder » ; task parmi celles permises dans le folder
- Clavier : flèches = curseur de créneau (30 min, jour) ou bloc suivant ; taper un chiffre sur un créneau ouvre un bloc avec ce début ; Entrée = ouvrir / sauver ; Tab / Maj+Tab entre champs ; Échap = annuler ; Ctrl+D = dupliquer (même heure le jour suivant libre) ; Ctrl+Suppr = supprimer ; Alt+← / → = semaine ; `T` = aujourd'hui
- Détail d'un bloc (clic) : le popover ou le panneau du look, avec frais (upload du ticket, montant pré-rempli par l'OCR en live), classes d'heures, historique
- Sauvegarde : create puis update des champs changés ; indicateur par bloc (en cours, sauvé, refusé + conditions)
- Jours verrouillés ou fériés : pas de création ni de déplacement dedans ; un bloc validé ne se déplace pas
- Absences : une activity d'une task de kind autre que `service` qui couvre tout le dû du jour est une journée d'absence ; des journées consécutives (même task, project, personne) forment une barre continue (rangée « Journée » en semaine, première ligne en mois)
- Une seule action principale par écran, dessinée par la forme `primary` du look (`ds/Primary.svelte`) ; la carte d'un bloc reste ancrée à son bloc au défilement ; une liste enfant dans une carte cède la largeur de ses colonnes texte jusqu'à leur label avant de défiler
- Précisé en construisant : un clic sur un créneau crée une heure ; un férié bloque création et déplacement seulement s'il ne laisse aucun temps dû (une veille de fête en laisse) ; un week-end masqué ou replié s'affiche quand il porte des activities ; une activity sans validation requise est pleine, sans coche ; l'édition « sur place » est la carte du look ouverte à côté du bloc ; Ctrl+D enregistre la copie sur le prochain jour libre et ouvert ; un bloc facturé est en lecture seule
- Formes du calendrier : `calNav`, `calPane`, `dayHead`, `calBlock`, `weekend`, `calMonth`, `nowLine`, `calCard`, `calLegend`, `hours`, `holiday` (valeurs par look dans `ds/looks/*.ts`)
- Le calendrier est un composant du design system (`ds/`), il lit les formes de son look (panneau latéral, marge, en-tête de jour, bloc) ; l'écran compose ce composant et ne lit aucune forme

Repères de mesure : `data-ready` sur la racine de l'écran quand ses données sont affichées ; `data-saved="<n>"` sur un bloc à chaque confirmation. B1 et B3 valent pour le calendrier.

### Labels

- Labels du registry : `labels/<lang>.json`, servis par le serveur, clés plates : `t.<table>`, `c.<colonne>`, `c.<table>.<colonne>`, `v.<view>`, `cmd.<command>`, `cond.<condition>`, `permission.<permission>`, `e.<enum>.<valeur>`, `s.<écran>`, `g.<groupe>`, `constraint.<nom>`
- Labels du shell et des composants : `ui/src/labels/<lang>.json`, clés `ui.<clé>`, dans le bundle
- Français par défaut ; langue = `user.lang` ; nombres et dates par `Intl` (`de-CH` pour les nombres)
- Les labels des éléments créés par l'admin sont leurs colonnes (`name`, `label`)

## 21. Seed

- `seed/seed.sql` embarqué, en SQL ensembliste (`generate_series`, `setseed`), paramétré par settings ; `sor seed demo` : 20 users, ~40k activities ; `sor seed perf` : 200 users, 600k activities ; déterministe, relatif à aujourd'hui ; vide les tables du domaine avant de charger
- Arbre de responsables ; groupes admin, manager (validation, scope_tree), finance (invoice, invoice_state, cost, scope_all), collaborateur (activity, expense), agents, services
- ~300 accounts, ~1500 projects, ~6000 folders (20 % avec estimé), ~30 tasks, classes Nuit / Samedi / Dimanche et férié, fériés, work_periods, cost_rates
- Activities sur 3 ans, 97 % en semaine, 3 % soir, nuit ou week-end ; frais sur ~5 % ; les mois anciens facturés (valeurs figées prises dans `activity_p`), années passées verrouillées
- Accounts `A0001…` et projects `P00001…` (external_id) avec des noms provisoires ; le faux serveur de comptabilité sert les mêmes external_id avec leurs vrais noms, plus quelques accounts et projects en plus : le premier pull renomme et importe
- Sujets de démo : `admin`, `manager`, `finance`, `user`

## 22. Déploiement

`compose.yaml` : `db` (postgres:18, volume sur `/var/lib/postgresql`, mémoire et workers parallèles : 4 par gather), `s3` (SeaweedFS, `weed server -s3`), `idp` (mock-oauth2-server, `deploy/idp.json`), `acct` (`fakeacct`), `app` (`sor up`), `obs` (`grafana/otel-lgtm`, §26). Ports : app 8080, idp 8090, s3 8333, acct 8070, obs 3000.

Image de l'app : build UI (node) → build Go → debian slim + tesseract (fra, deu, eng) + typst + pgschema.

Faux serveur de comptabilité : `GET /accounts?since=`, `GET /projects?since=`, `POST /invoices` (dédup par `Idempotency-Key`), `GET /invoices`, `POST /admin/fail {on}`, `POST /admin/accounts`.

## 23. Budgets de performance

Fixés avant toute mesure, depuis ce qu'un utilisateur perçoit comme immédiat. Seed perf, stack locale, p95 côté navigateur sauf mention.

| # | Scénario | Budget |
|---|---|---|
| B1 | clic → calendrier affiché | 100 ms |
| B2 | clic → écran générique affiché (première page) | 120 ms |
| B3 | frappe → activity sauvée et confirmée | 50 ms |
| B4 | validation de 100 activities → confirmé, liste à jour | 250 ms |
| B5 | soldes, équipe de 10 | 150 ms |
| B6 | soldes, 200 users, tout l'historique | 500 ms |
| B7 | rentabilité, 12 mois, tous les projects | 400 ms |
| B8 | rentabilité, tout l'historique | 900 ms |
| B9 | grid activities, 1 mois, tous les users, page de 100 | 120 ms |
| B10 | run de facturation, 1 mois, tous les projects : premier progress / fin | 300 ms / 5 s |
| B11 | impression → PDF affiché | 1.5 s |
| B12 | commit → autre session à jour (live) | 300 ms |
| S1 | allers-retours DB : view / command / command qui enfile des jobs | ≤ 2 / ≤ 4 / ≤ 5 |
| S2 | serveur : command activity (p95) | 15 ms |
| S3 | serveur : `timesheet` / page de grid (p95) | 5 ms / 30 ms |

Un budget dépassé = défaut de conception : retour à la spec.

## 24. Rejeu des cas

« À éprouver » de SLICE :

| Cas | Réponse du design |
|---|---|
| Activity écrite pendant qu'une période se verrouille | activity `under company` (`for share`), period_lock child de company (`for update`) : l'une attend l'autre, puis lit la projection à jour → `not_locked` fausse → Rejection |
| Activity écrite pendant qu'une invoice la fige | l'effet de `mark_invoiced` locke les activities par id ; il attend l'écriture en cours et fige la row à jour ; l'écriture suivante lit `not_invoiced` fausse |
| Tarif modifié après coup | `rate` et `amount` calculés pour le non facturé, `frozen_*` pour le facturé |
| Répartition par classe et « à valider » calculés | `activity_p`, `activity_class`, `day_profile` ; rien de stocké |
| Soldes en view, reports et fériés | `balance` |
| Refus avec les conditions fausses, UI et MCP | Rejection = conditions + row ; même corps en HTTP et en `structuredContent` |
| Query anchorée sans `@reach` refusée au build ; hors reach → `not_found` | `sor check --static` dans `go generate` et le Dockerfile ; étapes 3 et 6 du pipeline |
| Run annulé : rien n'est écrit | une transaction, rollback |
| Comptabilité en panne | `delivery` + job avec retry + `Idempotency-Key` ; `delivery.retry` |
| Même PDF à chaque régénération | timestamp de création pris dans la donnée, polices embarquées, blob par hash |

Écrans, commands et views de SLICE : §17 à §19 les couvrent un à un.

CASES (le model doit y tenir, sans les construire) :

- C5, O2, S3 : stock = projection d'un root ; l'effet locke les rows de stock ; `Ensure("stock.not_oversold")` refuse avec la row
- O5, R1, S8 : conditions temporelles par `sor_now()` ; O5 = job `After` → command
- O7 : même root, la seconde lit l'action fausse
- S6 : contrainte unique → `constraint`
- F5 : clôture = table child d'un root supérieur, invoices et paiements `under` ce root
- A1, A3, S1 : reach nommés ; A2, C3 : views séparées ; A4, A5 : intersection ou droits propres
- L1 à L4 : clés d'invalidation ; L3 = view sans anchor avec permission
- S7 : idempotence d'une command rejouée hors ligne, ouvert dans MODEL

## 25. Hors slice

Présents dans MODEL, non construits ici ; leur point d'ancrage :

- Effacement d'une personne : command sur les colonnes `personal`
- Extensions WASM : un dossier `ext/<x>/` de même forme (domain, views, screens), installé et retiré d'un bloc (D60)
- Webhooks entrants : route par connection → command
- Multi-tenant : un pool par database

## 26. Observabilité

Rien n'est écrit par opération : le kernel s'observe à ses points d'entrée, et tout se nomme depuis le registry.

- Traces OpenTelemetry : un span par requête HTTP (`otelhttp`), par command (`Kernel.Call`), par lecture de view, par job (River) et par appel MCP ; nom du span = clé du registry (`command activity.update`, `view activity_grid`, `job archive`) ; attributs communs : `sor.call`, `sor.principal`, `sor.for`, `sor.name`, `sor.rt` (allers-retours Postgres). Postgres par `otelpgx` (une span par query, nommée par sa query sqlc ; stats du pool)
- `call` = trace id : une invocation qui reçoit un `traceparent` prend son trace id comme `call`, sinon le kernel en génère un ; chaque `event` porte donc le trace id de l'invocation qui l'a écrit. Un job a son propre `call` et sa propre trace, liée à celle de l'invocation qui l'a enfilé (span link) ; les roots d'un run partagent le `call` du run
- Métriques (histogrammes et compteurs, attribut `sor.name` = clé du registry, cardinalité bornée par le registry) : `sor.command.duration`, `sor.view.duration`, `sor.job.duration`, `sor.refusal` (attributs `command`, `kind` : permission, not_found, rejection ; `condition` : chaque condition fausse), `sor.live.keys`, `sor.archive.rows`
- Logs : `log/slog` reste l'API ; chaque ligne porte `trace_id` et `call` ; export OTLP par le pont `otelslog` (SDK logs de Go stable depuis v1.47)
- Navigateur : le SPA pose `traceparent` sur ses requêtes (même origine) ; les repères `data-ready` et `data-saved` deviennent des mesures envoyées au serveur (`POST /api/telemetry`, OTLP relayé) : B1–B4, B9, B11 sont mesurés chez chaque utilisateur
- Budgets : la table §23 est une donnée du registry, `r.Budget(id, ms, histogram, keys…)` déclaré par le sujet qui possède les clés (l'aggregate pour ses commands et views, l'écran pour `screen` et `saved`), exportée en gauge `sor.budget` ; une mesure navigateur va du dernier geste au repère (`screen <id>` : l'écran devient `data-fresh` ; `saved <id>` : `data-saved` change ; `command <name>` : tous les écrans redeviennent frais) ; chaque budget devient un objectif (p95 sur 1 h) calculé depuis les histogrammes ; un dépassement s'affiche dans l'écran Système et dans le backend
- Écrans Système (groupe Système, permission `system`) : appels lents, refus par condition, jobs en échec, budgets, et « trace d'un appel » (ses spans, ses events, ses lignes de log, ses conditions fausses). Ce sont des views du kernel déclarées après les sujets : une annotation `@source <trace|traces|metrics|logs> <query>` dans `queries.sql` fait lire Tempo, Prometheus ou Loki par le proxy Grafana de `$OBS_URL`, rows typées en SQL, wrap comme toute view, aucun code par view ; une view sans roots n'est jamais fraîche dans le cache client ; elles passent donc par MCP : un agent lit la trace de ses propres appels
- L'historique d'une row ouvre la trace de l'appel qui l'a changée ; une trace montre les rows qu'elle a changées
- Contrat : `Col.link` (une colonne qui ouvre un écran avec sa valeur), la colonne `call` dans `history`, `POST /api/telemetry`, `r.Link`, `r.Budget`
- Backend local : un container `obs` (`grafana/otel-lgtm` : collector OTLP, Tempo, Prometheus, Loki, Grafana) dans `compose.yaml`, port 3000 ; le kernel exporte en OTLP vers lui ; sans `OTEL_EXPORTER_OTLP_ENDPOINT`, rien n'est exporté et l'app tourne pareil
- Replay de session (second lot) : rrweb dans le SPA ; les colonnes `personal` du schema et tous les champs de saisie sont masqués dans le navigateur ; un enregistrement est stocké en morceaux par la primitive `file` ; le `call` de chaque command y est noté, l'écran « trace d'un appel » ouvre le replay à cet instant

