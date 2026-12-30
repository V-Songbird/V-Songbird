// The aquarium: what each visitor action changes, and how the tank is drawn.
// Everything here is pure, so the same state always gives the same picture.

export const ACTIONS = {
  'Feed the axolotl': {
    apply: (state, date) => ({ ...state, snacks: state.snacks + 1, lastSnack: date }),
    reply: 'The axolotl ate your snack. Thank you!',
  },
  'Drop a pebble': {
    apply: (state) => ({ ...state, pebbles: state.pebbles + 1 }),
    reply: 'Your pebble is on the sand.',
  },
  'Switch the lights': {
    apply: (state) => ({ ...state, lightsOn: !state.lightsOn }),
    reply: 'Click. You switched the lights.',
  },
};

// Applies every new request in order. Requests already applied are returned too, so they can still be closed.
export function applyRequests(state, issues, date) {
  const requests = [...new Map(issues.map((issue) => [issue.number, issue])).values()]
    .filter((issue) => Object.hasOwn(ACTIONS, issue.title))
    .sort((a, b) => a.number - b.number);
  const applied = new Set(state.applied);
  const pending = requests.filter((issue) => !applied.has(issue.number));
  const next = pending.reduce((current, issue) => ACTIONS[issue.title].apply(current, date), state);
  return { state: { ...next, applied: [...state.applied, ...pending.map((issue) => issue.number)] }, requests };
}

const COLORS = { p: '#f7a8c4', f: '#f9c6d8', g: '#d6457f', e: '#2b1b2e', w: '#ffffff', c: '#f27aa5', d: '#a83a68', l: '#fde3ec' };
const AXOLOTL = [
  '..........g.............g..',
  '..........gg...........gg..',
  '...........g.ppppppppp.g...',
  '........gg..ppppppppppp..gg',
  '.........ggpppppppppppppgg.',
  'ff.........ppwepppppwepp...',
  'fpf.....gg.ppeepppppeepp.gg',
  '.fppf.fffggpcpppppppppcpgg.',
  '.fpppppppppppppdddddppp....',
  '..fppppppppppppppppppp.....',
  '...ffpppppppppppppppp......',
  '.....lppppllllllpppp.......',
  '......pp..pp...pp..pp......',
  '......p...p....p...p.......',
];
const PEBBLE_COLORS = ['#8f7f9c', '#d6457f', '#4fb3bf', '#e4572e', '#f7f0dc', '#5b3a8c'];
const VISIBLE_PEBBLES = 40;

const STYLE = `
.swim{animation:swim 18s linear infinite}
.turn{animation:turn 18s steps(1) infinite;transform-origin:67px 35px}
.bob{animation:bob 1.6s steps(4) infinite alternate}
.sway{animation:sway 3s ease-in-out infinite alternate}
.bubble{animation:rise 7s linear infinite}
.worm{animation:fall 9s linear infinite}
@keyframes swim{0%,100%{transform:translate(70px,120px)}25%{transform:translate(330px,90px)}50%{transform:translate(640px,140px)}75%{transform:translate(360px,150px)}}
@keyframes turn{0%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
@keyframes bob{to{transform:translateY(8px)}}
@keyframes sway{from{transform:skewX(-5deg)}to{transform:skewX(5deg)}}
@keyframes rise{from{transform:translateY(0);opacity:.9}to{transform:translateY(-240px);opacity:0}}
@keyframes fall{0%{transform:translateY(-12px)}60%,100%{transform:translateY(226px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.swim{transform:translate(330px,100px)}.worm,.bubble{display:none}}`;

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra && ` ${extra}`}/>`;
const text = (x, y, size, fill, value) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${value}</text>`;

function randomFrom(seed) {
  let value = seed;
  return () => (value = (value * 48271) % 2147483647) / 2147483647;
}

function drawAxolotl(size) {
  return AXOLOTL.flatMap((row, y) =>
    [...row.matchAll(/([^.])\1*/g)].map((run) => rect(run.index * size, y * size, run[0].length * size, size, COLORS[run[1]])),
  ).join('');
}

