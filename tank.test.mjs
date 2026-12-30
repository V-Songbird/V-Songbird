import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyRequests, drawTank } from './tank.mjs';

const START = Object.freeze({ snacks: 4, pebbles: 2, lightsOn: true, lastSnack: null, lastIssue: 10 });
const DATE = '2030-01-02';
const issue = (number, title) => ({ number, title });

test('each action changes only its own part of the tank', () => {
  const after = (title) => applyRequests(START, [issue(11, title)], DATE).state;
  assert.deepEqual(after('Feed the axolotl'), { ...START, snacks: 5, lastSnack: DATE, lastIssue: 11 });
  assert.deepEqual(after('Drop a pebble'), { ...START, pebbles: 3, lastIssue: 11 });
  assert.deepEqual(after('Switch the lights'), { ...START, lightsOn: false, lastIssue: 11 });
});

test('a request already counted is closed again but never counted twice', () => {
  const issues = [issue(12, 'Feed the axolotl'), issue(10, 'Feed the axolotl'), issue(11, 'Feed the axolotl')];
  const { state, requests } = applyRequests(START, issues, DATE);
  assert.equal(state.snacks, 6);
  assert.equal(state.lastIssue, 12);
  assert.deepEqual(requests.map((request) => request.number), [10, 11, 12]);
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
