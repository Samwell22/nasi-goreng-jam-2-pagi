// Scene screenshot di balik ?shot=start|play|warung|end. Tiap scene men-stage
// state nyata permainan (bukan mockup): start = layar judul di atas scene +
// dialog intro; play = tengah permainan dengan inventory berisi Nasi Sisa
// Semalam + Telur Ayam; warung = scene 2, Rian di warung Pak Slamet setelah
// dapat tabung gas; end = layar menang dengan piring nasi goreng. Waktu
// animasi (state.t) dipatok supaya frame deterministik untuk seed yang sama.
import { ITEMS, LINES } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

export function stageShot(name, state, rng) {
  void rng;
  state.t = 1.7; // denyut hotspot di tengah siklus, label terbaca jelas
  if (name === 'play') {
    state.screen = SCREEN_PLAY;
    state.got.nasi = true;
    state.got.telur = true;
    state.inventory = [ITEMS.nasi, ITEMS.telur];
    state.elapsed = 47;
    state.dialogue = {
      speaker: 'Rian',
      text: 'Nasi dapat, telur dapat. Tinggal kecap, terus masak di kompor.',
    };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'warung') {
    state.screen = SCREEN_PLAY;
    state.scene = 'warung';
    state.gasOut = true;
    state.slametTalked = true;
    state.gotKorek = true;
    state.gotGas = true;
    state.cratesSearched = true;
    state.got.nasi = true;
    state.got.telur = true;
    state.got.kecap = true;
    state.inventory = [ITEMS.nasi, ITEMS.telur, ITEMS.kecap, ITEMS.gas];
    state.elapsed = 83;
    state.dialogue = LINES.slametThanks;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.screen = SCREEN_WIN;
    state.cooked = true;
    state.won = true;
    state.gasOut = true;
    state.gotGas = true;
    state.got.nasi = true;
    state.got.telur = true;
    state.got.kecap = true;
    state.inventory = [ITEMS.nasgor, ITEMS.gas];
    state.elapsed = 142;
    state.dialogue = LINES.plate;
    return { screen: SCREEN_WIN };
  }
  state.screen = SCREEN_TITLE;
  state.dialogue = LINES.intro;
  return { screen: SCREEN_TITLE };
}
