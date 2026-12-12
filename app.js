'use strict';

const form = document.querySelector('#filters');
const players = document.querySelector('#players');
const proposal = document.querySelector('#proposal');
const matchCount = document.querySelector('#match-count');
const announcement = document.querySelector('#announcement');
const dialog = document.querySelector('#table-dialog');
const noMatch = document.querySelector('#no-match');
const bluffPresentation = document.querySelector('#bluff-presentation');
const bluffTitle = document.querySelector('#bluff-title');
const leaveBluffs = document.querySelector('#leave-bluffs');
const keepBluffs = document.querySelector('#keep-bluffs');
const confirmBluffExit = document.querySelector('#confirm-bluff-exit');
const levels = { 1: 'Simple', 2: 'Intermédiaire', 3: 'Avancé' };
const balances = { '-1': 'Léger avantage Gentils', 0: 'Équilibré', 1: 'Léger avantage Méchants' };
const labels = {
  playerLevel: 'Difficulté joueurs',
  storyLevel: 'Difficulté Conteur',
  balance: 'Équilibre',
};
const scales = { playerLevel: levels, storyLevel: levels, balance: balances };
const tokenDirectory = './jetons/';
const tokenFiles = {
  Chef: 'Le chef',
  'Croque-mort': 'Le croque-mort',
  Empathe: "L'empathe",
  Enquêteur: "L'enquêteur",
  Gardien: 'Le gardien',
  Lavandière: 'La lavandière',
  Libraire: 'Le libraire',
  Maire: 'Le maire',
  Mercenaire: 'Le mercenaire',
  Moine: 'Le moine',
  Soldat: 'Le soldat',
  Vierge: 'La vierge',
  Voyante: 'La voyante',
};
const criteria = [...form.querySelectorAll('[data-criterion]')].map((row) => ({
  key: row.dataset.criterion,
  toggle: row.querySelector('input[type="checkbox"]'),
  range: row.querySelector('input[type="range"]'),
  output: row.querySelector('output'),
}));
let shown = null;
let exact = [];
let pool = [];
let active = [];
let showingFallback = false;

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function roleGroup(label, className, roles) {
  const group = node('section', 'group ' + className);
  const list = node('ul', 'chips');
  if (!roles.length) list.append(node('li', 'none', 'Aucun'));
  for (const role of roles) list.append(node('li', '', role));
  group.append(node('h3', '', label), list);
  return group;
}

function description(label, value) {
  const section = node('section');
  section.append(node('h3', '', label), node('p', '', value));
  return section;
}

function bluffTokens(roles) {
  const list = node('ul', 'bluff-tokens');
  for (const role of roles) {
    const item = node('li');
    const token = node('img', 'bluff-token');
    token.alt = '';
    token.src = tokenDirectory + encodeURIComponent(tokenFiles[role] + ' transp.png');
    token.addEventListener('error', () => { token.hidden = true; });
    item.append(token, node('span', '', role));
    list.append(item);
  }
  return list;
}

function requestBluffExit() {
  leaveBluffs.hidden = true;
  confirmBluffExit.hidden = false;
  keepBluffs.focus();
}

function openBluffPresentation() {
  leaveBluffs.hidden = false;
  confirmBluffExit.hidden = true;
  bluffPresentation.showModal();
  bluffTitle.tabIndex = -1;
  bluffTitle.focus();
}

leaveBluffs.addEventListener('click', requestBluffExit);
keepBluffs.addEventListener('click', () => {
  confirmBluffExit.hidden = true;
  leaveBluffs.hidden = false;
  leaveBluffs.focus();
});
document.querySelector('#return-to-grimoire').addEventListener('click', () => bluffPresentation.close());
bluffPresentation.addEventListener('cancel', (event) => {
  event.preventDefault();
  requestBluffExit();
});

