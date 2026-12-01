// Final board: four looks, depth matrix, how it holds together.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fontFace } from './shared.mjs';
const cwd = 'file:///' + process.cwd().split('\\').join('/') + '/';
fs.mkdirSync('out3', { recursive: true });
const cssBase = fs.readFileSync('css_part.txt', 'utf8').replace(/^const css = `/, '').replace(/`;\s*const foot[\s\S]*$/, '').replace('${fontFace}', fontFace);
const img = (look, s) => look === 'dense' ? `${cwd}live/${{ A: '10-list', D: '11-detail', B: '20-dashboard', E: '30-entry' }[s]}.png` : `${cwd}png2x/take${look}-${s}.jpg`;
const SCR = { A: 'Liste — Activités', D: 'Détail — formulaire et commande refusée', B: 'Tableau de bord', E: 'Saisie — grille clavier faite main', K: 'Composants — clair et sombre' };

const LOOKS = [
  { id: 'dense', name: 'dense', badge: 'Tel que construit · capture de l’app', kit: 'Police : pile « Segoe UI Variable » (système) · Icônes : Fluent UI System Icons · Mouvement : transitions de 120 ms sur fond et bordure.',
    pages: {
      A: ['Barre latérale à deux niveaux, repliable.', 'Barre de commandes : icône + libellé (Créer, Modifier, Supprimer, Valider…).', 'Paramètres en barre (Du / Au, Grouper par, Vues).', 'Grille virtuelle 24 px, ligne de filtre par colonne, cases à cocher, total et barre d’état.'],
      D: ['Drawer à droite, labels à gauche, onglets soulignés, bouton Enregistrer en pied.', 'Ce formulaire n’a pas de champ booléen.', 'Commande refusée : toast d’erreur avec la liste des conditions non remplies, et drapeau sur les lignes refusées (comportement lu dans le code ; pas déclenché pour cette capture, car il faut exécuter une commande sur l’app).'],
      B: ['Tuiles nombres, barres faites / dues, anneau par genre de tâche, heatmap par jour.', 'Plus « Prestations par mois » et « Non facturé par projet » sur ce profil ; le profil utilisateur a « Estimé / passé par dossier » (barres de progression).'],
      E: ['Onglets de jours avec cumul / cible et barre de progression.', 'Lignes saisies au clavier, nouvelle ligne active, drapeau d’état, raccourcis en pied.'],
    } },
  { id: 'fm', name: 'Mac native (web)', badge: 'Maquette', kit: 'Police : pile système (-apple-system, BlinkMacSystemFont…) — sur Mac : la police système ; cette maquette est rendue sous Windows, donc en Segoe UI. Icônes : Tabler (MIT), trait 1.5. Sous Windows le look est proche, jamais exact : la police et les icônes système d’Apple ne peuvent pas être livrées.',
    pages: {
      A: ['Source list : sections grises, sélection arrondie, icônes en couleur d’accent.', 'Toolbar : titre + sous-titre, commandes icône + libellé, recherche Cmd+K.', 'Barre de portée : contrôle segmenté de période, champs date à flèches, popups.', 'Grille 24 px zébrée, sélection bleue pleine (lignes contiguës fusionnées), défilement virtuel, barre d’état.'],
      D: ['Inspecteur : labels alignés à droite, popups, champ date, case Facturable.', 'Onglets en contrôle segmenté ; bouton par défaut bleu.', 'Commande refusée : feuille d’alerte qui descend de la toolbar (bouton OK) + triangle sur la ligne.'],
      B: ['Cartes à filet fin, icônes en pastilles de couleur système.', 'Barres faites / dues, anneau, heatmap, estimé / passé avec dépassement en rouge.'],
      E: ['Jours en cartes, le jour actif en accent ; progression sous chaque jour.', 'Nouvelle ligne : champ Début avec halo de focus, popups Dossier / Tâche dans la ligne.'],
      K: ['Champs : repos, focus (halo), erreur, inactif. Popup ouvert avec coche.', 'Boutons : par défaut, secondaire, inactif, icône seule, focus clavier.', 'Case à cocher + interrupteur ; onglets segmentés ; filtre en jeton de recherche.', 'Alerte avec icône ; bannière de retour ; info-bulle.', 'Mouvement (de mémoire, approximatif) : transitions courtes ~150–250 ms, ease-out ; la feuille d’alerte descend de la toolbar ; pas de ripple ; respecte « réduire les animations ».'],
    } },
  { id: 'fg', name: 'Material Design 3', badge: 'Maquette', kit: 'Police : Roboto (livrée). Icônes : Material Symbols (Apache 2.0). Couleurs : schéma tonal généré depuis une couleur (#3567a8, material-color-utilities). Tailles : tokens de @material/web.',
    pages: {
      A: ['Rail 80 dp, indicateur pilule 56 × 32 ; onglets pour le second niveau.', 'Top app bar avec barre de recherche 48 dp.', 'Sélection : barre contextuelle (3 sélectionnées · Modifier · Supprimer · Valider).', 'Puces de filtre ; data table 52 dp avec colonne de cases ; pied de pagination 25 / 50 / 100, précédent / suivant ; FAB étendu « Créer une activité ».'],
      D: ['Side sheet en carte, onglets primaires, champs outlined à label flottant, menu déroulant, date, interrupteur Facturable.', 'Boutons outlined (secondaire) et filled (primaire).', 'Commande refusée : snackbar avec action « Détails » + icône d’erreur sur la ligne.'],
      B: ['Cartes filled pour les nombres, outlined pour les graphiques ; élévation par la teinte.', 'Indicateurs linéaires pour estimé / passé, dépassement en couleur d’erreur.'],
      E: ['Onglets de jours avec indicateur linéaire ; segmented button Jour / Semaine.', 'Nouvelle ligne en champs outlined compacts ; synthèse en puces.'],
      K: ['Champs outlined : repos, focus, erreur, inactif. Menu ouvert : taille de page 25 / 50 / 100.', 'Boutons filled, outlined, inactif, icône tonale ; anneau de focus.', 'Case à cocher, interrupteur avec icône ; onglets ; puces filtre / saisie.', 'Dialogue 28 dp ; snackbar ; info-bulle.', 'Mouvement (tokens @material/web) : ripple à la pression ; durées short 50–200 ms, medium 250–400 ms ; easing standard cubic-bezier(0.2, 0, 0, 1), emphasized decelerate (0.05, 0.7, 0.1, 1) ; state layers 8 % survol, 12 % focus et pression.'],
    } },
  { id: 'fi', name: 'Indie craft', badge: 'Maquette', kit: 'Police : Inter (livrée). Icônes : Lucide (ISC). Un seul accent (corail), encre presque noire, filets.',
    pages: {
      A: ['Barre latérale texte, icônes teintées, compteurs.', 'Pas de barre de commandes : « Créer Cmd+N » dans l’en-tête ; sélection : barre flottante (Modifier · Supprimer · Valider, raccourcis).', 'Paramètres en phrase, filtres en pastilles, recherche Cmd+K.', 'Liste groupée par jour, lignes 40 px sans filets de colonnes, avatars ; défilement virtuel ; total en pied.'],
      D: ['Fiche de propriétés (icône, libellé, valeur éditable sur place), étiquette de tâche, interrupteur Facturable, note en focus.', 'Boutons Annuler, Valider (secondaire), Enregistrer (primaire encre).', 'Commande refusée : encart dans la fiche + point d’accent sur la ligne.'],
      B: ['Pas de cartes : sections séparées par des filets, grands chiffres légers.', 'Graphiques presque monochromes, l’accent pour « à faire » et les dépassements.'],
      E: ['Bande de jours soulignée, progression en filet.', 'Nouvelle ligne sans cadre, seul le champ actif est encadré ; synthèse et raccourcis en pied.'],
      K: ['Champs : repos, focus (accent), erreur, inactif. Liste ouverte avec recherche intégrée.', 'Boutons primaire encre, secondaire, inactif, icône seule, focus.', 'Interrupteurs + case ; onglets texte ; filtres en pastilles.', 'Dialogue sobre, action destructive en accent ; toast inversé ; info-bulle avec raccourci.', 'Mouvement : court et calme, 120–180 ms ease-out ; panneaux qui glissent ~200 ms ; toasts en fondu ; pas de rebond ni de ripple.'],
    } },
];

