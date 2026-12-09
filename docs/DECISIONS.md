# Décisions

Journal des choix ouverts tranchés pour ce POC. Chaque entrée : la décision, ce qu'elle remplace, ses conséquences de 1er et de 2e ordre. Les changements du model sont aussi dans le journal de [MODEL.md](./MODEL.md).

Une entrée n'est pas réécrite : celle qu'une autre remplace porte une ligne « Remplacé par ». Vocabulaire des entrées anciennes : avant D61, capability, `fn` et `@needs` désignent la permission ; avant D60, un module est un dossier du layout d'alors (D57), remplacé par un fichier par sujet.

## Model

### D1. Le temps entre par `sor_now()`

- Décision : une fonction SQL, l'instant de la transaction, épinglable par le setting `sor.now` (test, replay)
- Remplace : le paramètre `@now`. Une SQL view n'a pas de paramètre ; `@now` aurait demandé un second mécanisme pour les projections
- 1er ordre : un seul mécanisme pour projections, views et effets ; fixé pour toute la request sans code ; Go ne lit jamais l'horloge
- 2e ordre : une condition temporelle est une colonne ordinaire de la projection ; un test de délai épingle `sor.now`

### D2. Tables child et roots `under`

- Décision : une table est root ou child d'un root (ses commands lockent le parent). Un root peut être `under` un autre : ses commands tiennent le root supérieur en `for share`, une command sur le root supérieur les exclut toutes
- Cas : écriture d'une activity pendant qu'un `period_lock` se pose. Sans row commune, la transaction qui lit « pas de verrou » peut commiter après le verrou (le verrou inséré est un fantôme pour elle)
- Appliqué : `period_lock` est child de `company` (`for update`) ; `activity` est `under company` (`for share`) ; `expense` est child de `activity`
- Écarté : `SERIALIZABLE` (ne garantit pas l'ordre temps réel et impose des retries) ; lock de table (bloqué par autovacuum, toxique pour les transactions longues) ; advisory lock (un root qui n'est pas une row) ; lock de toutes les rows `user` (fantôme sur un user créé pendant le verrou)
- 1er ordre : deux modes de lock, dérivés des déclarations de tables ; ordre global : roots `under` puis (table, id)
- 2e ordre : la clé de live d'une row child est son root ; les conditions d'une row child sont celles de son root ; une clôture de période (CASES F5) suit le même schéma

### D3. Command = `When` + effet + `Ensure`

- Décision : l'action `When` tient sur l'état avant l'effet, l'action `Ensure` sur l'état après ; les deux lues dans la projection
- Remplace : « inputs validés contre la projection » (`@qty <= remaining_qty`), qui demandait un langage d'expressions
- Cas : déplacer une activity dans une période verrouillée ; créer une activity (aucun état avant) ; facturer une invoice dont la dernière activity vient de partir
- 1er ordre : create = `Ensure(editable)`, update = `When` + `Ensure`, delete = `When(deletable)` ; une Rejection après l'effet porte la row de projection (CASES S3 : la quantité restante est dans la row)
- 2e ordre : le reach se vérifie aussi sur l'état après (on ne déplace pas une row hors de son reach) ; aucune validation en Go

### D4. L'effet écrit ses events

- Décision : le kernel exécute chaque statement d'effet dans `with eff as (<dml> returning old, new) insert into event …` (PG18)
- Remplace : un diff avant / après en Go, ou des triggers d'audit
- 1er ordre : un event par row réellement changée, rows child comprises, en un statement ; impossible à oublier ; aucun trigger, aucun setting de session
- 2e ordre : la liste retournée sert de réponse, de clés de live, de roots à relire et de déclencheur des deliveries ; un statement d'effet est un DML simple

### D5. Une action est un ensemble de conditions dans le registry

- Décision : la projection porte les conditions ; l'action (nom + conditions) est déclarée ; le kernel et l'UI calculent le AND
- Remplace : une colonne d'action écrite dans la view, que le kernel aurait dû décomposer pour nommer les conditions fausses
- 1er ordre : Rejection et tooltip d'un bouton inactif nomment les conditions sans parser de SQL
- 2e ordre : une extension ajoute une condition à une action par une déclaration

### D6. Live = clés d'invalidation, le client relance

- Décision : le stream SSE porte (table root, ids) au commit, via `NOTIFY` ; le client relance ses views touchées
- Remplace : views relancées et diff poussé par le serveur
- 1er ordre : serveur sans état d'abonnement ; un seul chemin pour une ou plusieurs instances ; reconnexion = tout relancer
- 2e ordre : les roots d'une view sont dérivés du plan de sa query ; le filtrage par reach se fait sur les anchors portés par la clé
- Remplacé par D56 pour le transport : un long-poll avec curseur au lieu du stream SSE ; clés d'invalidation et relance par le client restent

### D7. Le registry est une donnée

- Décision : manifest sqlc + catalog Postgres + déclarations Go ; aucune génération de Go ; HTTP, OpenAPI, MCP, CLI et UI générique lisent le même registry
- Remplace : du code généré par surface
- Constat : sqlc type mal les expressions de views (`any`, `sum(numeric)` en bigint) ; Postgres (`PREPARE`) est exact
- 1er ordre : sqlc sert à compiler le SQL, nommer les params et porter les commentaires ; les types viennent de Postgres ; les effets s'exécutent par nom, leur lien avec les commands est vérifié par `sor check`
- 2e ordre : `gen/` ne contient que deux JSON ; le client TypeScript vient d'OpenAPI

### D8. Reach nommés

- Décision : un principal a plusieurs reach nommés (`self`, `team`, `user`) ; un anchor = colonne + nom de reach
- Cas : valider concerne les autres (`team`) ; saisir concerne soi et son scope (`user`) ; une saved view n'appartient qu'à soi (`self`)
- 1er ordre : le module d'accès rend les reach en une query ; l'agent pour un humain = intersection nom par nom
- 2e ordre : CASES (entrepôt, comptes, entreprise) = d'autres noms, même mécanisme

### D9. Donnée sensible = table ou view à part

