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