function checklist(entry, phase) {
  const section = node('div', 'proposal-body night-body');
  const steps = nightSteps(entry, phase);
  const done = new Set();
  const excluded = new Set();
  let number = phase === 'first' ? 1 : 2;
  const title = node('h3', 'sheet-title');
  const progress = node('p', 'night-progress');
  progress.setAttribute('role', 'status');
  const list = node('ol', 'night-steps');
  const inactive = node('details', 'inactive');
  const inactiveTitle = node('summary');
  const inactiveList = node('ul');
  inactive.append(inactiveTitle, inactiveList);
  const top = node('div', 'night-heading');
  top.append(title, progress);
  section.append(top);
  if (phase === 'first') {
    const preparation = description('Avant de fermer les yeux', entry.preparation);
    preparation.className = 'night-preparation';
    section.append(preparation);
  }
  section.append(node('p', 'night-hint', phase === 'first'
    ? 'Coche chaque étape après l’avoir traitée. Adapte les indices au placement, à l’ivresse et au poison.'
    : 'Coche les étapes traitées ou passées. Écarte un rôle si son action a disparu pour les nuits à venir.'));
  section.append(list, inactive);

  function updateProgress() {
    let remaining = 0;
    for (const row of list.children) {
      const pending = !done.has(row.dataset.role);
      row.classList.toggle('is-next', pending && remaining === 0);
      if (pending) remaining += 1;
    }
    progress.textContent = remaining ? remaining + (remaining === 1 ? ' étape à traiter' : ' étapes à traiter') : 'Nuit terminée';
  }

  function drawSteps() {
    title.textContent = 'Nuit ' + number;
    list.replaceChildren();
    inactiveList.replaceChildren();
    for (const step of steps) {
      if (excluded.has(step.role)) {
        const row = node('li');
        const restore = node('button', 'secondary', 'Rétablir');
        restore.type = 'button';
        restore.setAttribute('aria-label', 'Rétablir ' + step.role);
        restore.addEventListener('click', () => {
          excluded.delete(step.role);
          drawSteps();
          [...list.children].find((item) => item.dataset.role === step.role).querySelector('input').focus();
        });
        row.append(node('span', '', step.role), restore);
        inactiveList.append(row);
        continue;
      }

      const row = node('li', 'night-step');
      row.dataset.role = step.role;
      const label = node('label', 'step-label');
      const box = node('input');
      box.type = 'checkbox';
      box.checked = done.has(step.role);
      box.addEventListener('change', () => {
        if (box.checked) done.add(step.role);
        else done.delete(step.role);
        row.classList.toggle('is-done', box.checked);
        updateProgress();
      });
      label.append(box, node('strong', '', step.role));
      if (step.conditional) label.append(node('span', 'step-tag', 'Si applicable'));
      if (step.drunk) label.append(node('span', 'step-tag', 'Ivrogne'));
      const instruction = step.drunk
        ? step.instruction + ' Simule le réveil de ce rôle. L’Ivrogne n’a aucun pouvoir et peut recevoir une fausse information.'
        : step.instruction;
      row.append(label, node('p', 'step-instruction', instruction));
      row.classList.toggle('is-done', box.checked);
      if (step.removable) {
        const remove = node('button', 'secondary step-remove', 'Écarter');
        remove.type = 'button';
        remove.setAttribute('aria-label', 'Écarter ' + step.role + ' des nuits suivantes');
        remove.addEventListener('click', () => {
          excluded.add(step.role);
          done.delete(step.role);
          drawSteps();
          const next = list.querySelector('.is-next input');
          (next ?? inactiveTitle).focus();
        });
        row.append(remove);
      }
      list.append(row);
    }
    inactive.hidden = excluded.size === 0;
    inactiveTitle.textContent = 'Actions écartées (' + excluded.size + ')';
    updateProgress();
  }

  if (phase === 'later') {
    const next = node('button', 'primary next-night', 'Passer à la nuit suivante');
    next.type = 'button';
    next.addEventListener('click', () => {
      number += 1;
      done.clear();
      drawSteps();
      title.tabIndex = -1;
      title.focus();
    });
    section.append(next);
  }
  drawSteps();
  return section;
}

function resultTabs(sections) {
  const wrapper = node('div', 'tab-area');
  const tablist = node('div', 'tabs');
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Sections de la composition');
  wrapper.append(tablist);
  const tabs = sections.map(([title, panel], index) => {
    const tab = node('button', 'tab', title);
    tab.type = 'button';
    tab.id = 'compo-tab-' + index;
    tab.setAttribute('role', 'tab');
    panel.id = 'compo-panel-' + index;
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => activate(index));
    tablist.append(tab);
    wrapper.append(panel);
    return { tab, panel };
  });
  const bluffTabIndex = tabs.length - 1;
  tabs[bluffTabIndex].tab.setAttribute('aria-haspopup', 'dialog');
  let lastStorytellerTab = 0;

  function activate(selected) {
    if (selected === bluffTabIndex) {
      openBluffPresentation();
      return;
    }
    lastStorytellerTab = selected;
    tabs.forEach(({ tab, panel }, index) => {
      const activeTab = index === selected;
      tab.tabIndex = activeTab ? 0 : -1;
      tab.setAttribute('aria-selected', String(activeTab));
      panel.hidden = !activeTab;
    });
  }

  bluffPresentation.onclose = () => {
    tabs[lastStorytellerTab].tab.focus();
  };
  tablist.addEventListener('keydown', (event) => {
    const index = tabs.findIndex(({ tab }) => tab === event.target);
    if (index < 0) return;
    const destinations = {
      ArrowLeft: index === 0 ? bluffTabIndex : index - 1,
      ArrowRight: index === bluffTabIndex ? 0 : index + 1,
      Home: 0,
      End: bluffTabIndex,
    };
    const selected = destinations[event.key];
    if (selected === undefined) return;
    event.preventDefault();
    tabs[selected].tab.focus();
    if (selected !== bluffTabIndex) activate(selected);
  });
  activate(0);
  return wrapper;
}