- Décision : le prix de revient horaire vit dans `cost_rate` (user, date d'effet), pas dans `work_period` ; coûts et marges dans `activity_cost` et `profitability_cost`
- Écart avec SLICE : `work_period` ne porte plus le prix de revient
- 1er ordre : la capability se pose sur une table et une view entières, jamais sur une colonne
- 2e ordre : un changement de coût ne crée pas de work_period

## Domaine

### D10. Classes d'heures en créneaux exclusifs

- `hour_class_slot (day_type, span_tod)` avec contrainte d'exclusion ; `day_type` 1..7 = jour ISO, 8 = férié journée entière
- 1er ordre : une minute appartient à une classe au plus, par construction ; pas de priorité entre classes
- 2e ordre : « à valider » par classe = un test de chevauchement sans sous-requête ; la répartition n'est calculée que pour les activities qui touchent un créneau

### D11. Folder : valeurs propres, estimé sur son total

- Le tarif d'un folder est sa colonne (pas d'héritage dans l'arbre) ; estimé dépassé = total du folder > estimé
- 1er ordre : toutes les activities non validées d'un folder dépassé sont à valider

### D12. Valeurs figées = colonnes de l'activity et de l'expense

- `frozen_*` et `invoice_id` posés à la facturation, effacés au retour en cours ; la projection lit `coalesce(figé, calculé)`
- Confirmé après l'essai de D34 : ce sont des tampons, comme `validated_by`
- 1er ordre : un changement de tarif suit sur le non facturé, rien ne bouge sur le facturé

### D13. `period_lock` ne gate que la saisie

- create, update, delete d'activity et d'expense ; valider et facturer restent possibles dans une période verrouillée

### D14. Une activity validée ne se modifie plus

- `editable` et `deletable` incluent `not_validated` ; `unvalidate` la rouvre

### D15. OCR : suggestion stockée

- `ocr_amount` = ce que le système a observé ; `amount` rempli par l'OCR seulement s'il est vide

### D16. `accounting_export` = view sur `delivery`

- L'export d'une invoice est une `delivery` ; « créé ou exporté » se calcule depuis ses `delivery_result`
- 1er ordre : une seule outbox pour tout sortant ; une invoice exportée ne revient pas en cours (`not_exported`)

### D17. Run = une transaction, un savepoint par root

- Annuler = rollback : rien n'est écrit ; un root refusé est noté et le run continue ; le progress s'écrit hors de la transaction

## Stack

### D18. Session navigateur par cookie

- Le serveur fait le flow authorization code + PKCE et pose le JWT en cookie HttpOnly ; agents et CLI envoient un bearer ; un seul chemin de vérification
- 1er ordre : `EventSource` natif, pas de token dans le JavaScript
- Remplacé en partie par D56 : le live est un long-poll (`fetch`), plus un `EventSource` ; le cookie reste

### D19. Upload direct signé avec checksum

- Le navigateur envoie au storage par URL signée ; le sha256 signé fait vérifier le contenu par le storage ; l'enregistrement de la row `file` ne fait qu'un `HEAD`

### D20. UI : Svelte 5 + bits-ui + tokens CSS

- bits-ui : primitives headless natives Svelte 5 (Combobox, Select, DatePicker, Dialog, Popover, Menu, Tabs, Tooltip) ; style par nos tokens ; grid et toast maison
- Écarté : web components Fluent (ni combobox, ni date picker, ni grid) ; bibliothèques à Tailwind

### D21. MCP : un tool par view et par command

- Liste filtrée par capability ; mêmes schemas que HTTP

### D22. Hors slice

- Archive Parquet, effacement, extensions WASM, webhooks, multi-tenant, OpenTelemetry, session replay : voir SPEC §25
- Remplacé en partie : archive Parquet construite (D58), OpenTelemetry construite (D59) ; le reste est hors slice (SPEC §25, §26)

### D24. Formulation des projections, validée avant le code

Expérience sur Postgres 18, 600k activities, avant d'écrire le domaine. Une projection sert la lecture d'une row et l'agrégat de masse avec la même définition si elle respecte deux règles :

- Élagable : `left join` sur clé unique ou `left join … on true` vers une view d'une row ; le planner retire ce que la query n'utilise pas (`sum(duration)` par la view = la table seule)
- Parallel-safe : aucune sous-requête corrélée dans une colonne. Mesuré : rentabilité sur tout l'historique 2.5 s avec `exists` et sous-requêtes scalaires, 0.6 s avec joins sur clé, containment de multirange et une fonction SQL `parallel safe`
- 1er ordre : verrous de période lus comme multiranges ; classes d'heures par une fonction appelée seulement quand la durée touche un créneau ; `counted_min` entier
- 2e ordre : `plan_cache_mode = force_custom_plan` (le plan générique d'une view paramétrée est 4× plus lent et sans parallélisme)
- Remplacé par D29 pour les plans : plus de `force_custom_plan` global ; les deux règles de formulation restent

### D25. Pagination par id

- Constat : sauter 5000 rows par `offset` à travers la projection coûte 250 ms, les joins s'exécutent pour les rows sautées
- Décision : la colonne `id` d'une view est l'identité de sa row ; le kernel pagine sur les ids (seules les colonnes du tri et du filtre sont calculées), puis lit les rows de la page
- 1er ordre : une page profonde coûte comme la première ; règle générale du wrap, aucune view n'est traitée à part
- Forme SQL remplacée par D30 (lecture par tableau d'ids) ; le principe reste

### D26. Lock d'autres roots : un statement à part

- Constat : en READ COMMITTED, un statement qui locke des rows et calcule depuis la projection lit les valeurs d'avant l'attente du lock
- Décision : l'effet commence par un `select … for update` par id ; les statements suivants ont un snapshot postérieur. `mark_invoiced` : lock, rattachement, puis gel des valeurs lues dans la projection
- 1er ordre : le check sur les colonnes figées devient `frozen ⇒ invoice_id`
- Remplacé par D35 : le statement de lock rend `@locked`, le tampon s'écrit en un statement

### D27. Jobs : un aller-retour de plus

- Constat : l'insertion transactionnelle de River (`InsertManyTx`) est un aller-retour à elle seule ; elle ne se met pas dans le batch de commit
- Décision : ≤ 4 allers-retours pour une command, ≤ 5 pour une command qui enfile des jobs
- Écarté : écrire dans les tables de River par notre propre SQL (couplage à son schema interne) ; une outbox maison que River viderait (deux files)
- 1er ordre : le chemin chaud (saisie) n'a pas de reaction et reste à 4

### D28. `Under` sans FK = singleton

- `Under(root)` tient toutes les rows du root supérieur ; exact pour `company`. La forme générale par FK (CASES F5 : invoices sous leur période) est du model, hors slice

### D29. Plans : views avec leurs valeurs, commands préparées, joins dans l'ordre écrit

- Constat (modules réels, 600k activities) : planifier une view sur `activity_p` (16 relations) coûte 6 à 120 ms ; avec `force_custom_plan` (D24) chaque request le repaie, plus que l'exécution
- Décision : remplace le réglage global de D24
  - une view est un statement non nommé : planifiée à chaque exécution avec ses valeurs
  - les statements d'une command sont préparés : leur forme (lookup par ids) ne dépend pas des valeurs
  - `join_collapse_limit = 1`, `from_collapse_limit = 1` : l'ordre des joins est celui du SQL (root, puis lookups) ; la recherche d'ordre, qui fait le coût de planification, disparaît
- 1er ordre : l'auteur d'une projection écrit ses joins dans l'ordre d'exécution ; les plans sont déterministes
- 2e ordre : les réglages dont le model dépend sont posés sur la database par `sor migrate`, pas par l'environnement

Suite, mesurée après application :

- Préparer ne suffit pas : en mode `auto` Postgres replanifiait les statements d'une command à chaque appel. Une command commence par `set local plan_cache_mode = force_generic_plan` (même aller-retour) : 256 appels, 2 planifications ; `activity.update` p95 7 ms
- Avec l'ordre écrit, une view de plusieurs relations placée en `join` interne est planifiée en bloc et calculée en entier (160 à 730 ms au lieu de 0.2). Règle : une projection se lit par ses clés (`= any(array(…))` ou `left join`) ; une view de prédicat porte sur une seule relation. La pagination (D30) et la relecture des roots suivent déjà cette forme
- Planification après changement : 1 à 5 ms sur toutes les views

### D30. Pagination par id : lecture par tableau d'ids

- Constat : `k join (<view>) using (id)` est planifié sans `k` (view calculée en entier, 170 ms) ; `where id = any(array(select id from k))` pousse le filtre dans la view (12 ms)
- Décision : D25 garde son principe, sa forme SQL change

### D31. Une invoice prend les activities facturables

- Constat : le project interne (absences, vacances) recevait une invoice à 0 de 400 lignes à chaque run
- Décision : une activity dont la task n'est « jamais » facturée n'est candidate d'aucune invoice
- 1er ordre : `invoice_p`, les candidats du run et les effets de `mark_invoiced` partagent ce prédicat, écrit une fois

### D32. `self` est le reach du kernel

- Constat : intersection agent ∩ humain sur `self` = vide ({agent} ∩ {humain})
- Décision : `self` n'est pas une donnée du module d'accès ; c'est l'identité effective, posée par le kernel
- 1er ordre : un agent qui agit pour un humain voit ses rows anchorées `self` (saved views, runs)

### D33. Écho du live : le client retient, le serveur nomme

- Première idée, retirée : un id d'invocation choisi par le client (en-tête). Il servait aussi de clé de corrélation interne ; un id réutilisé mêlait deux invocations
- Décision : l'id est toujours celui du serveur ; tant qu'une de ses commands est en vol, le client retient les clés du live, puis écarte celles de son `call`
- 1er ordre : un mécanisme de moins, aucun en-tête ; un job a son propre id, donc le progress d'un run arrive à celui qui l'a lancé

## Revue du code contre le model

Une relecture indépendante du code (2026-11-25) a confirmé le cœur : un seul chemin de command pour humain, agent, job et run ; un seul wrap ; aucun nom du domaine dans le kernel. Elle a montré des coutures là où un concept avait été ajouté sans être décidé. Décisions :

### D34. Lignes de facture : essayé, retiré

- Idée (suggérée par la revue) : sortir `invoice_id` et `frozen_*` de l'activity vers des tables `invoice_line` / `invoice_expense`, pour que l'activity ne porte que des inputs
- Construit, mesuré, retiré le même jour :
  - « non facturée » n'était plus une colonne : le prédicat devenait une anti-jointure sur deux relations ; `invoice_p` d'un draft passait à ~100 ms par invoice, la liste de 25 ms à 1.2 s, le run de facturation s'arrêtait à 648 invoices sur 1 122
  - la projection de l'activity (module time) lisait une table du module billing : dépendance entre modules inversée
  - plus de code, pas moins
- Ce que ça apprend au model : une valeur que la projection d'un root doit lire pour décider appartient à la row de ce root. Une décision pose son **tampon** sur la row (colonnes gardées, écrites par sa seule command) : `validated_by` pour valider, `invoice_id` et les valeurs observées pour facturer. C'est ce que disait SLICE (« stocké : validée par, validée le ; facture »)

### D35. Le statement de lock rend `@locked`

- Les ids rendus par le `select … for update` d'un effet sont le param `@locked` des statements suivants : ils n'agissent que sur ce qui est locké. Une row apparue entre-temps reste hors de l'effet (elle sera candidate la prochaine fois)
- 1er ordre : le tampon de facturation s'écrit en un statement sur les rows lockées ; le check redevient `(invoice_id is null) = (frozen_amount is null)` ; remplace le rattachement en deux temps de D26

### D36. Rien n'est ouvert par défaut

- Constat : une table sans `Read` était lisible par tout principal authentifié
- Décision : `Read`, `Write` et `@needs` sont obligatoires ; `any` se dit, comme `@anchor none`
- 1er ordre : le registry servi à un principal (`/api/meta`, MCP) passe par un seul filtre de capability

### D37. Liste de travail = view + filtre par action

- Constat : la view « à valider » réécrivait en SQL les conditions de l'action `validatable`
- Décision : le wrap filtre par action ; les conditions vivent dans la projection et la déclaration, nulle part ailleurs
- 1er ordre : toute liste « ce sur quoi je peux faire X » s'obtient sans query

### D38. Une seule définition, un seul mécanisme

- `activity_class` lit `activity_p` au lieu d'en réécrire les formules
- La reaction sur insertion (`OnInsert`) remplace le cas `delivery` écrit dans le pipeline ; le chemin d'une delivery (`path`) est une donnée, pas une convention
- Un seul résolveur de reach ; `owner_id` = identité effective pour `run` comme pour `saved_view`
- `Me` et `Meta` sont dans OpenAPI : le contrat TypeScript est généré, plus recopié ; `ids` est un champ de la command ; l'icône d'un écran est déclarée avec lui, l'UI ne connaît aucun nom du domaine hors de l'écran de saisie
- Supprimé : options, hooks et branches que seuls les tests utilisaient

### D40. Une delivery porte un contenu quelconque

- Constat : `payload jsonb` câblait le JSON ; le cas réel est un fichier de type CSV déposé chez la comptabilité
- Décision : `content_type` + `body` ; l'effet de `invoice.export` construit le CSV en SQL, dans la transaction de la command
- Hors slice : un contenu binaire ou volumineux (PDF par SFTP) = une delivery qui référence un `file`
- Remplacé par D60 pour le format : l'effet livre les rows de `invoice_line` en JSON ; le connector du kind de la connection en fait le CSV à l'envoi (`r.Out`)

### D41. Migration des views : point ouvert

- Constat : pgschema 2.0 a échoué trois fois à migrer en place un changement de view ou de fonction dont d'autres views dépendent (ordre de ses instructions) ; une base neuve s'applique sans erreur
- Piste, non construite : views et fonctions ne contiennent pas de données ; `sor migrate` les recrée toutes et ne laisse à l'outil que le diff des tables

## Dashboard et cache client (demandés après la revue)

### D42. Dashboard = écran à tuiles, tuile = view enveloppée dessinée

- Décision : `Screen.Tiles` ; une tuile = view + params + wrap + forme. Le wrap gagne le group d'une date par période
- 1er ordre : aucun endpoint ni query par tuile ; capability, reach et live sont ceux des views ; une tuile non permise n'existe pas pour le principal
- 2e ordre : un dashboard personnel est l'état d'un écran à tuiles sauvé en `saved_view` : aucune table, aucune command de plus, et un agent en crée un par MCP
- Écarté : tables `dashboard` / `dashboard_tile` (une seconde façon de sauver l'état d'un écran) ; un type d'écran à part avec son propre format
- Graphiques en SVG fait main avec `d3-scale` et `d3-shape` : 17 à 22 KB contre 65 à 270 KB pour les bibliothèques mesurées, thème clair / sombre par nos variables CSS, et aucune ne couvrait toutes les formes
- Non construit : l'éditeur de tuiles dans l'UI

### D43. Cache client des views, invalidé par le live

- Constat : chaque navigation recréait l'écran et attendait le serveur ; rien ne survivait à un rafraîchissement
- Décision : un module unique par lequel passe toute lecture de view ; résultat en cache affiché d'abord, relu ensuite ; persistance en `sessionStorage`
- Ce qui le rend simple : le registry donne les roots de chaque view et le live donne les roots changés ; une entrée dont aucun root n'a bougé pendant que le stream était connecté est fraîche sans requête
- Limites choisies : `sessionStorage` plutôt qu'un stockage durable (des données sensibles ne restent pas sur le poste après fermeture de l'onglet) ; vidé à la déconnexion, au changement d'identité et de version du registry
- Aucun cache côté serveur : la vérité reste unique
- 2e ordre, trouvé en construisant : le hub du live laissait tomber une clé quand un stream prenait du retard, sans le dire. Avec un cache qui croit ses entrées fraîches, c'est une donnée fausse affichée. Règle : un stream qui manque une clé est fermé, le client se reconnecte et revalide tout

## Looks (demandé après la livraison)

### D44. Look = valeurs + forme, un objet typé par look

- Constat : les couleurs passaient déjà par des tokens, mais ~120 valeurs visuelles étaient écrites dans les composants, et la hauteur de row du grid existait deux fois (token CSS et constante du code)
- Décision : un look est un objet typé, un fichier : les valeurs des tokens (clair, sombre), une forme nommée par partie, un jeu d'icônes. Un composant lit des tokens et des formes, jamais le nom du look. Quatre looks : `graphite`, `aluminium`, `ceramic`, `linen`
- Pourquoi la forme : ce qui distingue un style est l'anatomie de ses parties (rail ou sidebar, label flottant, snackbar, pagination), pas ses couleurs. Un look fait de valeurs seules donne la même app recolorée
- Pourquoi un objet typé plutôt que des blocs CSS par attribut : le compilateur exige de chaque look tous les tokens et une forme permise par partie ; les formes et les tailles lues par du code n'ont pas à être relues depuis le CSS
- 1er ordre : toute valeur visuelle d'un composant est un token ; chaque partie dont l'anatomie diffère a ses formes, écrites une fois dans son composant ; `graphite`, validé, garde ses valeurs et son rendu
- 2e ordre : un écran généré depuis le registry existe dans tous les looks sans rien écrire ; un écran fait main ne compose que les composants du design system, donc suit aussi. Un look de plus, ou la charte d'un client = un fichier
- 2e ordre : ce qu'un look demandait et qui vaut pour tous devient une feature de l'app : palette Ctrl+K, action principale d'un écran, pagination comme forme de liste
- Chaque look garde sa densité (24 à 52 px par row) : comprimer un look pour montrer plus de rows lui retire son caractère ; qui veut du dense choisit `graphite`
- Polices et icônes : un look embarque les siennes quand leur licence le permet (Inter, Roboto ; Fluent, Tabler, Material Symbols, Lucide). La police et les icônes système d'une plateforme ne s'embarquent pas : `aluminium` demande la police du poste, exact sur un Mac, proche ailleurs
- Écarté : un look de verre translucide (un navigateur donne un flou, pas une réfraction ; un grid de données blanc ne donne rien à voir à travers) ; un composant qui se ramifie sur le nom du look ; du code par look dans un écran
- Trouvé en construisant, non corrigé : après un clic sur une row, le focus est sur l'élément de la row ; quand elle sort de la fenêtre virtuelle il tombe sur `body` et le clavier ne pilote plus le grid. Le smoke test lit le mois courant, vide dès que le mois change après le seed
- Le focus perdu est corrigé à sa cause en D47

### D45. Formes de `linen` précisées en construisant

- Constat : la branche `wip/craft` a dû choisir là où la SPEC ne disait rien : raccourci de la création et des commands flottantes, message sans région à l'écran, portée de `searchable`, forme répartie sur plusieurs composants, détails des maquettes hors de la table des formes
- Décision : `N` hors d'un champ pour créer ; pour une command flottante, la première lettre libre de son label dans l'ordre du registry ; un message va à sa région si elle est à l'écran, sinon au toaster, pour toute forme de `feedback` ; `searchable` couvre Menu et Select ; une forme dessinée à plusieurs endroits est écrite une fois par endroit ; la table des formes est fermée, le reste des maquettes n'est pas construit (SPEC §20 Looks)
- Pourquoi : Ctrl+N est pris par le navigateur ; une lettre tirée du label se lit sur le bouton et ne demande rien au registry ; le toaster est le seul endroit toujours à l'écran ; un Select et un Menu sont la même partie pour l'utilisateur ; la table a été validée par le PM, les maquettes inventent des détails
- 1er ordre : aucun champ ajouté au registry, aucun cas particulier par écran
- 2e ordre : la lettre d'une command change avec la langue ; elle se lit toujours sur le bouton
- Écarté : un raccourci déclaré par command dans le registry (une donnée de plus pour un seul look) ; les chiffres 1–9 (ne se lisent pas dans le label)
- Remplacé en partie par D49 : la table des formes n'est plus fermée, les maquettes sont la cible entière
- Construit : `linen` sur `main` (75152b8..4e3c9fd), `graphite` identique au pixel. Précisé en construisant : `N` exclu des lettres du floating quand l'écran a une création ; un dialog est une région, refusé il reste ouvert ; total en 15 px (20 px de la maquette ne tient pas dans une colonne de durée) ; texte atténué `#6b6b6b` pour tenir 4.5:1 sur un badge
- Trouvé, non corrigé : popover plafonné à 360 px, « Se déconnecter » demande un défilement dans le menu utilisateur `searchable` ; saisie : barre de semaine décalée de 12 px par rapport au titre ; drawer : onglets décalés d'environ 20 px par rapport au titre

### D46. `aluminium` : inspecteur, sélection pleine, feuille d'alerte

- Constat : la SPEC décrivait `drawer` « par-dessus le contenu » alors que le détail est déjà une colonne à côté de la liste dans `graphite` et `linen` ; `inspector` n'en différait donc pas par la place
- Décision : `inspector` se distingue par sa vie : une colonne de la fenêtre, basculée par un bouton, toujours présente, qui suit la sélection ; `drawer` s'ouvre par une row et se ferme. En `feedback: alert`, seuls les refus sont une feuille modale ; une confirmation ne bloque pas une fenêtre et va au toaster. `fill` peint avec `accent-fill` : `selection` reste une teinte, que la saisie utilise
- Pourquoi : ce sont les conventions d'une app de bureau ; une feuille modale pour un succès interromprait le travail
- Écarté : accent `#0a84ff` de la maquette en sombre (blanc dessus à 3.65:1)
- Construit : `aluminium` sur `main` (bee7ae7..26c61a1), `graphite` identique au pixel, `linen` changé seulement par les trois défauts corrigés (menu à la hauteur de la fenêtre, barre de semaine de la saisie et onglets du drawer alignés sur leur titre, par tokens)
- Trouvé, non corrigé : `aluminium` sombre, fond du dashboard plus clair que ses cartes ; titre du détail « #id » avant le chargement de son label ; `linen` : flèche de la barre de semaine 9 px à droite du titre

### D47. `ceramic` : rail, barre contextuelle, pages, snackbar

- Constat : la SPEC plaçait la barre contextuelle sur l'en-tête de la liste et ne disait pas comment le rail, la page et le clavier vivent ensemble
- Décision : la barre contextuelle remplace titre et commands de l'en-tête de l'écran, recherche et menu utilisateur restent (sinon le menu disparaît à chaque sélection) ; une destination du rail est un groupe, ses écrans sont des onglets au-dessus de l'écran ; la page suit la row active, le live garde la page ; `N` appartient à l'action principale, pas à sa forme ; en `snackbar` tout message va au toaster
- 2e ordre : le focus du clavier perdu après un clic (D44) est corrigé à sa cause pour tout look : un élément d'une row qui prend le focus le rend au grid, sans changer le rendu
- Écarté : le pied de pagination à la place de la barre d'état (une liste enfant du détail a aussi des pages)
- Construit : `ceramic` sur `main` (99d457a..237aef5), `graphite` identique au pixel, `linen` et `aluminium` changés seulement par les défauts corrigés (cartes du dashboard `aluminium` sombre au-dessus du fond, flèche de la barre de semaine `linen`, titre du détail jamais « #id »)
- Trouvé, non corrigé : `graphite` : la case d'une row est 6 px à gauche de celle de l'en-tête (laissé, `graphite` ne change pas) ; champ de recherche `ceramic` de 320 px (720 dans la maquette) ; saisie : cellule « Fin » décalée de 1 px

### D48. Revue des looks dans l'app

- Constat : revue de `aluminium`, `ceramic`, `linen` contre les maquettes et la table des formes : aucune forme fausse ; valeurs fausses : icône du dialog de suppression `aluminium`, titre, barre contextuelle, boutons de dialog et rail `ceramic`, marque de tête et bouton de création `linen`
- Décision : corrigées par des valeurs de tokens (`fs-title`, `h-contextual`, `bw-dialog-action`, `fw-nav-current`, `w-lead`, `fs-lead`, `h-primary`, `r-primary`, `w-ring`), un dialog destructif dit par la command ; segments à la largeur de leur label ; épaisseur du donut lue par le code depuis le look
- Construit : `b293cf6..beee00c`, `graphite` identique au pixel
- Trouvé : le dashboard posait trois tuiles nombre dans une grille de quatre colonnes, une case restait vide dans tout look. Décidé par le PM sur un avant / après : les tuiles nombre qui se suivent se partagent la rangée ; `graphite` change là, et seulement là
- Trouvé : « remplies : · Contient… » dans la snackbar. Le « : » du label `ui.rejected` est juste en `graphite`, où les conditions suivent en liste ; c'est la snackbar qui les joint sur une ligne, elle les joint sans le « : »
- Trouvé, non corrigé : `linen`, la ligne Total est à 10 px du bord de la liste

### D49. Les maquettes sont la cible entière

- Constat : la table des formes avait été déclarée fermée (D45) et tout ce que les maquettes montraient hors d'elle n'était pas construit ; les looks construits ne ressemblaient pas aux maquettes validées par le PM
- Décision (PM) : chaque look reproduit ses maquettes, écran par écran ; un écart devient une forme, un token ou une feature pour tout look. Remplace la règle de table fermée de D45 et les listes « non construit » de D45–D48
- Écarté : choisir dans les maquettes ce qui mérite d'être construit

### D50. Ordre de lecture des colonnes, formes des graphiques

- Constat : la maquette de `linen` montre une autre liste de colonnes, dans un autre ordre, et des graphiques dessinés autrement ; une déclaration par écran changerait `graphite`, et la SPEC interdisait toute forme aux graphiques
- Décision : partie `columns` (`declared`, `reading`), l'ordre de lecture étant déduit du registry, sans rien déclarer par écran ; les graphiques ont des formes (légende en ligne ou en liste, cible en barre ou en ligne en escalier, ordre des couleurs en tokens)
- 1er ordre : `graphite` garde ses colonnes et ses graphiques ; `linen` suit sa maquette
- Écarté : une liste de colonnes par écran et par look (une donnée par cas)
- Construit : `4d1db98`. Le label d'une activity est sa description, du texte libre : le registry gagne `Table.subject` (ce dont parle une row, par défaut le label ; `activity` : la task) et `Tile.Target`. Cacher aussi les colonnes dérivées est ce qui fait tenir la liste. En `properties`, une heure suivie d'une durée est une seule propriété « Horaire » ; dupliquer depuis le détail est générique (formulaire de création prérempli)
- Trouvé, non corrigé : `gen/openapi.json` régénéré depuis la stack perd ~120 descriptions de colonnes, les deux champs sont ajoutés à la main ; `linen`, dashboard : barres 3/4 et donut 1/4, semaine courante en encre, graduations, légende à côté du titre, progress en encre, pas construits ; drawer ouvert, la liste défile en largeur

### D51. `aluminium` et `linen` reproduisent leurs maquettes

- Construit : `de83c48..1304d7e`, formes et parties listées en SPEC §20 Looks ; `graphite` identique au pixel. Une maquette dit 4 presets de période, une autre 3 : une seule liste de six partout
- Gardé tel que l'app l'a : largeurs de colonnes par type, deux boutons précédent / suivant dans la saisie, heatmap sur sa propre rangée (le registry lui donne la rangée entière)
- Trouvé, non corrigé : labels de groupe de la nav `aluminium` à ~2.9:1 (valeur de la maquette) ; graduations `linen` 0/20/40/60 au lieu de 0/25/50 ; une légende sur la ligne du titre peut chevaucher un titre long dans une tuile étroite ; en `aluminium` le texte libre est atténué aussi dans la saisie

### D52. `ceramic` reproduit ses maquettes

- Construit : `07f7607..e181d01`, formes en SPEC §20 Looks ; registry : l'icône d'un groupe (`GroupIcon`) ; `graphite` identique au pixel. Les deux maquettes disent la période autrement (trois chips au dashboard, une chip de dates à la liste) : une chip de dates partout
- Gardé tel que l'app l'a : pas d'aide, pas d'export, pas de vue de refus derrière « Détails », largeurs de colonnes par type, champs de 56 px
- Trouvé, non corrigé : la rangée de chips passe sur deux lignes feuille ouverte ; icône courante du rail pas remplie ; écart et piste du donut ; cellule « Fin » décalée de 1 px ; `gen/openapi.json` complété à la main (D50)

### D53. Noms des looks

- Décision (PM) : `graphite` (ex-dense), `aluminium` (ex-mac), `ceramic` (ex-material), `linen` (ex-craft) ; le label est le même nom propre en fr, de, en. Construit : `8da2354`, rendu inchangé
- 2e ordre : un poste qui avait gardé un ancien nom reçoit le look par défaut. Les maquettes (`docs/looks/`) gardent leurs préfixes de fichier

### D54. Finitions de `ceramic` (retour du PM)

- Constat (PM, captures annotées) : une row entière pour une icône, des en-têtes coupés, des rows groupées décalées de leur en-tête, une command seule sur sa row et une bande blanche au milieu de Facturation, un défilement de page plutôt que de carte, des cases lourdes
- Décision : règles de mise en page pour tout look (SPEC §20 Looks : aucune row pour un seul contrôle, largeur des colonnes, défilement dans la carte, rows groupées), réglées par tokens pour que `graphite` reste identique ; cases M3 exactes en `ceramic` (icône `box-checked` par jeu). Les formes d'un écran sont lues de façon réactive : changer de look sans recharger laissait des restes de l'ancien
- Construit : `a4139a6` et suite ; `graphite` identique au pixel sur 56 scènes
- Trouvé, non corrigé : labels de groupe de Rentabilité coupés (la table défile déjà en largeur) ; `aluminium` : colonnes de tête d'une row sélectionnée transparentes au défilement en largeur ; rangée de chips sur deux lignes feuille ouverte à 1280 ; la scrollbar du dashboard décale le bord des tuiles de 8 px

### D55. Le calendrier remplace la saisie

- Constat (PM) : saisir ses heures se fait le plus naturellement dans un calendrier ; une grille de saisie à côté d'un calendrier fait double emploi
- Décision : l'écran de saisie devient le calendrier (SPEC §20 Calendrier) : semaine et mois, création et édition sur place, glisser pour déplacer et redimensionner, toute la saisie au clavier de l'ancienne grille gardée. Pas de vue jour avant une version mobile. Chaque look suit sa maquette (`docs/looks/calendar.pdf`)
- Pourquoi la saisie clavier est gardée : la grille saisissait une journée sans souris (B3) ; un calendrier à la souris seule serait plus lent pour qui saisit chaque jour
- 2e ordre : le calendrier est un composant du design system qui lit des formes (comme le grid) ; l'écran reste fait main et n'en lit aucune
- Écarté : garder la grille comme vue de liste du calendrier (l'écran Activités montre déjà les activities en liste)
- Construit : `a5a3758..feabf1c` ; B1 65 ms (30 ms au retour), B3 37–45 ms ; smoke vert. Abandonné de l'ancienne grille : vue jour, colonne montant
- Trouvé, non corrigé : le stream live ne passe pas par le tunnel du PM (corrigé par D56) ; `ceramic` montre « Créer » deux fois ; la carte défile avec la grille ; la légende coupe les labels longs ; des vacances sur plusieurs jours restent des blocs, pas une barre

### D56. Le live en long-poll avec curseur

- Constat : un reverse proxy qui met en tampon les réponses en streaming (le tunnel du PM le fait, aucun header n'y change rien) ne laisse passer aucune clé SSE avant la fin de la réponse
- Décision : `GET /api/live?after=<cursor>` rend `{cursor, keys, reset}` dès qu'une clé suit le curseur, sinon après 25 s ; le hub garde une fenêtre de 1024 clés par epoch ; un curseur perdu reçoit `reset`. Remplace le stream SSE de D6 / D18
- Pourquoi : une réponse complète traverse tout proxy ; le serveur ne garde toujours aucun état par lecteur, seulement une fenêtre de clés
- Construit : `a3e9655` ; clé vue dans un second navigateur en 0,93 s à travers le tunnel
- Trouvé, non corrigé : `ViewScreen` dessine encore sa propre action principale au lieu de `ds/Primary.svelte` (deux sources) ; la règle `fit` des listes enfants touche aussi les drawers des autres écrans quand ils débordent

### D57. Layout canonique d'un module, tests à part

- Constat (PM) : des noms à choisir à chaque module (`pull.go`, `ocr.go`, `render.go`, `ocr_test.go`, `test.sql`) et des tests mêlés au code
- Décision : un module a toujours `module.go`, `schema.sql`, `queries.sql`, `cases.sql` ; son seul autre Go est dans `adapters/`, un fichier par job nommé comme le job ; ses fichiers dans `assets/` ; tous les tests Go dans `test/` à la racine, par l'API publique ; `sor check` l'impose (SPEC §3)
- Pourquoi `adapters` : tout ce qui se passe dans la base se déclare ; du code n'est nécessaire que pour agir hors de la base, ce que l'architecture hexagonale nomme adapters
- Écarté : `code.go`, `jobs.go`, `effects/` (noms trop vagues ou mal ressentis par le PM) ; garder les tests en boîte blanche à côté du code
- Construit : `f0e566c` ; `sor check` refuse un fichier hors liste, un adapter sans job, un job sans adapter, un `_test.go` hors de `test/`. Le serveur de `fakeacct` est devenu un package (`cmd/fakeacct/server`) pour être testé de l'extérieur ; `assets/` est embarqué par `module.go` et passé à l'adapter
- Trouvé : rien n'exécutait les cas (`test.sql` se lançait à la main) ; ils passent dans `test/`
- Remplacé par D60 : plus de modules ; `sor check` vérifie la place de chaque fichier

### D58. Archive : une partition devient un fichier

- Constat : le MODEL prévoit les mois froids de l'event log en Parquet dans l'object storage, partition supprimée, rétention par tenant ; rien n'était construit
- Décision : une primitive, pas un job propre à `event` : toute table `append_only` partitionnée par semaine déclare `Archive(hot, retain)`. Le job `archive` écrit la partition en Parquet, l'enregistre comme un `file` ordinaire, vérifie, puis remplace la partition par une row du registre `archive`. La rétention supprime la row ; `file.gc` fait le reste. `history` continue dans les fichiers, le client ne voit pas la frontière
- Pourquoi : réutilise trois primitives existantes (partitions, `file`, jobs) ; une archive est une donnée du registre, visible, comptée, effaçable ; trier par root rend la lecture d'un historique archivé sélective
- 1er ordre : la base garde une taille bornée ; l'audit d'une row reste complet
- 2e ordre : l'effacement d'une personne (pas construit) réécrira un fichier : nouveau hash, la row `archive` pointe sur le nouveau, l'ancien part par `file.gc`
- Granularité (PM) : partitions par semaine ISO, 4 semaines chaudes, pour ne pas garder en base un mois de plus que le nécessaire ; fichiers coupés par taille (256 MB), une row `archive` par fichier avec sa tranche de roots : peu de trafic = un fichier, beaucoup = plusieurs de taille bornée ; un effacement ne réécrit que les fichiers concernés
- Écarté : DuckDB ou `pg_parquet` dans l'image (une dépendance de plus pour écrire un format que Go écrit seul) ; un export sans retrait de partition (la base ne décroît pas)

### D59. Observabilité dérivée du registry

- Constat : le MODEL prévoit OpenTelemetry et le replay ; seul existait `Server-Timing` et une ligne slog par requête
- Décision : instrumenter les cinq points d'entrée du kernel, nommer spans et métriques par la clé du registry, faire du `call` le trace id, mesurer les budgets chez l'utilisateur depuis les repères existants, exposer l'observabilité comme views du kernel (écrans Système, MCP) ; backend local `grafana/otel-lgtm` (SPEC §26)
- Pourquoi : zéro code par opération ; l'event log et les traces se rejoignent par une seule clé ; un agent peut se déboguer par les mêmes views qu'un humain
- 2e ordre : `call` change d'origine (le trace id entrant) : D33 / SPEC §9 inchangés sur le fond, un job garde son propre `call`
- Écarté : Jaeger seul (pas de métriques ni de logs), SigNoz et Uptrace (plusieurs containers, 4 GB), ClickStack (lourd ; seul atout : le replay intégré, que le stockage `file` donne ici) 
- Second lot : replay rrweb, masquage tiré des colonnes `personal`
- Construit : `3c8ff9c..200fdd3` (OTel Go v1.48, otelpgx, `grafana/otel-lgtm`) ; River sans otelriver, un middleware dans `Work` (traceparent dans les metadata, span link) ; surcoût ~1–2 ms serveur, B3 dans le bruit
- Trouvé, non corrigé : « trace d'un appel » montre les spans à plat et les attributs de log en JSON brut ; `call_events` ne lit pas les events archivés ; le span d'un job ne porte pas son statut River ; les statements génériques sont nommés par leur premier mot SQL ; fenêtres fixes (7 j, 1 j)
- Archive (D58), trouvé : sur 10 ans, l'historique d'un root peu actif ouvrirait ~520 fichiers (chaque semaine couvre presque tous les roots) : il faut un index root → périodes

### D60. Plus de modules : un fichier par sujet, des frontières vérifiées par aggregate

- Constat : le découpage `base` / `time` / `billing` / `accounting` ne suit pas le model (`base` fourre-tout ; le dashboard déclaré « par le module qui vient en dernier » ; un format CSV d'un fournisseur en SQL ; un job OCR qui porte un flux métier). Un découpage calculé depuis les relations ne retrouve pas ces modules ; aucun calcul ne tranche là où le graphe ne montre pas de frontière (folder, task)
- Décision : le module disparaît. La structure vit dans le graphe des aggregates (MODEL §2), vérifié au build ; le code est plat, rangé par sujet :
  - `domain/` : une paire `x.sql` + `x.go` par aggregate : tables (root + children), projection, conditions, actions, commands, ses views (une row = une row de l'aggregate), ses jobs et reactions. Rien d'autre
  - `views/` : une view dont la row n'est la row d'aucun aggregate (personne × jour, mois, projet × période), un fichier par view
  - `screens/` : un fichier par écran (dashboard compris)
  - `platform/` : les aggregates du kernel (connection, delivery, file, run, saved_view), même forme que `domain/`
  - `services/` : fonctions simples (render + ses gabarits, ocr, mail, notify) ; ni kernel, ni view, ni command ; le domaine déclare le flux et les appelle
  - `connectors/<système>/` : traduction d'un système externe (vers son format, depuis ses items) et ce qui est propre à son API (auth, pagination, appels en plusieurs étapes, signature des webhooks) ; aucun job : connection, delivery, pull à curseur, webhook, retries sont génériques dans le platform ; un transport s'ajoute au platform quand il le faut
  - le stockage objet reste dans le kernel (second store, même rang que Postgres ; on-prem = un serveur compatible S3) ; aucune interface
- Dépendances à sens unique : `kernel ← platform ← domain ← views ← screens` ; `services` et `connectors` sont appelés par le domaine et ne le connaissent pas ; l'ordre des schemas est calculé depuis le graphe
- Le build impose (architecture tests dans `sor check`) : graphe des roots sans cycle (child, under, référence) ; un aggregate ne lit un autre que par sa projection ; un effet n'écrit que les tables de son aggregate, une écriture croisée est un tampon déclaré sur l'aggregate tamponné et possédé par une command de l'autre ; `services/` n'importe pas le kernel ; un fichier est à la place que son sujet donne
- `sor docs` génère le site de documentation (aggregates, lifecycle, commands, accès et reach, views, déclarés, plateforme), depuis le registry ; le registry déclare ce que le site devinait : colonnes tampon et leur command, source de chaque condition, grain et owner de chaque view, tables écrites par chaque effet, reach d'équipe par rôle
- 1er ordre : `modules/`, les `module.go`, `modules.go` disparaissent ; `adapters/` et `assets/` (D57) deviennent `services/` et `connectors/` ; le format CSV du fournisseur comptable sort du SQL ; le domaine déclare « attacher un reçu lit son montant » et « facturer rend le PDF »
- 2e ordre : une extension n'est plus « un module » : c'est un dossier `ext/<x>/` de même forme (domain, views, screens), installé et retiré d'un bloc ; `cases.sql` part dans `test/cases/<sujet>.sql` ; labels par sujet dans les mêmes fichiers de langue
- Écarté : modules calculés (le calcul échoue là où le graphe ne montre pas de frontière ; un nom de module est une décision humaine) ; un dossier par aggregate ; des interfaces pour le stockage ou les services ; un adapter par catégorie (« accounting ») au lieu d'un par système
- Construit (1re étape : le layout, comportement inchangé) : `dde03a2`. `domain/` 15 aggregates, `views/` 14 views, `screens/` 9 écrans + `nav.go`, `platform/` connection, delivery, file, `services/` ocr et render, `connectors/fakeacct/` (le nom du serveur de `cmd/fakeacct`). Un fichier Go déclare son sujet par `kernel.Declare` (place et nom lus dans le chemin du fichier) ; l'ordre des schemas est calculé depuis les noms que le SQL utilise et les `Under` ; `sor schema` écrit `gen/schema.sql` pour sqlc. L'export livre les rows de `invoice_line` en JSON ; le transport du kernel applique la traduction déclarée par kind (`r.Out`) à l'envoi. Le pull est le job générique `connection.pull` du platform (il remplace `accounting.pull`). `sor check` vérifie la place de chaque fichier (`CheckPlacement`, remplace la vérification de D57) ; les architecture tests sont l'étape suivante
- Écart, trouvé en construisant : les tables `file`, `run`, `saved_view`, `connection`, `delivery`, `delivery_result` et leur mécanique restent dans le kernel. Le pipeline écrit `run`, le stockage écrit `file` et la table `archive` la référence, le transport des deliveries et les tests du kernel (`testmod`) utilisent connection et delivery : les sortir ferait dépendre le kernel du platform, à l'inverse de `kernel ← platform`. `platform/` porte ce que l'application déclare sur eux (capabilities, `delivery_state`, `connection_delivery`, pull générique, branchement des connectors) ; `run` et `saved_view` n'ont rien d'applicatif et n'y ont pas de fichier
- Écart : l'ordre de la navigation, qui sortait de l'ordre des modules, est une déclaration (`r.Nav` dans `screens/nav.go`) : un fichier par écran ne porte pas d'ordre
- Écart : les cas des views de `views/` restent dans le fichier de cas de l'aggregate dont ils partagent les fixtures (`test/cases/activity.sql`, `invoice.sql`) ; les découper copierait les fixtures
- Trouvé, non corrigé : `pgschema apply` sur une base existante échoue (il supprime `csv_field` avant la view `invoice_csv` qui en dépend) ; une base neuve s'applique (même défaut que D41) ; pgschema n'applique pas les commentaires des colonnes de views : une base faite par `sor migrate` sert une OpenAPI sans ces descriptions
- Construit (2e étape : architecture tests et déclarations) : `f9d72ea`. Déclaré : les tampons, `Stamps(table, colonnes…)` sur la command qui les pose et `Clears(command)` sur celle qui les efface (ils quittent `Guarded`) ; l'étendue du reach `team` qu'un groupe donne, view `user_group_team`, que `Principal` lit (le passage nom de fonction → étendue n'est écrit qu'une fois). Dérivé : ce qu'écrit chaque statement d'un effet (son texte), les roots que lit chaque condition (`EXPLAIN` de la condition seule sur la projection), le sujet et l'owner de chaque view (son fichier), le graphe des roots (`upstream`, depuis les noms que le SQL de l'aggregate utilise et `Under`). Tout est dans `/api/meta`, l'OpenAPI et les types TS. Tests : graphe sans cycle, écritures et tampons, imports sans database ; lectures contre la database (`CheckReads`). Chaque test a été vu échouer sur une violation jetable ; le code du domaine n'en a aucune ; `TestArchitecture` les joue sur le build
- Écart : « ne lit un autre root que par sa projection » est précisé colonne par colonne. Une table d'un autre aggregate qui a une projection se lit dans les colonnes que la projection passe telles quelles (Postgres donne l'origine de chaque colonne) ou dans les tampons que l'aggregate lecteur pose ; une table sans projection, child comprise, est sa projection (MODEL §2) ; les views et fonctions qu'un aggregate crée dans son fichier sont publiées par lui. Pourquoi : la règle stricte (jamais la table, jamais une child, `views/` ne lit que des `_p`) refusait une quarantaine de lectures relevées à la main, aucune fausse : `invoice_p` lit son propre tampon sur l'activity, `principal` les membres d'un groupe, `folder_task_allowed` (que §3 range dans `views/`) une child, `balance` la fonction `work_due` ; passer par `activity_p` pour `folder_id` ou `date` aurait coûté la planification de ses 16 relations (D29) pour la même valeur
- Écart : un effet peut ajouter une row à un registre (`append_only`) d'un autre aggregate : `invoice.export` écrit sa `delivery` (MODEL §9, l'outbox). D60 ne nommait que le tampon comme écriture croisée
- Écart : un tampon est posé par une command et effacé par celles qui le déclarent (`Clears`) : `invoice.back_to_draft`, `activity.unvalidate` ; MODEL §1 dit « écrites par sa seule command »
- Écart : le graphe des roots sans cycle est le calcul de l'ordre des schemas (`Load`), une seule source ; son message nomme maintenant le cycle arête par arête. Les imports suivent toute la chaîne `kernel ← platform ← domain ← screens`, pas seulement `services/` et `connectors/` ; `connectors/fakeacct` n'importe pas le kernel (`Out` a la forme de `kernel.OutFunc` sans le nommer)
- Trouvé, non corrigé : le corps d'une fonction SQL n'est pas lu par `CheckReads` (Postgres n'en garde pas les dépendances ; `work_due` lit `work_period_span` et `public_holiday`, permis) ; une lecture de row entière (`to_jsonb(t)`) d'une table brute ne montre pas ses colonnes ; le graphe lit les noms du SQL par mots : une colonne non qualifiée nommée comme une table compterait comme un usage
- Construit (3e étape : `sor docs`) : `687d2a5`. Un fichier HTML sans réseau (`gen/docs.html`, commité comme `gen/openapi.json`) : la page `cmd/sor/docs.html` embarquée, Geist et Geist Mono en data URI, les données injectées : `Meta` du kernel démarré, le sujet de chaque table, jobs, reactions, `OnInsert`, descriptions des statements d'effet et de `Principal`, groupes de la database. Tout ce que la maquette devinait (noms de colonnes, de conditions, phrases des descriptions, modules) est lu dans les déclarations ; la page Modules disparaît avec les modules
- Écart : `sor docs` démarre le registry contre la database, comme `sor openapi` : colonnes, conditions, leurs sources et colonnes des views viennent du catalog, les rôles sont des rows ; il n'est pas dans `go generate`
- Retiré de la maquette, aucune déclaration ne le donne : le nom des états du lifecycle (« open », « validated » ; un état est nommé par les commands dont les tampons sont posés), les états où une command s'applique (déduits des noms de conditions), les préconditions d'une transition sur les autres tampons (les états sont toutes les combinaisons), la sorte état / garde d'une condition, la couverture de la reach `user` (définie dans la query `Principal` seule : nommée, pas dessinée), les colonnes `personal`, le module d'un job et le transport d'une intégration entrante, les lectures par une view d'un autre sujet comme lien de voisinage (le graphe des roots ne lit que le SQL de l'aggregate)

### D61. Permission, pas `fn` ni capability

- Constat (PM) : `fn` et `user_group_fn` se lisent comme des fonctions de code ; « capability » ne dit pas ce que c'est ; « feature » est pris par la licence
- Décision : le droit nommé accordé à un groupe s'appelle permission partout : enum `permission`, table `user_group_permission`, la permission qu'une command ou une view demande, les écrans, labels, OpenAPI, le site `sor docs` ; MODEL §3 parle de permission
- 1er ordre : un mot de moins à apprendre ; le vocabulaire licence (feature) et accès (permission) ne se croisent plus
- Écarté : capability (abstrait), feature (licence), function (code)
- Construit (`a2a2e9b`) : enum `permission`, table `user_group_permission` (colonne `permission`), `kernel.Permission(p)` sur une command, `@permission p` sur une query, champ `permission` des views et commands de `/api/meta` et d'un refus `forbidden`, `permissions` dans `/api/me`, `/api/meta` et la query `Principal`, labels `permission.<p>`, kind `permission` de `sor.refusal`, site `sor docs`. Les `scope_*` restent des valeurs de l'enum `permission` : ce sont les permissions dont `user_group_team` tire l'étendue du reach `team`
- Database existante : pgschema ne renomme pas, il supprime `user_group_fn` et le type `fn` puis crée `user_group_permission` vide ; les permissions des groupes seraient perdues (le seed ne repasse pas sur une DB non vide). Avant `sor migrate`, une fois, à la main : `alter type fn rename to permission; alter table user_group_fn rename to user_group_permission; alter table user_group_permission rename column fn to permission;` et les contraintes `user_group_fn_pkey`, `user_group_fn_user_group_id_fn_key`, `user_group_fn_user_group_id_fkey` renommées en `user_group_permission_…` ; pgschema ne pose alors que les commentaires et la view `user_group_team`. Sinon, repartir d'une database neuve

### D39. Registres du kernel

- `event`, `run`, `file` sont écrits par le kernel hors pipeline ; toute autre row change par une command. La règle sur les sous-requêtes corrélées (D24) vaut pour une projection agrégée en masse, pas pour un root lu par pages

### D23. Budgets

- Fixés depuis la perception (immédiat ≤ 100 ms, frappe ≤ 50 ms), avant mesure : SPEC §23
