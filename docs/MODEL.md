# Model

Description canonique et unique du model, du framework et du stack. MODEL([CASES](./CASES.md)) = implémentation.

Cible : n'importe quelle web app ; optimisé pour les systems of record : données métier stockées puis analysées, workflows, views et fields custom, extensions.

## Règle de changement

1. Un problème trouvé = le model est faux quelque part. Pas de patch, pas de couche en plus
2. Repenser le concept fautif jusqu'à ce que le cas disparaisse
3. Réécrire ce document en entier là où le concept vit
4. Évaluer les conséquences de premier et de second ordre sur chaque section
5. Revérifier la cohérence interne : chaque règle écrite une seule fois, aucune section ne contredit une autre
6. Rejouer tous les cas de [CASES.md](./CASES.md) ; un cas qui demande une exception = retour à 2
7. Noter le changement dans le journal en bas

## 1. Données

- Une database Postgres 18 par tenant
- Le SQL des sujets (`x.sql`, un par aggregate) = source of truth de la structure ; migrations par diff déclaratif (pgschema), vérifiées par squawk
- Les tables sont la vérité ; une row change par une command
- Stocké : les inputs, ce qu'un humain, un système ou le temps a décidé ou observé. Calculé : tout le reste, dans la projection
- Tampon : ce qu'une décision pose sur une row (qui, quand, les valeurs observées à cet instant), en colonnes posées par sa seule command et remises à vide par la seule command déclarée qui l'annule ; valider et facturer en posent un. Une valeur que la projection d'un root lit pour décider vit sur la row de ce root
- Table `append_only` : update et delete refusés par la DB ; pour les registres (paiements, mouvements de stock, deliveries)
- La DB porte les invariants structurels : FK, unique, CHECK sur une row, NOT NULL, exclusion
- Custom field : colonne typée dans la table `<table>_x`, en 1:1 avec sa table
- Colonne `personal` : déclarée dans le schema, avec la personne qu'elle concerne

## 2. Root et projection

- Root : la row autour de laquelle une projection se calcule et qu'une command lock
- Table child : ses rows appartiennent à un root par une FK ; ses commands lockent ce root et lisent ses conditions
- Root `under` un autre root : ses commands tiennent le root supérieur en `for share` ; une command sur le root supérieur (`for update`) les exclut toutes. Ce qui gouverne un ensemble de roots (verrou de période, clôture) est une table child du root supérieur
- Graphe des roots : trois sortes d'arêtes, chacune sans cycle ; un cycle = une frontière fausse
  - Child → root : un arbre ; les invariants d'un root se vérifient dans sa transaction, sous son lock
  - `under` : seule cohérence atomique entre roots ; une règle sur un ensemble de roots (verrou, clôture, budget) vit sur le root supérieur
  - Référence : la projection d'un root lit les faits d'un root en amont, jamais en aval ; une décision en aval qui contraint l'amont pose un tampon sur la row amont (« facturée » sur l'activité, écrit par la facturation) ; une lecture d'un autre root passe par ce qu'il publie : sa projection, les colonnes qu'elle reprend telles quelles, ses views et fonctions, ou sa table quand il n'a pas de projection écrite
  - Écriture croisée : un tampon déclaré, ou une row ajoutée à un registre `append_only` d'un autre root (outbox `delivery`)
  - Une règle qui demande deux roots indépendants cohérents au même instant : ils sont un seul root, ou la règle vit sur un root supérieur commun ; sinon la cohérence est différée, par une reaction
- Projection : une SQL view par table root, une row par root ; colonnes de la table + valeurs calculées (montants, quantités restantes, retard)
- Condition : colonne booléenne nommée de la projection (`not_shipped`, `under_limit`)
- Action : nom + ensemble de conditions, déclarée dans le registry ; vraie = AND de ses conditions
- Table root sans projection écrite : projection = la table ; `editable` et `deletable` sans condition
- Le temps entre par `sor_now()` : l'instant de la transaction, fixé pour toute la request, épinglable (test, replay)

## 3. Access

- Principal : identité authentifiée par un IdP OIDC externe (passkeys ; client credentials pour agents et services) ; humain, agent ou service
- Permission : nommée (`validation`, `invoice`, `master_data`…), accordée à un groupe ; chaque command et chaque view déclare la permission qu'elle demande ; rien n'est ouvert par défaut, « tout principal » se déclare
- Reach : les rows reliées au principal par des données (lui-même, management, membership) ; c'est une projection ; un principal a plusieurs reach nommés
- Chaque view et command déclare son anchor (une colonne et un reach) ou aucun
- `@reach` est résolu une fois par request ; une query anchorée sans `@reach` échoue au build
- Hors reach → `not_found`
- Données sensibles : table ou view séparée, permission séparée
- Agent pour un humain : permissions et reach = intersection des deux ; l'event enregistre les deux