function focusResult() {
  const heading = proposal.querySelector('h2');
  heading.tabIndex = -1;
  heading.focus();
}

function showComposition(entry, moveFocus = false, closest = false) {
  if (shown === entry && showingFallback === closest) {
    if (moveFocus) focusResult();
    return;
  }
  shown = entry;
  showingFallback = closest;
  const head = node('header', 'proposal-head');
  head.append(
    node('p', 'eyebrow', entry.players + ' joueurs · Composition ' + entry.id),
    node('h2', '', entry.name),
  );
  const stats = node('ul', 'stats');
  for (const [key, label] of Object.entries(labels)) {
    const stat = node('li');
    stat.append(label + ' · ', node('strong', '', scales[key][entry[key]]));
    stats.append(stat);
  }
  head.append(stats);

  const body = node('div', 'proposal-body');
  if (closest) {
    const differences = active.filter(({ key, value }) => entry[key] !== value)
      .map(({ key }) => labels[key] + ' · ' + scales[key][entry[key]]);
    body.append(node('p', 'notice', 'Critères différents de ta demande — ' + differences.join(' / ') + '.'));
  }

  const groups = node('div', 'role-groups');
  groups.append(
    roleGroup('Villageois', 'good', entry.good),
    roleGroup('Étrangers', 'outsiders', entry.outsiders),
    roleGroup('Méchants', 'evil', entry.evil),
  );
  const points = node('div', 'points');
  points.append(description('Point fort', entry.strength), description('Point faible', entry.weakness));
  body.append(groups, points);
  document.querySelector('#bluff-presentation-tokens').replaceChildren(bluffTokens(entry.bluffs));
  proposal.replaceChildren(head, resultTabs([
    ['Compo', body],
    ['Nuit 1', checklist(entry, 'first')],
    ['Autres nuits', checklist(entry, 'later')],
    ['Bluffs', node('div')],
  ]));
  announcement.textContent = (closest ? 'Proposition la plus proche. ' : 'Composition proposée. ') + entry.name;
  if (moveFocus) focusResult();
}

function showPrompt(headline, message) {
  const empty = node('div', 'empty');
  empty.append(node('h2', '', headline), node('p', '', message));
  proposal.replaceChildren(empty);
  shown = null;
  showingFallback = false;
  return empty;
}

function distance(entry) {
  return active.reduce((sum, { key, value }) => sum + Math.abs(entry[key] - value), 0);
}

function refreshFilters() {
  for (const { key, toggle, range, output } of criteria) {
    const level = scales[key][range.value];
    range.disabled = !toggle.checked;
    output.value = level;
    output.toggleAttribute('data-inactive', !toggle.checked);
    range.setAttribute('aria-valuetext', level);
  }
  active = criteria.filter(({ toggle }) => toggle.checked)
    .map(({ key, range }) => ({ key, value: Number(range.value) }));
  pool = window.catalogue.filter((entry) => entry.players === Number(players.value));
  exact = pool.filter((entry) => distance(entry) === 0);
  const count = exact.length;
  matchCount.textContent = count + (count === 1 ? ' composition correspondante' : ' compositions correspondantes');
}

function propose(entries, closest = false) {
  const alternatives = entries.filter((entry) => entry !== shown);
  const choices = alternatives.length ? alternatives : entries;
  dialog.close();
  showComposition(choices[Math.floor(Math.random() * choices.length)], true, closest);
}

document.querySelector('#new-composition').addEventListener('click', () => {
  noMatch.hidden = true;
  dialog.showModal();
  players.focus();
});
document.querySelector('#close-table').addEventListener('click', () => dialog.close());

form.addEventListener('input', () => {
  refreshFilters();
  noMatch.hidden = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (exact.length) {
    propose(exact);
    return;
  }
  noMatch.hidden = false;
  document.querySelector('#closest').focus();
});
document.querySelector('#closest').addEventListener('click', () => {
  const minimum = Math.min(...pool.map(distance));
  propose(pool.filter((entry) => distance(entry) === minimum), true);
});

refreshFilters();
if (exact.length) showComposition(exact[0]);
else showPrompt('À toi de composer', 'Modifie tes critères ou demande une composition pour ' + players.value + ' joueurs.');
