const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
for (const file of ['Core', 'Api', 'Refresh']) {
  vm.runInContext(readFileSync(`dist/${file}.js`, 'utf8'), context);
}
const {Refresh, Blizzard} = context;
const profile = {id: 42, ruleset: {name: 'Normal'}, character_class: {name: 'Mage'}, level: 60};

function run(responses) {
  responses = {'/quests/completed': {quests: []}, ...responses};
  const updates = [];
  const client = {get(_name, path) {
    const response = responses[path];
    if (response && typeof response.category === 'string') throw response;
    return response;
  }};
  let thrown;
  try {
    Refresh.character(client, 'Example Name', update => updates.push(JSON.parse(JSON.stringify(update))));
  } catch (error) {
    thrown = error;
  }
  return {updates, thrown};
}

test('successful sections are independent and uncertain data stays Unknown', () => {
  const result = run({
    '': profile,
    '/equipment': new Blizzard.RequestError('transient', 'temporary'),
    '/professions': {primaries: [{profession: {name: 'Alchemy'}, tiers: [{skill_points: 150}]}]}
  });
  assert.deepEqual(result.updates.map(x => [x.section, x.ok]), [
    ['profile', true], ['equipment', false], ['professions', true], ['attunement', true]
  ]);
  assert.equal(result.updates[2].value, 'Alchemy 150');
});

test('equipment refresh emits gear and reported resistance subtotals together', () => {
  const result = run({
    '': profile,
    '/equipment': {equipped_items: [{slot: {type: 'HEAD'}, name: 'Hat', quality: {type: 'EPIC'}, stats: [
      {type: {type: 'SHADOW_RESISTANCE'}, value: 10},
    ]}]},
    '/professions': {primaries: []},
  });
  assert.deepEqual(result.updates[1].resistances, [0, 0, 0, 10, 0]);
  assert.equal(result.updates[1].value.HEAD, 'Hat');
  assert.equal(result.updates[1].rarities.HEAD, 'EPIC');
});

test('profile failure does not attach other sections to an unverified character', () => {
  const result = run({'': new Blizzard.RequestError('missing', 'not found')});
  assert.deepEqual(result.updates.map(x => [x.section, x.ok]), [
    ['profile', false], ['equipment', false], ['professions', false], ['attunement', false]
  ]);
});

test('quest completion updates attunement independently and rejects conflicting identity', () => {
  const responses = {
    '': profile, '/equipment': {equipped_items: []}, '/professions': {primaries: []},
    '/quests/completed': {character: {id: 42}, quests: [{id: 6602}]},
  };
  assert.equal(run(responses).updates[3].value, true);
  responses['/quests/completed'].character.id = 99;
  const update = run(responses).updates[3];
  assert.equal(update.ok, false);
  assert.match(update.message, /identity/i);
});

test('mapping errors report the specific safe reason to the sheet', () => {
  const result = run({'': {id: 42, ruleset: {name: 'PvP'}}});
  assert.match(result.updates[0].message, /ruleset/i);
});

test('credentials errors stop the affected run', () => {
  const result = run({
    '': profile,
    '/equipment': new Blizzard.RequestError('credentials', 'bad credentials')
  });
  assert.equal(result.thrown.category, 'credentials');
  assert.deepEqual(result.updates.map(x => x.section), ['profile', 'equipment']);
});

test('conflicting character IDs reject section data', () => {
  const result = run({
    '': profile,
    '/equipment': {character: {id: 99}, equipped_items: []},
    '/professions': {primaries: []}
  });
  assert.equal(result.updates[1].ok, false);
  assert.match(result.updates[1].message, /identity/i);
});