const css = cssBase + `
.strip ul li{font-size:12.3px;line-height:1.4}
.badge{display:inline-block;font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;background:#f0f0f2;color:#3a3a3e;margin-top:8px}
.badge.real{background:#1a1a1c;color:#fff}
.kit{font-size:11.3px;line-height:1.45;color:#5a5a5f;background:#f5f5f6;border-radius:10px;padding:10px 12px;margin-top:auto}
table.mx{border-collapse:separate;border-spacing:0;width:100%;font-size:11.4px}
.mx th{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:#8a8a8f;text-align:left;padding:6px 8px;border-bottom:2px solid #1a1a1c}
.mx td{padding:4px 8px;border-bottom:1px solid #ececee;vertical-align:middle;line-height:1.25}
.mx td.p{font-weight:600;width:150px}
.mx td.ref{color:#55555a}
.mx td.F{background:#fff4e0;box-shadow:inset 3px 0 0 #e08a00;font-weight:500}
.mx td.V{color:#55555a}
.code{font-family:Inter;font-variant-numeric:tabular-nums;font-size:12.5px;background:#f5f5f6;border-radius:10px;padding:14px 16px;line-height:1.5;white-space:pre;color:#2a2a2e}
.hb h3{font-size:17px;font-weight:700;margin-bottom:6px;letter-spacing:-.01em}
.hb p{font-size:14px;line-height:1.5;color:#2a2a2e;margin-bottom:16px}
`;
const foot = p => `<div class="foot"><span>Quatre looks — même app, mêmes données, deux niveaux : valeurs et forme</span><span>${p}</span></div>`;
const pages = [];
pages.push(`<div class="pg"><div class="k">Looks pris en charge</div><h1 style="margin-top:8px;font-size:32px">Quatre looks, une seule app</h1>
 <div style="font-size:15px;color:#3a3a3e;margin-top:8px">Mac native, Material Design 3 et Indie craft sont des maquettes ; <b>dense</b> est l’app réelle (captures de l’app en marche, look par défaut).</div>
 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-top:28px">${LOOKS.map(l => `<div><div style="font-size:15px;font-weight:600;margin-bottom:4px">${l.name}</div><div class="badge ${l.id === 'dense' ? 'real' : ''}" style="margin:0 0 10px">${l.id === 'dense' ? 'App réelle' : 'Maquette'}</div>
  <img class="sh" src="${img(l.id, 'A')}" width="364" height="228"><img class="sh" src="${img(l.id, 'B')}" width="364" height="228" style="margin-top:14px"></div>`).join('')}</div>
 <div style="position:absolute;left:36px;bottom:46px;font-size:12px;color:#8a8a8f">Mêmes données partout (seed de l’app, 01.11.–25.11.2026). Libellés de l’interface en français. Chaque look : liste, détail, tableau de bord, saisie, puis une planche de composants (sauf dense).</div>
 ${foot(1)}</div>`);