## 4. View et command

- View : SQL statique dans `queries.sql`, compilé par sqlc ; params + `@reach`
- Le kernel enveloppe une view avec filtre, tri, group, agrégat et page, sur ses colonnes de sortie ; `@reach` reste dans la view
- List, grid, pivot, dashboard, saved view = une view enveloppée ; une saved view est une row (view + params)
- Liste de travail = une view filtrée par une action (« ce sur quoi je peux faire X ») ; ses conditions ne sont écrites que dans la projection
- Command : action avant (`When`) + effet SQL + action après (`Ensure`) ; les deux actions sont lues dans la projection, dans la transaction
- `Ensure` porte sur les roots touchés de sa table (`quantité restante ≥ 0` est une condition du stock)
- L'effet est du SQL statique ; chaque statement écrit ses events (§6)
- Toute table a create (`Ensure editable`), update (`When` et `Ensure editable`) et delete (`When deletable`), dérivés du schema

```go
r.Command("order.cancel", kernel.When("cancellable"), kernel.Effect("OrderCancel"))
r.Command("order.ship",   kernel.When("shippable"), kernel.Ensure("order_line.not_overshipped"), kernel.Effect("OrderShip"))
```

## 5. Exécution

Même ordre pour humain, agent, reaction et job :

1. principal → permission → reach
2. transaction (pgx v5)
3. lock : roots `under` en `for share`, puis roots en `for update`, ordre (table, id) stable
4. lecture de la projection pour ces ids
5. root absent ou hors reach → `not_found` ; ids où `When` est fausse → Rejection, avec les conditions fausses et la row de projection
6. effet ; un effet qui change d'autres roots les lock lui-même, par id
7. relecture de la projection des roots touchés : hors reach → `not_found` ; `Ensure` fausse → Rejection ; rollback
8. jobs insérés dans la transaction
9. commit
10. live

## 6. Event log

- Une table, partitionnée par semaine : command, principal, pour qui, table et id de la row, son root, colonnes changées (avant, après)
- Une row par row changée, écrite par le statement d'effet lui-même (`returning old, new`) : l'effet et son event sont indissociables
- Historique d'une row, audit, debug des agents
- Semaines chaudes dans Postgres ; semaines plus vieilles exportées en Parquet dans l'object storage, partition droppée ; rétention par tenant
- Effacement d'une personne : command qui anonymise ses colonnes `personal` dans les tables, l'event log et les fichiers Parquet concernés (réécrits) ; son id entre dans la liste d'effacement du control plane, rejouée à chaque restore de backup

## 7. Asynchrone

- Job : command différée (`After`, `Every`), dans River, inséré dans la transaction
- Reaction : command, ou row insérée dans une table → job ; sous le principal déclaré du job, à défaut celui de la command ; inséré au commit, unique par invocation ; at-least-once
- Run : command sur un set de roots, exécutée en job dans une transaction, un savepoint par root ; progress live ; cancel = rollback ; undo = une autre command

## 8. Fichiers

- File : blob content-addressed (hash) dans l'object storage du tenant (S3, ou disque on-prem) + row `file` (hash, taille, type, nom)
- Une row métier référence un file par FK ; le file est atteignable si une row qui le référence est dans le reach
- Upload : URL signée courte, hash signé → blob ; puis command qui attache le file à une row
- Download : view sur la row → URL signée courte
- Traitement (scan, miniature, OCR, extraction) : reaction sur l'attachement → job → files ou rows liés au file source
- Généré (PDF, export) : job ; view + template Typst → file attaché par command ; même input = même hash
- Blob sans référence : supprimé par un job de GC

## 9. Systèmes externes

- Connection : une row par système externe (endpoint, config) ; son secret dans le vault, référencé par nom ; son propre principal
- Sortant (email, eBill, API, SFTP) : la command écrit une row `delivery` dans sa transaction ; un job l'envoie, idempotency key = delivery id, retry avec backoff ; résultat ou échec = row liée ; relance par command
- Entrant push (webhook) : un endpoint par connection, signature vérifiée → command ; dédup par id externe
- Entrant pull : job `Every` par connection, curseur stocké en row ; chaque item → command ; dédup par id externe

## 10. Live

- Un flux live par session (long-poll avec curseur)
- Event commité → Postgres `NOTIFY` → chaque instance → ses streams
- Dependency key = (table root, id) ; une command invalide les roots des rows qu'elle a changées
- Le stream porte les clés, filtrées par le reach de la session ; le client relance ses views touchées ; le serveur ne garde aucun état d'abonnement
- Les roots dont dépend une view sont dérivés du plan de sa query
- Projection dépendant du temps : expose son prochain changement ; le client la relance à cette heure

