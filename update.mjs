// Answers every open request: updates the tank, publishes it, then closes the issues.
// It always handles the whole queue, so a skipped or failed run loses nothing.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { ACTIONS, applyRequests, drawTank } from './tank.mjs';

const run = (command, ...args) => execFileSync(command, args, { encoding: 'utf8' });
const save = (state) => {
  writeFileSync('state.json', `${JSON.stringify(state, null, 2)}\n`);
  writeFileSync('aquarium.svg', drawTank(state));
};

const before = JSON.parse(readFileSync('state.json', 'utf8'));

if (process.argv.includes('--draw')) {
  save(before);
} else {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new Error('Set GITHUB_REPOSITORY to owner/name, or use --draw to only redraw the tank.');
  const issues = JSON.parse(run('gh', 'issue', 'list', '--repo', repo, '--state', 'open', '--limit', '100000', '--json', 'number,title'));
  const { state, requests } = applyRequests(before, issues, new Date().toISOString().slice(0, 10));

  if (state.applied.length !== before.applied.length) {
    save(state);
    run('git', 'add', 'state.json', 'aquarium.svg');
    run('git', 'commit', '-m', 'Update the tank');
    run('git', 'push');
  }
  const failed = [];
  for (const { number, title } of requests) {
    try {
      // Close first: a retry after a failed close must not repeat the reply.
      run('gh', 'issue', 'close', String(number), '--repo', repo);
      run('gh', 'issue', 'comment', String(number), '--repo', repo, '--body', `${ACTIONS[title].reply} The tank shows it within a few minutes.`);
    } catch {
      failed.push(number);
    }
  }
  console.log(`Closed ${requests.length - failed.length} of ${requests.length} request(s).`);
  if (failed.length) throw new Error(`Not confirmed closed or answered. The next run retries any still open: ${failed.join(', ')}`);
}
