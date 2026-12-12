import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const projectSource = new URL('../DavidC/1 - Trouble Brewing/Catalogue des compositions/', import.meta.url);
const bundledSource = new URL('./compositions/', import.meta.url);
const source = existsSync(projectSource) ? projectSource : bundledSource;
const importedFiles = new Map();
// Notes éditoriales par numéro de composition. 1 = situation lisible, 2 = recoupements
// ou pivot de milieu de partie, 3 = plusieurs faux indices ou évolution des rôles à retracer.
const playerLevels = {
  7: [1, 1, 2, 2, 2, 3],
  8: [1, 2, 2, 3, 2, 3],
  9: [2, 2, 3, 2, 3, 2],
  10: [2, 2, 3, 2, 3, 3],
  11: [2, 3, 3, 3, 3, 3],
  12: [2, 3, 3, 3, 3, 3],
  13: [2, 3, 2, 3, 2, 3],
  14: [3, 3, 2, 3, 3, 3],
  15: [3, 3, 3, 3, 3, 3],
};
const balances = new Map([
  ['Léger avantage Bien', -1],
  ['Équilibré', 0],
  ['Léger avantage Mal', 1],
]);
const catalogue = [];

for (const [size, levels] of Object.entries(playerLevels)) {
  const players = Number(size);
  const filename = size + '-joueurs.md';
  const markdown = readFileSync(new URL(filename, source), 'utf8').replaceAll('\r\n', '\n');
  if (source === projectSource) {
    importedFiles.set(filename, markdown.replaceAll('  \n', '\n\n'));
  }
  const sections = markdown.split(/^## /m).slice(1);
  assert.equal(sections.length, levels.length, size + ' joueurs');
  for (const [index, section] of sections.entries()) {
    const [heading] = section.split('\n');
    const [id, name] = heading.split(' · ');
    assert.equal(id, size + '.' + (index + 1));
    assert.ok(name, id);
    const fields = new Map([...section.matchAll(/^(?:- )?\*\*(.+?)\*\* · (.+)$/gm)]
      .map(([, key, value]) => [key, value.trim()]));
    const field = (label) => {
      const value = fields.get(label);
      assert.ok(value, id + ' — ' + label);
      return value;
    };
    const roles = (label) => {
      const value = field(label);
      return value === 'Aucun' ? [] : value.split(', ');
    };
    const entry = {
      id, name, players,
      playerLevel: levels[index],
      storyLevel: Number(field('Difficulté Conteur').split('/')[0]),
      balance: balances.get(field('Équilibre estimé')),
      good: roles('Villageois'),
      outsiders: roles('Étrangers'),
      evil: roles('Mal'),
      bluffs: roles('Bluffs du Diablotin'),
      preparation: field('Préparation'),
      strength: field('Point fort'),
      weakness: field('Point faible'),
    };
    assert.ok([1, 2, 3].includes(entry.playerLevel));
    assert.ok([1, 2, 3].includes(entry.storyLevel));
    assert.ok([-1, 0, 1].includes(entry.balance));
    const inPlay = [...entry.good, ...entry.outsiders, ...entry.evil];
    assert.equal(new Set(inPlay).size, players, id);
    assert.equal(new Set(entry.bluffs).size, 3, id);
    const occupiedTokens = inPlay.map((role) => /^Ivrogne \(jeton (.+)\)$/.exec(role)?.[1] ?? role);
    assert.ok(entry.bluffs.every((bluff) => !occupiedTokens.includes(bluff)), id);
    catalogue.push(entry);
  }
}

// Dans le projet complet, embarquer les sources après validation pour les clones autonomes.
for (const [filename, markdown] of importedFiles) {
  writeFileSync(new URL(filename, bundledSource), markdown, 'utf8');
}
writeFileSync(new URL('catalogue.js', import.meta.url),
  '// Généré par actualiser-catalogue.mjs depuis le catalogue Markdown.\nwindow.catalogue = [\n'
  + catalogue.map((entry) => '  ' + JSON.stringify(entry)).join(',\n') + '\n];\n', 'utf8');
console.log(catalogue.length + ' compositions importées.');