## 11. Surfaces

- Le registry est une donnée : manifest sqlc (queries, params, commentaires) + catalog Postgres (types, FK) + déclarations Go des sujets
- Un registry de views et commands → HTTP JSON + live (Huma, OpenAPI), MCP (Go SDK officiel), CLI `sor`, client TypeScript ; tous dérivés, sans code par opération
- UI : SPA Svelte 5 + TypeScript ; un écran = views live + commands
- Bouton actif = action ∧ reach ∧ permission ; inactif, il nomme ses conditions fausses
- Écrans génériques (list, form, grid, pivot, run) rendus depuis le registry ; écrans denses écrits à la main ; grid et planning maison, virtualisés
- Chaque écran expose son arbre de views et commands, avec ids stables, lisible par un agent via MCP

## 12. Extensions

- Une extension = un dossier `ext/<x>/` de même forme que l'application : schema `ext_x`, son propre principal, même pipeline
- Elle ajoute tables, colonnes `_x`, conditions sur les actions existantes, actions, commands, views, reactions
- Workflow custom = colonnes + conditions + commands
- Désinstaller = retirer ses ajouts
- Runtime : WASM sur wazero

## 13. Stack et layout

```
kernel/       stores (Postgres, S3) et pipeline : command, view, access, event, job, live, file
platform/     ce que l'application déclare sur les tables du kernel (connection, delivery, file, run, saved_view) : permissions, views, pull, connectors branchés
domain/       x.sql + x.go par aggregate : tables, projection, conditions, actions, commands, ses views, jobs
views/        une view par fichier, quand sa row n'est la row d'aucun aggregate
screens/      un fichier par écran
services/     fonctions simples appelées par le domaine : render, ocr, mail, notify
connectors/   un dossier par système externe : traduction et particularités de son API, aucun job
ext/<x>/      extension : même forme, installée et retirée d'un bloc ; runtime WASM
test/         tests Go par l'API publique ; cases/<sujet>.sql
gen/          manifest sqlc, OpenAPI
ui/           shell SPA, composants génériques
cmd/sor/      le binaire `sor` : serveur, migration, checks, documentation, client
```

- Pas de module : la structure est le graphe des roots (§2), vérifié par `sor check` ; dépendances à sens unique `kernel ← platform ← domain ← screens`, `services` appelés par le domaine, `connectors` par le platform ; ordre des schemas calculé (kernel, platform, domain, views)
- `sor docs` : site de documentation généré depuis le registry
- Layout construit, règle par règle : [SPEC.md](./SPEC.md) §3

- Go 1.27, net/http, pgx v5 ; un pool pgx par tenant, ouvert à la demande
- Tenant = database (ce POC : une seule database)
- Observability : OpenTelemetry (traces, métriques), slog, rrweb pour le session replay ; export OTLP
- Packaging : un binaire statique (UI et migrations embarquées) ; image OCI
- DX : `go generate` + build en secondes ; la CLI `sor` est l'interface des agents

## Ouvert

- Live : coût de relance des views qui agrègent beaucoup de roots ; diff serveur si la relance client ne suffit plus
- Projection : coût par root, et pour les runs sur beaucoup de roots
- Custom fields en colonnes `_x` : à valider en pratique ; repli jsonb validé
- Extensions : WASM, ou Go compilé par tenant
- Idempotence d'une command rejouée par un client hors ligne (CASES S7)
- Migration : le diff déclaratif (pgschema) a échoué en place sur des views empilées (les projections), ne renomme pas (un renommage = suppression puis création, données perdues) et n'applique pas les commentaires des colonnes de views ; piste : recréer views et fonctions, sans données, à chaque migration, ne laisser au diff que les tables, et déclarer les renommages
- Frontières : `sor check` ne lit ni le corps d'une fonction SQL ni les colonnes d'une lecture de row entière ; le graphe des roots lit les noms du SQL par mots
- Archive : l'historique d'un root sur 10 ans ouvre un fichier par semaine ; il manque un index root → périodes
- Clôture : les soldes se reportent depuis la première activity ; un solde clôturé serait un input (une décision), pas une valeur dérivée ([PERF.md](./PERF.md))

## Journal

- 2026-11-23 : guards SQL dans les commands → colonnes d'action dans la projection, `When` + effet, lock des roots
  - 1er ordre : plus de dry-run ; Rejection = row de projection ; boutons sans query ; write skew supprimé par le lock du root ; inputs validés contre la projection
  - 2e ordre : trigger « couvert » supprimé, devient `editable` ; tout commitment référence un root ; dependency key du live = (projection, root id) ; `@now` en paramètre ; runs lockent dans un ordre stable
