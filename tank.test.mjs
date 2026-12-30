import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyRequests, drawTank } from './tank.mjs';

const START = Object.freeze({ snacks: 4, pebbles: 2, lightsOn: true, lastSnack: null, applied: Object.freeze([10]) });
const DATE = '2030-01-02';
const issue = (number, title) => ({ number, title });

test('each action changes only its own part of the tank', () => {
  const after = (title) => applyRequests(START, [issue(11, title)], DATE).state;
  assert.deepEqual(after('Feed the axolotl'), { ...START, snacks: 5, lastSnack: DATE, applied: [10, 11] });
  assert.deepEqual(after('Drop a pebble'), { ...START, pebbles: 3, applied: [10, 11] });
  assert.deepEqual(after('Switch the lights'), { ...START, lightsOn: false, applied: [10, 11] });
});

test('a request already counted is closed again but never counted twice', () => {
  const issues = [issue(12, 'Feed the axolotl'), issue(10, 'Feed the axolotl'), issue(11, 'Feed the axolotl')];
  const { state, requests } = applyRequests(START, issues, DATE);
  assert.equal(state.snacks, 6);
  assert.deepEqual(state.applied, [10, 11, 12]);
  assert.deepEqual(requests.map((request) => request.number), [10, 11, 12]);
});

test('an older request reopened after a newer one still counts, once', () => {
  const newer = applyRequests(START, [issue(12, 'Feed the axolotl')], DATE).state;
  const reopened = applyRequests(newer, [issue(11, 'Feed the axolotl')], DATE).state;
  assert.equal(reopened.snacks, 6);
  assert.equal(applyRequests(reopened, [issue(11, 'Feed the axolotl')], DATE).state.snacks, 6);
});

test('a request listed twice in one batch counts once', () => {
  const lights = issue(11, 'Switch the lights');
  const { state, requests } = applyRequests(START, [lights, { ...lights }], DATE);
  assert.deepEqual(state, { ...START, lightsOn: false, applied: [10, 11] });
  assert.equal(requests.length, 1);
});

test('any other issue is left alone', () => {
  const titles = ['feed the axolotl', 'Feed the axolotl ', 'constructor', '$(whoami)'];
  const { state, requests } = applyRequests(START, titles.map((title, i) => issue(20 + i, title)), DATE);
  assert.deepEqual(state, START);
  assert.deepEqual(requests, []);
});

test('the picture follows the state and nothing else', () => {
  assert.equal(drawTank(START), drawTank({ ...START }));
  assert.match(drawTank(START), /SNACKS EATEN: 4</);
  assert.match(drawTank({ ...START, snacks: 0 }), /hungry/);
  for (const change of [{ snacks: 5 }, { pebbles: 3 }, { lightsOn: false }]) {
    assert.notEqual(drawTank({ ...START, ...change }), drawTank(START));
  }
});