function drawWater() {
  const bands = ['#0f3d5e', '#11496d', '#14567c', '#17648b', '#1b7299'].map((color, i) => rect(0, i * 56, 840, 56, color));
  const rays = [90, 260, 430, 600, 770].map((x) => `<polygon points="${x},0 ${x + 50},0 ${x - 10},240 ${x - 110},240" fill="#fff" opacity=".05"/>`);
  return [...bands, ...rays].join('');
}

function drawSand(random) {
  const grains = Array.from({ length: 60 }, () =>
    rect(Math.floor(random() * 210) * 4, 246 + Math.floor(random() * 8) * 4, 4, 4, random() > 0.5 ? '#c79f62' : '#f7e2b8'));
  return rect(0, 236, 840, 44, '#e0bd82') + rect(0, 236, 840, 6, '#f0d4a0') + grains.join('');
}

function drawPlants() {
  return [40, 84, 610, 700, 760, 800].map((x, i) => {
    const leaves = Array.from({ length: 8 + ((i * 5) % 9) }, (_, j) =>
      rect(x + (j % 4 < 2 ? 0 : 6), 230 - j * 10, 8, 10, j % 3 ? '#2f9e6d' : '#49c48a'));
    return `<g class="sway" style="transform-origin:${x}px 240px;animation-delay:-${(i * 0.7).toFixed(1)}s">${leaves.join('')}</g>`;
  }).join('');
}

function drawPebbles(count) {
  const random = randomFrom(97);
  return Array.from({ length: Math.min(count, VISIBLE_PEBBLES) }, () => {
    const x = 8 + Math.floor(random() * 203) * 4;
    const y = 240 + Math.floor(random() * 7) * 4;
    const color = PEBBLE_COLORS[Math.floor(random() * PEBBLE_COLORS.length)];
    return rect(x, y, 12, 8, color) + rect(x + 2, y, 4, 2, '#fff', 'opacity=".5"');
  }).join('');
}

function drawBubbles(random) {
  return Array.from({ length: 12 }, () =>
    `<rect class="bubble" x="${40 + Math.floor(random() * 760)}" y="236" width="8" height="8" fill="none" stroke="#bfe9f5" stroke-width="2" style="animation-delay:-${(random() * 7).toFixed(1)}s"/>`).join('');
}

const drawCave = (lightsOn) =>
  rect(500, 212, 60, 28, '#7a6a86') + rect(508, 200, 40, 14, '#8f7f9c') + rect(520, 218, 20, 22, lightsOn ? '#3a2d47' : '#ffd87a');

const drawWorm = () =>
  `<g class="worm">${rect(420, 0, 6, 6, '#e4572e')}${rect(426, 4, 6, 6, '#e4572e')}${rect(432, 0, 6, 6, '#ff7d55')}</g>`;

function drawSigns(state) {
  const panel = 'opacity=".8"';
  return rect(16, 16, 270, 50, '#08263c', panel)
    + text(30, 38, 16, '#fff', "HI, I'M SONGBIRD")
    + text(30, 56, 11, '#a8dcec', 'I make games and creative tools')
    + rect(620, 16, 204, 66, '#08263c', panel)
    + text(634, 36, 12, '#fff', `SNACKS EATEN: ${state.snacks}`)
    + text(634, 54, 12, '#fff', `PEBBLES: ${state.pebbles}`)
    + text(634, 72, 11, '#a8dcec', state.lastSnack ? `last snack: ${state.lastSnack}` : 'no snacks yet: hungry!');
}

export function drawTank(state) {
  const random = randomFrom(7);
  const title = `An axolotl in its tank. Snacks eaten: ${state.snacks}. Pebbles: ${state.pebbles}. Lights ${state.lightsOn ? 'on' : 'off'}.`;
  const body = [
    drawWater(),
    drawSand(random),
    drawPebbles(state.pebbles),
    drawPlants(),
    drawBubbles(random),
    state.lightsOn ? '' : rect(0, 0, 840, 280, '#020a18', 'opacity=".66"'),
    drawCave(state.lightsOn),
    `<g class="swim"><g class="turn"><g class="bob">${drawAxolotl(5)}</g></g></g>`,
    state.snacks ? drawWorm() : '',
    drawSigns(state),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 280" width="840" height="280" role="img" aria-label="${title}" shape-rendering="crispEdges" font-family="ui-monospace,Consolas,Menlo,monospace" font-weight="700"><title>${title}</title><style>${STYLE}</style>${body}</svg>\n`;
}