- 2026-11-23 : commitments partout = event sourcing généralisé, anti-pattern connu (Greg Young). Remplacé par : tables = vérité, changées par commands, on stocke les inputs, append_only pour les registres ; cible élargie à toute web app
  - 1er ordre : cycles, effacement, données de référence redeviennent des updates ; event log = historique
  - 2e ordre : action = AND de conditions nommées ; Rejection = conditions fausses ; extensions ajoutent des conditions ; CRUD par défaut ; view enveloppable → saved views ; workflow custom = colonnes + conditions + commands ; live keyé par table root
- 2026-11-23 : effacement, fichiers, systèmes externes
  - 1er ordre : effacement = command qui anonymise les colonnes `personal` + liste d'effacement rejouée au restore ; crypto-shredding écarté (statut légal incertain, gestion des clés ; l'event log se corrige directement) ; file = blob content-addressed + row ; document généré = file ; connection, outbox `delivery`, webhook, pull à curseur
  - 2e ordre : colonnes `personal` déclarées dans le schema ; GC des blobs par références ; secrets dans le vault ; integrations dans le même pipeline
- 2026-11-23 : event log archivé
  - 1er ordre : colonnes changées seulement ; partitions mensuelles ; vieux mois en Parquet dans l'object storage
  - 2e ordre : l'effacement réécrit les Parquet concernés ; l'historique ancien se lit dans les archives
- 2026-11-23 : réécriture complète ; stack et layout déplacés de VISION vers ce document ; event log en section propre ; arbre d'écran pour les agents précisé
- 2026-11-25 : spec du POC ([SPEC.md](./SPEC.md), [DECISIONS.md](./DECISIONS.md)) ; le model est faux sur six points, repensés
  - Lock entre roots : une row insérée (verrou de période) est un fantôme pour le lock de row → tables child et roots `under` (`for share` / `for update`)
    - 1er ordre : ordre de lock global ; la clé de live d'une row child est son root
    - 2e ordre : verrou et clôture sont des tables child d'un root supérieur
  - Validation des inputs : pas d'état avant pour un create, et un update peut déplacer une row vers un état interdit → `When` avant + `Ensure` après, plus de langage d'expressions
    - 1er ordre : le reach est aussi vérifié après l'effet
    - 2e ordre : CRUD dérivé du schema avec ces deux actions
  - `@now` : une SQL view n'a pas de paramètre → `sor_now()`
  - Colonne d'action : le kernel ne peut pas la décomposer pour nommer les conditions fausses → action déclarée dans le registry
  - Event : écrit par le statement d'effet (`returning old, new`), une row par row changée
  - Live et surfaces : diff serveur → clés d'invalidation et relance client ; code généré → registry donnée, types pris dans Postgres
  - Reaction : event → command devient command → job inséré au commit ; reach nommés ; donnée sensible en table séparée
- 2026-11-25 : revue du code contre le model ([DECISIONS.md](./DECISIONS.md) D34 à D39)
  - Valeurs figées : essai de les sortir en rows de la décision (lignes de facture), retiré après mesure ; nommé à la place le concept de tampon
    - 1er ordre : le prédicat « non facturée » reste sur une relation ; la projection d'un module ne lit pas un module en aval
  - Capability ouverte par défaut → explicite ; liste de travail = view filtrée par une action ; reaction sur insertion
- 2026-12-07 : graphe des roots écrit comme principe (§2) : child, `under` et référence, sans cycle ; l'aval lit l'amont, l'amont reçoit un tampon
  - 1er ordre : une règle entre roots prend une des quatre formes : lecture amont, gouvernance par `under`, tampon posé par l'aval, reaction
  - 2e ordre : le graphe est vérifiable depuis le registry et peut être dessiné
- 2026-12-08 : plus de modules ([DECISIONS.md](./DECISIONS.md) D60) : un fichier par sujet (`domain/`, `views/`, `screens/`, `platform/`), `services/` en fonctions simples, `connectors/` en traduction sans job ; frontières vérifiées par aggregate ; `sor docs`
  - 1er ordre : les flux métier (OCR, rendu, export) se déclarent dans le domaine ; transports et sync génériques dans le platform
  - 2e ordre : une extension a la forme de l'application ; l'ordre des schemas vient du graphe
  - Construit (D60) : lecture croisée précisée par colonne publiée ; tampon remis à vide par une command déclarée ; ajout à un registre d'un autre root permis

- 2026-12-08 : capability et `fn` → permission ([DECISIONS.md](./DECISIONS.md) D61) : un seul mot, celui que tout le monde comprend, pour le droit nommé accordé à un groupe
