'use strict';

// Ordre de la feuille « Night sheet » du projet, qui place l’Espion en fin de nuit.
const nightOrder = {
  first: ['Crépuscule', 'Information des Sbires', 'Information du Diablotin', 'Empoisonneur',
    'Lavandière', 'Libraire', 'Enquêteur', 'Chef', 'Empathe', 'Voyante', 'Majordome', 'Espion', 'Aube'],
  later: ['Crépuscule', 'Empoisonneur', 'Moine', 'Confidente', 'Diablotin', 'Gardien', 'Empathe',
    'Voyante', 'Croque-mort', 'Majordome', 'Espion', 'Aube'],
};

const nightInstructions = {
  'Crépuscule': 'Fais fermer les yeux. Vérifie les marqueurs et les effets encore actifs dans le grimoire.',
  'Information des Sbires': 'Réveille les Sbires ensemble. Désigne le Diablotin et les autres Sbires, puis rendors-les.',
  'Information du Diablotin': 'Désigne ses Sbires et montre-lui les trois jetons de l’onglet Bluffs.',
  Empoisonneur: 'Demande-lui de choisir un joueur. Remplace le marqueur de poison. Le nouvel effet dure cette nuit et le jour suivant.',
  Lavandière: 'Montre un jeton de Villageois et désigne deux joueurs, dont un qui apparaît comme ce personnage.',
  Libraire: 'Montre un jeton d’Étranger et désigne deux joueurs, dont un qui apparaît comme ce personnage, ou indique zéro si aucun Étranger n’apparaît en jeu.',
  Enquêteur: 'Montre un jeton de Sbire et désigne deux joueurs, dont un qui apparaît comme ce personnage.',
  Chef: 'Indique le nombre de paires voisines qui apparaissent maléfiques.',
  Empathe: 'Indique combien de ses deux voisins vivants les plus proches apparaissent maléfiques.',
  Voyante: 'Demande-lui de choisir deux joueurs. Réponds selon le Démon, le faux positif et les apparences applicables.',
  Majordome: 'Demande-lui de choisir un autre joueur. Marque son choix pour les votes du lendemain.',
  Espion: 'Laisse-le regarder le grimoire aussi longtemps qu’il en a besoin.',
  Moine: 'Demande-lui de choisir un autre joueur. Marque la protection contre le Démon pour cette nuit.',
  Confidente: 'Si elle a pris le relais de jour et attend d’en être informée, indique-lui qu’elle est le Diablotin. Le relais se résout au moment de la mort du Démon, avec au moins cinq vivants juste avant sa mort, hors Voyageurs.',
  Diablotin: 'Réveille le Démon actuel. Résous son choix avec les protections. S’il se tue et que la partie continue, attribue le rôle de Diablotin au Sbire qui prend le relais et informe-le.',
  Gardien: 'Réveille-le s’il est mort cette nuit. Il choisit un joueur et tu lui montres le jeton du personnage qu’il détecte.',
  'Croque-mort': 'Réveille-le si un joueur est mort par exécution aujourd’hui. Montre le jeton du personnage détecté.',
  Aube: 'Fais réveiller le village et annonce les morts de la nuit.',
};

const nightPhases = new Set(['Crépuscule', 'Information des Sbires', 'Information du Diablotin', 'Aube']);
const conditionalNightRoles = new Set(['Confidente', 'Gardien', 'Croque-mort']);
const removableNightRoles = new Set(['Empoisonneur', 'Moine', 'Confidente', 'Gardien',
  'Empathe', 'Voyante', 'Croque-mort', 'Majordome', 'Espion']);

function nightSteps(entry, phase) {
  const drunk = entry.outsiders.map((role) => /^Ivrogne \(jeton (.+)\)$/.exec(role)?.[1]).find(Boolean);
  const roles = new Set([...entry.good, ...entry.outsiders, ...entry.evil, drunk]);
  return nightOrder[phase].filter((role) => nightPhases.has(role) || roles.has(role))
    .map((role) => ({
      role,
      instruction: nightInstructions[role],
      conditional: phase === 'later' && conditionalNightRoles.has(role),
      removable: phase === 'later' && removableNightRoles.has(role),
      drunk: role === drunk,
    }));
}