let p = 2;
for (const l of LOOKS) for (const s of Object.keys(l.pages)) {
  pages.push(`<div class="pg"><img class="sh" src="${img(l.id, s)}" width="1152" height="720" style="position:absolute;left:36px;top:36px">
  <div style="position:absolute;left:36px;top:772px;font-size:13px;color:#8a8a8f">${SCR[s]} · 1440 × 900${l.id === 'dense' ? ' · capture de l’app en marche, look dense' : ' · maquette'}</div>
  <div class="strip"><h2 style="margin-top:0">${l.name}</h2><div><span class="badge ${l.id === 'dense' ? 'real' : ''}">${l.badge}</span></div><div class="scr" style="margin:12px 0 10px;font-size:14px;color:#1a1a1c;font-weight:600">${SCR[s]}</div>
   <ul>${l.pages[s].map(x => `<li>${x}</li>`).join('')}</ul><div class="kit">${l.kit}</div></div>
  ${foot(p++)}</div>`);
}
// depth matrix
const MX = [
  ['Navigation', 'Barre latérale à deux niveaux', 'V|Source list, sélection arrondie', 'F|Rail 80 dp + onglets du 2e niveau', 'V|Barre latérale texte + compteurs'],
  ['Action principale', '« Créer » dans la barre de commandes', 'V|« Créer » dans la toolbar', 'F|FAB étendu', 'F|Bouton « Créer Cmd+N » dans l’en-tête'],
  ['Commandes sur sélection', 'Barre de commandes', 'V|Toolbar icône + libellé', 'F|Barre contextuelle de sélection', 'F|Barre flottante avec raccourcis'],
  ['Recherche', 'Filtres de colonne', 'F|Champ de toolbar Cmd+K', 'F|Search bar dans la top app bar', 'F|Icône + palette Cmd+K'],
  ['Filtres et paramètres', 'Barre de paramètres + ligne de filtre', 'V|Barre de portée segmentée + ligne de filtre', 'F|Puces de filtre', 'F|Phrase + pastilles'],
  ['Liste', 'Défilement virtuel', 'V|Défilement virtuel', 'F|Pages 25 / 50 / 100', 'F|Défilement virtuel, groupé par jour'],
  ['Hauteur de ligne', '24 px', 'V|24 px', 'V|52 px', 'V|40 px'],
  ['Sélection', 'Case + fond teinté', 'F|Fond accent plein, lignes fusionnées', 'V|Colonne de cases + fond teinté', 'F|Fond teinté, coche à la place de l’avatar'],
  ['Panneau détail', 'Drawer, labels à gauche', 'F|Inspecteur, labels à droite', 'F|Side sheet, champs empilés', 'F|Fiche de propriétés + note'],
  ['Champ', 'Champ à bordure fine', 'V|Champ avec halo de focus', 'F|Outlined, label flottant', 'F|Sans cadre au repos, cadre au focus'],
  ['Booléen', 'Case à cocher', 'V|Case (+ interrupteur)', 'F|Interrupteur M3 avec icône', 'F|Interrupteur sobre'],
  ['Bouton', 'Primaire plein, secondaire', 'V|Bouton par défaut bleu', 'F|Filled, outlined, tonal, text', 'V|Primaire encre, secondaire'],
  ['Menu', 'Liste déroulante', 'V|Popup avec coche', 'V|Menu 48 dp, élément teinté', 'F|Liste avec recherche intégrée'],
  ['Dialogue', 'Dialogue centré', 'F|Alerte avec icône', 'F|Dialogue 28 dp, boutons texte', 'V|Carte sobre, action en accent'],
  ['Retour (refus)', 'Toast + drapeau de ligne', 'F|Feuille d’alerte + triangle', 'F|Snackbar + icône d’erreur', 'F|Encart dans la fiche + point'],
  ['Onglets', 'Onglets soulignés', 'F|Contrôle segmenté', 'V|Onglets, indicateur 3 dp', 'V|Onglets texte soulignés'],
  ['Icônes', 'Fluent UI System Icons', 'V|Tabler, trait 1.5', 'V|Material Symbols', 'V|Lucide'],
  ['Police', 'Pile Segoe UI (système)', 'V|Pile système Apple', 'V|Roboto', 'V|Inter'],
  ['Mouvement', '120 ms, fond et bordure', 'V|Court, ease-out, sans ripple', 'F|Ripple, easing standard / emphasized', 'V|Court, ease-out, sans rebond'],
  ['Graphiques', 'Couleurs de l’app', 'V|Couleurs système', 'V|Palette tonale, indicateurs linéaires', 'V|Monochrome + un accent'],
  ['Tableau de bord', 'Tuiles en cartes', 'V|Cartes à filet', 'V|Cartes filled / outlined', 'F|Sections à filets, sans cartes'],
  ['Saisie (fait main)', 'Onglets de jours + nouvelle ligne', 'V|Jours en cartes, popups dans la ligne', 'F|Onglets + champs outlined dans la ligne', 'V|Bande de jours, ligne sans cadre'],
  ['Clair / sombre', 'Clair et sombre', 'V|Clair et sombre', 'V|Clair et sombre (schéma tonal)', 'V|Clair et sombre'],
];
pages.push(`<div class="pg"><div class="k">Profondeur</div><h1 style="margin:6px 0 4px;font-size:28px">Ce que chaque look change, partie par partie</h1>
 <div style="font-size:12.5px;color:#5a5a5f;margin-bottom:12px">Référence : dense. <span style="background:#fff4e0;box-shadow:inset 3px 0 0 #e08a00;padding:2px 8px">Forme</span> = la partie change de forme (autre composant, autre anatomie). Sans marque = la partie garde la forme de dense, seules les valeurs changent.</div>
 <table class="mx"><tr><th>Partie</th><th>dense (app réelle)</th><th>Mac native (web)</th><th>Material Design 3</th><th>Indie craft</th></tr>
 ${MX.map(([part, ref, ...cs]) => `<tr><td class="p">${part}</td><td class="ref">${ref}</td>${cs.map(c => { const [k, t] = c.split('|'); return `<td class="${k}">${t}</td>`; }).join('')}</tr>`).join('')}</table>
 <div style="font-size:11.5px;color:#8a8a8f;margin-top:8px">Formes par look : Mac native ${MX.filter(r => r[2][0] === 'F').length} · Material ${MX.filter(r => r[3][0] === 'F').length} · Indie craft ${MX.filter(r => r[4][0] === 'F').length} sur ${MX.length} parties.</div>${foot(p++)}</div>`);
