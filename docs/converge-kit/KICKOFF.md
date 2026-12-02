Premier message à coller dans la nouvelle session, à la racine du repo à nettoyer, une fois `CLAUDE.md` et `docs/APPROACH.md` copiés :

---

Ce repo a été généré vite, sans méthode. On le fait converger vers un code propre sans perdre ce qui marche. Lis `CLAUDE.md` puis `docs/APPROACH.md` et suis-les à la lettre : tu es l'orchestrator, tu ne touches jamais au code toi-même.

Commence par les phases 0 et 1 :
- un subagent tag l'état actuel et enregistre les baselines de ce qui marche aujourd'hui ;
- des mappers en lecture seule, un par zone du code, en parallèle, te rapportent les faits ;
- tu compiles `docs/MAP.md` et crées `docs/HANDOFF.md`.

Ensuite, montre-moi en 15 lignes ce que tu as trouvé et les 3 à 5 causes racines du bordel, avant d'écrire `MODEL.md` et `SPEC.md`. Liste aussi les comportements actuels dont tu doutes qu'ils soient voulus : je te dirai lesquels garder.
