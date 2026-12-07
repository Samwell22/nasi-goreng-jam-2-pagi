// "Nasi Goreng Jam 2 Pagi" — satu scene kamar kos, point-and-click.
// Semua angka tuning dan warna di satu tempat. Playfield logis 1280x720;
// renderer menskalakannya ke jendela. Tidak ada Date.now/Math.random di render.
export const FIELD = { width: 1280, height: 720 };

// Lantai mulai di y ini; strip inventory di bawah, kotak dialog di atasnya.
export const FLOOR_Y = 500;
export const DIALOG_Y = 544;
export const DIALOG_H = 92;
export const INV_Y = 640;
export const INV_H = 80;

export const STEP = 1 / 60;

export const PALETTE = {
  backdrop: '#14101c',
  wall: '#5d6b4f', // hijau pudar dinding kos
  wallDark: '#4a563f',
  wallLight: '#6d7d5c',
  floor: '#8a6f56', // ubin cokelat hangat
  floorLine: '#775e47',
  floorTile: '#96795f',
  lampGlow: '#ffd98a',
  lampLight: 'rgba(255, 214, 130, 0.16)',
  night: '#1d2440', // langit malam di jendela
  nightLight: '#2c3a6b',
  moon: '#ffe9a8',
  wood: '#7a5233',
  woodDark: '#5f3f26',
  woodLight: '#96683f',
  fridge: '#cfd8dc',
  fridgeDark: '#9fb0b8',
  cooker: '#e8e4da',
  cookerDark: '#b9b2a2',
  poster: '#f4ead2',
  posterRed: '#c0392b',
  mattress: '#b8574f',
  mattressDark: '#96443d',
  blanket: '#3f6d8e',
  skin: '#e8b98a',
  skinDark: '#c98f5f',
  hair: '#241a12',
  shirt: '#f2ede2',
  sarung: '#2e6b4f',
  sarungLine: '#d8c26a',
  pants: '#3a3f4a',
  cat: '#e8913a',
  catDark: '#c96f1e',
  catBelly: '#f7d9a8',
  panel: '#241d18',
  panelEdge: '#4a3a28',
  dialogBg: 'rgba(24, 18, 14, 0.94)',
  dialogEdge: '#6b5233',
  text: '#f5ecd7',
  muted: '#c9b896',
  accent: '#ffb347',
  hotspot: '#ffd76a',
  hotspotBg: 'rgba(20, 14, 8, 0.78)',
  invBg: '#2b2118',
  invEdge: '#57432c',
  invSlot: '#3a2d1e',
  invSlotGot: '#54401f',
  titleBg: 'rgba(16, 10, 8, 0.72)',
  button: '#c0392b',
  buttonEdge: '#8e2a20',
  buttonText: '#fff3d6',
  winBg: 'rgba(20, 12, 6, 0.82)',
  eggWhite: '#fdf6e3',
  yolk: '#f5a623',
  kecap: '#4a1f0d',
  plate: '#f2ede2',
  nasgor: '#e8a34c',
  rice: '#f6f1e3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Hotspot: rect di scene + label yang selalu terlihat. id dipakai logika klik.
export const HOTSPOTS = [
  { id: 'window', label: 'Jendela', x: 80, y: 55, w: 220, h: 185 },
  { id: 'cooker', label: 'Rice Cooker', x: 448, y: 352, w: 116, h: 118 },
  { id: 'fridge', label: 'Kulkas Mini', x: 1108, y: 296, w: 116, h: 224 },
  { id: 'stove', label: 'Kompor', x: 872, y: 356, w: 140, h: 76 },
  { id: 'drawer', label: 'Laci Dapur', x: 872, y: 448, w: 150, h: 66 },
  { id: 'mochi', label: 'Mochi si Kucing', x: 296, y: 436, w: 116, h: 72 },
  { id: 'galon', label: 'Galon', x: 16, y: 462, w: 66, h: 96 },
  // Muncul setelah nasi goreng jadi; diklik untuk makan dan menang.
  { id: 'plate', label: 'Piring Nasi Goreng', x: 1022, y: 384, w: 88, h: 48, needsCooked: true },
];

export const ITEMS = {
  nasi: { id: 'nasi', name: 'Nasi Sisa Semalam', short: 'Nasi' },
  telur: { id: 'telur', name: 'Telur Ayam', short: 'Telur' },
  kecap: { id: 'kecap', name: 'Kecap Manis', short: 'Kecap' },
  nasgor: { id: 'nasgor', name: 'Nasi Goreng', short: 'Nasgor' },
};

// Dialog ditulis tangan, humor kos. Speaker 'Rian' atau 'Mochi'.
export const LINES = {
  intro: { speaker: 'Rian', text: 'Jam 2 pagi. Perut bunyi kayak knalpot motor tetangga. Warung tutup, dompet tinggal tujuh ribu.' },
  cooker: { speaker: 'Rian', text: 'Nasi sisa semalam. Dingin, keras, tapi ini harta karun. Anak kos pantang buang nasi.' },
  cookerEmpty: { speaker: 'Rian', text: 'Rice cooker-nya sudah kosong. Tinggal bau nasi gosong dan penyesalan.' },
  fridge: { speaker: 'Rian', text: 'Telur ayam, satu butir, sendirian di kulkas. Kayak aku. Tapi ini protein, bukan curhat.' },
  fridgeEmpty: { speaker: 'Rian', text: 'Kulkasnya sekarang isinya cuma lampu dan angin dingin.' },
  drawer: { speaker: 'Rian', text: 'Kecap manis. Tinggal setetes di ujung botol... tapi setetes itu harga diri.' },
  drawerEmpty: { speaker: 'Rian', text: 'Laci dapur isinya cuma sendok bengkok dan bungkus mi instan kosong.' },
  galon: { speaker: 'Rian', text: "Galon bunyi 'gluk' terakhir kalinya. Air tinggal seteguk, harga diri tinggal segini." },
  window1: { speaker: 'Rian', text: 'Lampu kos sebelah masih nyala. Tetangga juga belum tidur... atau dia juga lagi lapar.' },
  window2: { speaker: 'Rian', text: 'Di luar gelap, di dalam lapar. Kombinasi klasik anak kos jam 2 pagi.' },
  cooked: { speaker: 'Rian', text: 'Api nyala. Wok hei KW super... NASI GORENG JADI! Wanginya sampai kos sebelah.' },
  stoveHint: { speaker: 'Rian', text: 'Piringnya sudah di atas meja dapur. Makan dulu, mikir belakangan.' },
  plate: { speaker: 'Rian', text: 'Satu suap... dua suap... KENYANG! Jam 2 pagi, tapi hidup terasa benar lagi.' },
  mochi: [
    { speaker: 'Mochi', text: 'Meong.' },
    { speaker: 'Rian', text: 'Jangan liatin gitu. Ini buat manusia.' },
    { speaker: 'Mochi', text: 'Meong meong.' },
    { speaker: 'Rian', text: 'Iya iya, nanti kubagi sebutir. Sebutir nasi, bukan sebutir telur.' },
    { speaker: 'Mochi', text: '...' },
    { speaker: 'Rian', text: 'Dia pura-pura tidur. Padahal tadi ekornya goyang.' },
  ],
};

export function missingList(state) {
  const missing = [];
  if (!state.got.nasi) missing.push('nasi');
  if (!state.got.telur) missing.push('telur');
  if (!state.got.kecap) missing.push('kecap');
  return missing;
}

export function stoveMissingLine(state) {
  const missing = missingList(state);
  const names = { nasi: 'nasi sisa', telur: 'telur', kecap: 'kecap' };
  const list = missing.map((m) => names[m]).join(', ');
  return {
    speaker: 'Rian',
    text: `Belum bisa masak. Kurang: ${list}. Nasi goreng tanpa ${names[missing[0]]} itu cuma nasi sedih.`,
  };
}
