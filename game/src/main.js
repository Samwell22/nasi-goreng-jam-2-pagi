// Boot + loop "Nasi Goreng Jam 2 Pagi". Dua scene point-and-click:
// scene 1 kamar kos: klik hotspot -> dialog + (kadang) item masuk
// inventory; kumpulkan nasi + telur + kecap, lalu masak di kompor —
// tapi gas habis di tengah jalan. Scene 2 warung Pak Slamet: bantu
// cari koreknya yang hilang, pinjam tabung gas cadangan, pulang,
// masak sampai jadi, makan dari piring -> menang.
// ?seed=N menaruh seed. ?shot=start|play|end (dengan &seed=N) men-stage
// scene itu, melukisnya dua kali, lalu set window.__shotReady.
import { FIELD, HOTSPOTS, HOTSPOTS2, ITEMS, LINES, STEP, stoveMissingLine } from './config.js';
import { createRandom } from './random.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;
const rng = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

export function createState() {
  return {
    screen: SCREEN_TITLE,
    scene: 'kos',
    t: 0,
    elapsed: 0,
    got: { nasi: false, telur: false, kecap: false },
    cooked: false,
    cooking: false,
    won: false,
    gasOut: false,
    slametTalked: false,
    gotKorek: false,
    gotGas: false,
    cratesSearched: false,
    inventory: [],
    dialogue: LINES.intro,
    mochiCount: 0,
    windowCount: 0,
    titleButton: null,
    winButton: null,
  };
}

const state = createState();

// ---- suara: blip kecil WebAudio, gagal diam-diam ----
let audioCtx = null;
function blip() {
  try {
    audioCtx = audioCtx ?? new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.13);
  } catch {
    // Tanpa audio pun game tetap jalan.
  }
}

function say(line) {
  state.dialogue = line;
  status.textContent = `${line.speaker}: ${line.text}`;
}

function collect(id) {
  state.got[id] = true;
  state.inventory.push(ITEMS[id]);
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function handleHotspot(id) {
  blip();
  switch (id) {
    case 'cooker':
      if (!state.got.nasi) {
        collect('nasi');
        say(LINES.cooker);
      } else say(LINES.cookerEmpty);
      break;
    case 'fridge':
      if (!state.got.telur) {
        collect('telur');
        say(LINES.fridge);
      } else say(LINES.fridgeEmpty);
      break;
    case 'drawer':
      if (!state.got.kecap) {
        collect('kecap');
        say(LINES.drawer);
      } else say(LINES.drawerEmpty);
      break;
    case 'galon':
      say(LINES.galon);
      break;
    case 'window':
      state.windowCount += 1;
      say(state.windowCount % 2 === 1 ? LINES.window1 : LINES.window2);
      break;
    case 'mochi': {
      const line = LINES.mochi[state.mochiCount % LINES.mochi.length];
      state.mochiCount += 1;
      say(line);
      break;
    }
    case 'stove': {
      if (state.cooked) {
        say(LINES.stoveHint);
        break;
      }
      if (state.got.nasi && state.got.telur && state.got.kecap) {
        if (!state.gasOut) {
          // Peristiwa tengah masak: gas habis, pintu kos terbuka ke scene 2.
          state.gasOut = true;
          say(LINES.gasOut);
          break;
        }
        if (!state.gotGas) {
          say(LINES.stoveNoGas);
          break;
        }
        state.cooked = true;
        state.cooking = true;
        state.inventory = state.inventory.filter((item) => item.id !== 'nasi' && item.id !== 'telur' && item.id !== 'kecap');
        state.inventory.push(ITEMS.nasgor);
        say(LINES.cookedGas);
        // Api padam setelah sejenak; pakai waktu game, bukan Date.now.
        state.cookUntil = state.t + 1.2;
      } else say(stoveMissingLine(state));
      break;
    }
    case 'plate':
      if (state.cooked && !state.won) {
        state.won = true;
        state.screen = SCREEN_WIN;
        say(LINES.plate);
      }
      break;
    case 'pintu':
      state.scene = 'warung';
      say(LINES.warungIntro);
      break;
    case 'slamet':
      if (state.gotGas) say(LINES.slametAfter);
      else if (state.gotKorek) {
        // Serahkan korek, terima tabung gas cadangan.
        state.gotGas = true;
        state.inventory = state.inventory.filter((item) => item.id !== 'korek');
        state.inventory.push(ITEMS.gas);
        say(LINES.slametThanks);
      } else if (state.slametTalked) say(LINES.slametHint);
      else {
        state.slametTalked = true;
        say(LINES.slamet1);
      }
      break;
    case 'crates':
      if (!state.cratesSearched) {
        state.cratesSearched = true;
        state.gotKorek = true;
        state.inventory.push(ITEMS.korek);
        say(LINES.cratesFound);
      } else say(LINES.cratesEmpty);
      break;
    case 'etalase':
      say(LINES.etalase);
      break;
    case 'motor':
      say(LINES.motor);
      break;
    case 'pulang':
      state.scene = 'kos';
      say(state.gotGas ? LINES.pulangGas : LINES.pulangNoGas);
      break;
    default:
      break;
  }
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function handleClick(event) {
  const { x, y } = toLogical(event);
  if (state.screen === SCREEN_TITLE) {
    if (state.titleButton && inRect(x, y, state.titleButton)) {
      blip();
      state.screen = SCREEN_PLAY;
      say(LINES.intro);
      status.textContent = 'Main. Klik benda di kamar untuk mengumpulkan bahan nasi goreng.';
    }
    return;
  }
  if (state.screen === SCREEN_WIN) {
    if (state.winButton && inRect(x, y, state.winButton)) {
      blip();
      const fresh = createState();
      Object.assign(state, fresh);
      state.screen = SCREEN_PLAY;
      say(LINES.intro);
    }
    return;
  }
  const list = state.scene === 'warung' ? HOTSPOTS2 : HOTSPOTS;
  for (const hs of list) {
    if (hs.needsCooked && !state.cooked) continue;
    if (hs.needsGasOut && !state.gasOut) continue;
    if (inRect(x, y, hs)) {
      handleHotspot(hs.id);
      return;
    }
  }
}

canvas.addEventListener('pointerdown', handleClick);
window.addEventListener('keydown', (event) => {
  if ((event.code === 'Space' || event.code === 'Enter') && state.screen !== SCREEN_PLAY) {
    event.preventDefault();
    if (state.screen === SCREEN_TITLE) {
      state.screen = SCREEN_PLAY;
      say(LINES.intro);
    } else if (state.screen === SCREEN_WIN) {
      const fresh = createState();
      Object.assign(state, fresh);
      state.screen = SCREEN_PLAY;
      say(LINES.intro);
    }
  }
});

function runShot(name) {
  const scene = stageShot(name, state, rng);
  void scene;
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    state.t += dt;
    if (state.screen === SCREEN_PLAY) {
      state.elapsed += dt;
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        if (state.cooking && state.cookUntil !== undefined && state.t >= state.cookUntil) state.cooking = false;
      }
    }
    renderer.draw(state);
  }
  status.textContent = 'Nasi Goreng Jam 2 Pagi. Klik MULAI untuk main.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