pages.push(`<div class="pg hb"><div class="k">Comment ça tient</div><h1 style="margin:8px 0 26px;font-size:30px">Un look = valeurs + forme</h1>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px">
 <div><h3>Une déclaration par look</h3><p>Les valeurs : couleurs, tailles, rayons, ombres, police, jeu d’icônes, mouvement. La forme : un choix nommé pour chaque partie du shell et pour chaque composant dont l’anatomie diffère.</p>
 <div class="code">look material {
  valeurs { couleur: tonal(#3567a8), police: Roboto,
            icônes: material-symbols, ligne: 52, … }
  forme   { navigation: rail,  actionPrincipale: fab,
            liste: pages(25, 50, 100), détail: sideSheet,
            champ: outlined, booléen: switch,
            retour: snackbar, sélection: barreContextuelle }
}</div>
 <h3 style="margin-top:20px">Le composant lit la forme, jamais le nom du look</h3><p>Le panneau de détail demande « détail : drawer | inspecteur | sideSheet | fiche » ; il ne teste jamais « est-ce Material ? ». Un nouveau look est une nouvelle déclaration, pas une série de cas particuliers.</p></div>
 <div><h3>Écrans générés depuis le registre</h3><p>Les écrans de liste, de détail et de tableau de bord sont générés depuis le registre : ils viennent dans chaque look sans travail supplémentaire, puisqu’ils n’utilisent que des parties dont la forme est déclarée.</p>
 <h3>Écrans faits main</h3><p>Un écran fait main (la saisie au clavier) n’utilise que les composants du design system et les tokens. Il suit donc le look, comme le montrent les quatre pages « Saisie ».</p>
 <h3>Limites</h3><p>• Mac native n’est pas exact sous Windows : la police et les icônes système d’Apple ne peuvent pas être livrées ; la pile système donne Segoe UI sous Windows (c’est le rendu de ces maquettes).<br>• Le mouvement fait partie du look mais un PDF ne le montre pas : il est décrit en mots sur chaque planche de composants.<br>• Les pages dense sont des captures de l’app ; les trois autres looks sont des maquettes.</p></div></div>${foot(p++)}</div>`);

fs.writeFileSync('out3/board.html', `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${css}</style></head><body>${pages.join('')}</body></html>`);
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const pp = await b.newPage({ viewport: { width: 1600, height: 900 } });
await pp.goto(cwd + 'out3/board.html'); await pp.evaluate(() => document.fonts.ready); await pp.waitForTimeout(600);
await pp.pdf({ path: 'out3/look-takes.pdf', width: '1600px', height: '900px', printBackground: true });
fs.mkdirSync('out3/pages', { recursive: true });
for (let i = 1; i <= pages.length; i++) { await pp.evaluate(y => window.scrollTo(0, y), (i - 1) * 900); await pp.screenshot({ path: `out3/pages/page-${String(i).padStart(2, '0')}.png` }); }
await b.close();
console.log('pages', pages.length);
