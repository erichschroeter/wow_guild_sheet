const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(readFileSync('dist/Core.js', 'utf8'), context);
const core = context.Core;
const plain = value => JSON.parse(JSON.stringify(value));

test('names require two parts and preserve Unicode when building the slug', () => {
  assert.equal(core.slug('  Élise   Example '), '%C3%A9lise-example');
  assert.throws(() => core.slug('Solo'), /two/);
  assert.throws(() => core.slug('a b c'), /two/);
});

test('profile mapping requires a Normal ruleset and does not invent missing fields', () => {
  assert.deepEqual(plain(core.profile({id: 42, ruleset: {name: 'Normal'}, character_class: {name: 'Mage'}, level: 60})),
    {id: 42, className: 'Mage', level: 60});
  assert.throws(() => core.profile({id: 42, ruleset: {name: 'PvP'}}), /ruleset/);
  assert.throws(() => core.profile({ruleset: {name: 'Normal'}}), /identity/);
});

test('maps US-English localized names returned by Forever', () => {
  assert.deepEqual(plain(core.profile({
    id: 42, ruleset: {name: {en_US: 'Normal'}},
    character_class: {name: {en_US: 'Mage'}}, level: 60,
  })), {id: 42, className: 'Mage', level: 60});
  assert.equal(core.equipment({equipped_items: [{slot: {type: 'HEAD'}, name: {en_US: 'Example Hat'}}]}).HEAD, 'Example Hat');
  assert.equal(core.professions({primaries: [{profession: {name: {en_US: 'Alchemy'}}, tiers: [{skill_points: 150}]}]}), 'Alchemy 150');
  assert.throws(() => core.profile({id: 42, ruleset: {name: {fr_FR: 'Normal'}}}), /ruleset/);
  assert.equal(core.equipment({equipped_items: [{slot: {type: 'HEAD'}, name: {fr_FR: 'Example'}}]}).HEAD, 'Unknown');
});

test('profession and equipment mappings do not treat absent data as zero', () => {
  assert.equal(core.professions({primaries: [{profession: {name: 'Alchemy'}, tiers: [{skill_points: 150}]}]}), 'Alchemy 150');
  assert.equal(core.professions({}), 'Unknown');
  const gear = plain(core.equipment({equipped_items: [{slot: {type: 'HEAD'}, name: 'Example Hat'}]}));
  assert.equal(gear.HEAD, 'Example Hat');
  assert.equal(gear.CHEST, 'Unknown');
  assert.throws(() => core.equipment({}), /equipment/i);
});

test('maps equipment rarity types by slot and leaves missing quality unknown', () => {
  const rarities = core.equipmentRarities({equipped_items: [
    {slot: {type: 'HEAD'}, quality: {type: 'LEGENDARY', name: 'Legendary'}},
    {slot: {type: 'CHEST'}, quality: {type: 'EPIC', name: 'Epic'}},
    {slot: {type: 'FEET'}},
  ]});
  assert.equal(rarities.HEAD, 'LEGENDARY');
  assert.equal(rarities.CHEST, 'EPIC');
  assert.equal(rarities.FEET, null);
});

test('item identities distinguish equipment variants and reject malformed identities', () => {
  const refs = core.equipmentItemReferences({equipped_items: [
    {slot: {type: 'HEAD'}, item: {id: 42}, context: 1, bonus_list: [3]},
    {slot: {type: 'CHEST'}, item: {id: 42}, context: 1, bonus_list: [4]},
    {slot: {type: 'FEET'}, item: {id: 0}},
  ]});
  assert.notEqual(refs.HEAD.identity, refs.CHEST.identity);
  assert.equal(refs.FEET.identity, null);
});

test('sums reported resistance stats without confusing damage bonuses', () => {
  const data = {equipped_items: [
    {stats: [
      {type: {type: 'SHADOW_RESISTANCE'}, value: 10},
      {type: {type: 'FIRE_RESISTANCE'}, value: 4},
      {type: {type: 'BONUS_STAT_FIRE_DAMAGE_DONE'}, value: 23},
    ]},
    {stats: [
      {type: {type: 'SHADOW_RESISTANCE'}, value: 5},
      {type: {type: 'FROST_RESISTANCE'}, value: 7},
    ]},
    {},
  ]};
  assert.deepEqual(plain(core.gearResistances(data)), [4, 7, 0, 15, 0]);
});

test('distinguishes missing and malformed resistance data from a reported zero', () => {
  assert.deepEqual(plain(core.gearResistances({equipped_items: [{}, {}]})), [null, null, null, null, null]);
  assert.deepEqual(plain(core.gearResistances({equipped_items: [{stats: [
    {type: {type: 'SHADOW_RESISTANCE'}, value: 10},
    {type: {type: 'SHADOW_RESISTANCE'}, value: 'bad'},
    {type: {type: 'NATURE_RESISTANCE'}, value: 3},
  ]}]})), [0, 0, 3, null, 0]);
  assert.throws(() => core.gearResistances({}), /equipment/i);
});

test('attunement reflects reported completion of either final quest', () => {
  assert.equal(core.onyxiaAttuned({quests: [{id: 6502}]}), true);
  assert.equal(core.onyxiaAttuned({quests: [{id: 6602}]}), true);
  assert.equal(core.onyxiaAttuned({quests: [{id: 6501}]}), false);
  assert.equal(core.onyxiaAttuned({quests: []}), false);
  assert.throws(() => core.onyxiaAttuned({}), /quests/i);
  assert.throws(() => core.onyxiaAttuned({quests: [{name: 'Missing ID'}]}), /quests/i);
});

test('retry classification distinguishes credentials and transient failures', () => {
  assert.equal(core.httpCategory(401), 'credentials');
  assert.equal(core.httpCategory(403), 'credentials');
  assert.equal(core.httpCategory(429), 'transient');
  assert.equal(core.httpCategory(503), 'transient');
  assert.equal(core.httpCategory(404), 'missing');
});

test('old, missing, and invalid timestamps are expired; future timestamps are not fresh', () => {
  const now = Date.parse('2026-12-07T00:00:00Z');
  assert.equal(core.expired('2026-11-06T00:00:00Z', now), true);
  assert.equal(core.expired('', now), true);
  assert.equal(core.expired('bad', now), true);
  assert.equal(core.expired('2026-12-08T00:00:00Z', now), true);
  assert.equal(core.expired('2026-12-06T00:00:00Z', now), false);
});
