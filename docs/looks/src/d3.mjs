// Final round data: transcribed from the running app (seed, 01.11.–25.11.2026, admin view).
export * from './shared.mjs';
import * as S from './shared.mjs';
const R = [
  ['Anne Muller', '16:00', '2:15', 'Révision – Infrastructure / Développement', 'Revue de code', 'Contrôle qualité'],
  ['Anne Muller', '11:00', '3:45', 'Accompagnement – Comptes / Migration', 'Veille technique', 'Travail selon planning'],
  ['Anne Muller', '08:15', '3:00', 'Mandat annuel – Annexe / Tests', 'Réunion client', 'Suivi des tickets'],
  ['Martin Weber', '12:30', '2:45', 'Avant-projet – Infrastructure / Tests', 'Paramétrage', 'Corrections'],
  ['Martin Weber', '08:30', '4:00', 'Étude de faisabilité – Siège / Gestion', 'Astreinte', 'Rapport'],
  ['Claire Vogel', '15:15', '2:45', 'Mise en service – Comptes / Migration', 'Gestion de projet', 'Préparation'],
  ['Claire Vogel', '10:30', '4:00', 'Avant-projet – Toiture / Migration', 'Tests', 'Contrôle qualité'],
  ['Claire Vogel', '08:30', '2:45', 'Mise en service – Comptes / Migration', 'Recherche', 'Rapport'],
  ['Hugo Muller', '13:00', '2:30', "Projet d'exécution – Pont / Développement", 'Revue de code', 'Corrections'],
  ['Hugo Muller', '10:30', '1:45', 'Mandat annuel – Réseau / Exploitation', 'Rédaction', 'Séance avec le client'],
  ['Hugo Muller', '08:30', '2:15', "Projet d'exécution – Pont / Développement", 'Support', 'Contrôle qualité'],
  ['Sarah Rochat', '14:15', '3:00', 'Direction des travaux – Siège / Études', 'Revue de code', 'Analyse des besoins'],
  ['Sarah Rochat', '08:30', '5:45', 'Mise en service – Comptes / Tests', 'Documentation', 'Contrôle qualité'],
  ['Pierre Perret', '14:30', '2:00', 'Avant-projet – Infrastructure / Exploitation', 'Conception', 'Échanges par courriel'],
  ['Pierre Perret', '10:00', '3:15', 'Avant-projet – Infrastructure / Exploitation', 'Conception', 'Travail selon planning'],
  ['Pierre Perret', '08:15', '2:00', 'Direction des travaux – Réseau / Tests', 'Documentation', 'Séance avec le client'],
  ['Carla Rossi', '20:00', '3:30', 'Audit – Système qualité / Support', 'Documentation', 'Intervention hors horaire'],
  ['Carla Rossi', '14:45', '3:45', 'Expertise – Entrepôt / Gestion de projet', 'Support', 'Travail selon planning'],
  ['Carla Rossi', '09:45', '3:45', 'Accompagnement – Parc / Migration', 'Rédaction', 'Séance avec le client'],
  ['Carla Rossi', '08:30', '1:45', 'Avant-projet – Halle logistique / Tests', 'Intégration', 'Suivi des tickets'],
  ['Sophie Bianchi', '08:00', '8:24', 'Interne / Absences', 'Maladie', ''],
  ['Yves Meyer', '13:15', '2:45', 'Étude de faisabilité – Comptes / Tests', 'Revue de code', 'Rapport'],
  ['Yves Meyer', '10:15', '2:00', 'Mise en service – Entrepôt / Migration', 'Conception', 'Analyse des besoins'],
  ['Yves Meyer', '07:45', '2:15', 'Avant-projet – Infrastructure / Migration', 'Conseil', 'Travail selon planning'],
  ['Elena Gerber', '14:15', '3:00', 'Audit – Site Est / Développement', 'Déplacement', 'Séance avec le client'],
  ['Elena Gerber', '08:15', '5:30', 'Audit – Entrepôt / Support', 'Gestion de projet', 'Analyse des besoins'],
  ['Luc Frey', '14:15', '3:45', 'Mandat annuel – Pont / Migration', 'Veille technique', 'Suivi des tickets'],
  ['Luc Frey', '11:15', '1:45', 'Avant-projet – Réseau / Migration', 'Coordination', 'Corrections'],
  ['Luc Frey', '08:15', '3:30', 'Avant-projet – Réseau / Migration', 'Recherche', 'Travail selon planning'],
  ['Nina Bonvin', '13:45', '3:00', 'Direction des travaux – Annexe / Tests', 'Astreinte', 'Séance avec le client'],
];
export const rows = R.map(([user, start, dur, folder, task, desc], i) => ({ i, user, date: '25.11.2026', start, dur, folder, task, desc }));
export const picked = [1, 2, 4];      // multi-selection on the list screen
export const open = 2;                // row open in the detail screen
export const sel = rows[open];
export const end = '11:15';
export const count = 927, countTxt = '927', total = "2'936:09";
export const range = { from: '01.11.2026', to: '25.11.2026' };
export const refused = { cmd: 'Valider', msg: 'Valider refusé pour 1 ligne. Conditions non remplies :', conds: ['Tâche permise dans le dossier'] };
export const kindsTotal = "37'568:50";
export const progress = [
  ['Direction des travaux – Réseau', '175:45', '184:07', 175.75, 184.1],
  ['Direction des travaux – Siège', '161:45', '130:05', 161.75, 130.1],
  ['Accompagnement – Site Est', '139:30', '174:03', 139.5, 174.05],
  ['Direction des travaux – Halle', '130:15', '121:47', 130.25, 121.8],
  ['Accompagnement – Rénovation', '128:15', '136:03', 128.25, 136.05],
  ['Révision – Entrepôt', '116:30', '142:24', 116.5, 142.4],
];
// time entry: Nicolas Lambert, week 48, Wednesday 25.11.2026
export const week = { label: 'Semaine 48', span: '23.11. – 29.11.2026', days: [['Lun.', '23.11.', '6:30', '6:43', 0.97], ['Mar.', '24.11.', '6:43', '6:43', 1], ['Mer.', '25.11.', '8:30', '6:43', 1], ['Jeu.', '26.11.', '0:00', '6:43', 0], ['Ven.', '27.11.', '0:00', '6:43', 0], ['Sam.', '28.11.', '0:00', '0:00', 0], ['Dim.', '29.11.', '0:00', '0:00', 0]], active: 2 };
export const entry = [
  { start: '07:45', dur: '3:15', end: '11:00', folder: 'Accompagnement – Comptes / Tests', task: 'Correction garantie', billed: '0:00', desc: 'Rapport', state: '', amount: '0.00' },
  { start: '11:45', dur: '2:15', end: '14:00', folder: 'Mandat annuel – Comptes / Tests', task: 'Déploiement', billed: '2:15', desc: 'Préparation', state: 'flag', amount: '315.00' },
  { start: '14:15', dur: '3:00', end: '17:15', folder: 'Direction des travaux – Siège / Migration', task: 'Rédaction', billed: '2:15', desc: 'Mise à jour', state: '', amount: '382.50' },
];
export const entryFlag = 'Demande une validation';
export const entryFoot = { day: ['8:30', '6:43'], week: ['21:43', '33:35'], balance: '-11:52' };
export const entryKeys = 'Entrée enregistrer · Échap annuler · Alt+←/→ jour · Alt+↑/↓ semaine';
export const navGroups = S.nav;
