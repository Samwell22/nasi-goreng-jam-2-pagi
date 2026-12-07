// Drawing only: state in, pixels out. Playfield logis 1280x720, diskalakan ke
// jendela. Semua gambar digambar vektor di canvas, tanpa aset eksternal.
// Animasi denyut hotspot memakai state.t (waktu terakumulasi), jadi render
// deterministik untuk seed/shot yang sama.
import { DIALOG_H, DIALOG_Y, FIELD, FONT, HOTSPOTS, HOTSPOTS2, INV_H, INV_Y, ITEMS, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const DIALOG_X = 16;
const DIALOG_W = FIELD.width - 32;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, weight) {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function wrapText(value, maxWidth, size) {
    ctx.font = font(size);
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  // ---- scene ----

  function drawWall() {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 0, FIELD.width, 500);
    // belang cat pudar
    ctx.fillStyle = PALETTE.wallLight;
    ctx.fillRect(0, 0, FIELD.width, 8);
    ctx.fillStyle = PALETTE.wallDark;
    ctx.fillRect(0, 492, FIELD.width, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.ellipse(180, 330, 120, 90, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1050, 150, 150, 80, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // cahaya lampu kuning hangat dari atas
    const glow = ctx.createRadialGradient(640, 40, 20, 640, 40, 620);
    glow.addColorStop(0, 'rgba(255, 216, 130, 0.28)');
    glow.addColorStop(1, 'rgba(255, 216, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, 500);
    // lampu gantung
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(640, 0);
    ctx.lineTo(640, 46);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.beginPath();
    ctx.moveTo(612, 46);
    ctx.lineTo(668, 46);
    ctx.lineTo(654, 78);
    ctx.lineTo(626, 78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(640, 82, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFloor() {
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 500, FIELD.width, 140);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 500);
      ctx.lineTo(x, 640);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 570);
    ctx.lineTo(FIELD.width, 570);
    ctx.stroke();
    ctx.fillStyle = PALETTE.floorTile;
    for (let i = 0; i < 16; i += 2) {
      ctx.fillRect(i * 80 + 4, 504, 72, 62);
      ctx.fillRect(i * 80 + 84, 574, 72, 62);
    }
    // karpet kecil di tengah
    ctx.fillStyle = '#7d2e2e';
    rr(ctx, 560, 540, 260, 84, 10);
    ctx.fill();
    ctx.strokeStyle = '#d8c26a';
    ctx.lineWidth = 3;
    rr(ctx, 572, 550, 236, 64, 8);
    ctx.stroke();
  }

  function drawWindow(state) {
    const x = 80, y = 55, w = 220, h = 185;
    ctx.fillStyle = '#3a2c1c';
    rr(ctx, x - 8, y - 8, w + 16, h + 16, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.night;
    ctx.fillRect(x, y, w, h);
    // bintang
    ctx.fillStyle = '#fff8d0';
    const stars = [[30, 30], [90, 18], [150, 44], [190, 22], [60, 80], [170, 90], [120, 70]];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // bulan
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(x + 165, y + 55, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.night;
    ctx.beginPath();
    ctx.arc(x + 155, y + 48, 21, 0, Math.PI * 2);
    ctx.fill();
    // rumah tetangga yang lampunya masih nyala
    ctx.fillStyle = '#0f1428';
    ctx.fillRect(x + 18, y + 128, 84, 57);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(x + 30, y + 142, 16, 16);
    ctx.fillRect(x + 62, y + 142, 16, 16);
    ctx.fillStyle = '#0f1428';
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 130);
    ctx.lineTo(x + 60, y + 108);
    ctx.lineTo(x + 108, y + 130);
    ctx.closePath();
    ctx.fill();
    // gorden
    ctx.fillStyle = '#8e4a3a';
    ctx.fillRect(x, y, 26, h);
    ctx.fillRect(x + w - 26, y, 26, h);
    // kusen
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    void state;
  }

  function drawDoor(state) {
    // Pintu kos: hanya terlihat setelah gas habis (jalan ke warung).
    if (!state.gasOut) return;
    const x = 316, y = 260, w = 90, h = 240;
    ctx.fillStyle = '#3a2c1c';
    rr(ctx, x - 8, y - 8, w + 16, h + 16, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.stallWood;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.stallWoodDark;
    ctx.lineWidth = 2;
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (w / 3) * i, y);
      ctx.lineTo(x + (w / 3) * i, y + h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    // gagang + kertas tempel "WARUNG ->"
    ctx.fillStyle = '#d8c26a';
    ctx.beginPath();
    ctx.arc(x + w - 14, y + h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.poster;
    ctx.fillRect(x + 8, y + 18, 74, 30);
    ctx.fillStyle = '#c0392b';
    ctx.font = font(11, 'bold');
    ctx.textAlign = 'center';
    ctx.fillText('WARUNG ->', x + w / 2, y + 37);
  }

  function drawPoster() {
    ctx.fillStyle = PALETTE.poster;
    rr(ctx, 560, 60, 150, 110, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.posterRed;
    ctx.lineWidth = 3;
    rr(ctx, 566, 66, 138, 98, 3);
    ctx.stroke();
    text('JANGAN LUPA', 635, 96, 17, PALETTE.posterRed, 'center', 'bold');
    text('BAYAR KOS', 635, 118, 17, PALETTE.posterRed, 'center', 'bold');
    text('jatuh tempo tgl 5', 635, 142, 13, '#5a4632', 'center');
    text('(sudah lewat 2 hari)', 635, 160, 11, '#8a6f56', 'center');
  }

  function drawCalendar() {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(730, 70, 74, 96);
    ctx.fillStyle = PALETTE.posterRed;
    ctx.fillRect(730, 70, 74, 24);
    text('DES', 767, 88, 13, '#fff3d6', 'center', 'bold');
    text('7', 767, 132, 30, '#3a2c1c', 'center', 'bold');
    text('jam 02.00', 767, 154, 11, '#8a6f56', 'center');
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(744, 62, 6, 16);
    ctx.fillRect(784, 62, 6, 16);
  }

  function drawMattress() {
    // kasur lipat + selimut + bantal (disisakan ruang untuk pintu kos)
    ctx.fillStyle = PALETTE.mattressDark;
    rr(ctx, 56, 452, 260, 68, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.mattress;
    rr(ctx, 56, 440, 260, 60, 10);
    ctx.fill();
    ctx.strokeStyle = '#7d3a34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, 470);
    ctx.lineTo(316, 470);
    ctx.stroke();
    // bantal
    ctx.fillStyle = '#efe6d0';
    rr(ctx, 76, 428, 90, 34, 12);
    ctx.fill();
    // selimut terlipat
    ctx.fillStyle = PALETTE.blanket;
    rr(ctx, 180, 452, 130, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#35617d';
    ctx.fillRect(180, 452, 130, 10);
  }

  function drawMochi(state) {
    const x = 330, y = 436;
    const bob = Math.sin(state.t * 1.4) * 1.5; // napas tidur
    // ekor
    ctx.strokeStyle = PALETTE.catDark;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 96, y + 44);
    ctx.quadraticCurveTo(x + 118, y + 30 + bob, x + 108, y + 12 + bob);
    ctx.stroke();
    // badan meringkuk
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.ellipse(x + 52, y + 42, 52, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.catBelly;
    ctx.beginPath();
    ctx.ellipse(x + 52, y + 52, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // kepala
    ctx.fillStyle = PALETTE.cat;
    ctx.beginPath();
    ctx.arc(x + 18, y + 26, 24, 0, Math.PI * 2);
    ctx.fill();
    // telinga
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 10);
    ctx.lineTo(x + 8, y - 8);
    ctx.lineTo(x + 18, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 4);
    ctx.lineTo(x + 32, y - 8);
    ctx.lineTo(x + 36, y + 10);
    ctx.closePath();
    ctx.fill();
    // mata tertutup (tidur) + kumis
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 10, y + 24, 5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 34);
    ctx.lineTo(x - 12, y + 30);
    ctx.moveTo(x + 2, y + 38);
    ctx.lineTo(x - 12, y + 42);
    ctx.stroke();
    // belang
    ctx.fillStyle = PALETTE.catDark;
    ctx.beginPath();
    ctx.ellipse(x + 52, y + 16, 16, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 78, y + 26, 10, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTableAndCooker(state) {
    // meja kecil
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(436, 428, 12, 92);
    ctx.fillRect(596, 428, 12, 92);
    ctx.fillStyle = PALETTE.wood;
    rr(ctx, 424, 414, 200, 18, 4);
    ctx.fill();
    // rice cooker
    const x = 448, y = 352;
    ctx.fillStyle = PALETTE.cookerDark;
    rr(ctx, x, y + 52, 116, 14, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.cooker;
    rr(ctx, x + 4, y + 8, 108, 48, 14);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    rr(ctx, x + 4, y + 8, 108, 14, 7);
    ctx.fill();
    // tutup + tombol
    ctx.fillStyle = PALETTE.cookerDark;
    ctx.beginPath();
    ctx.ellipse(x + 58, y + 8, 46, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = state.got.nasi ? '#7d8a7d' : '#e74c3c';
    ctx.beginPath();
    ctx.arc(x + 58, y + 34, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    text('NASI', x + 58, y + 52, 10, '#3a2c1c', 'center', 'bold');
    // uap tipis kalau nasinya masih ada
    if (!state.got.nasi) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const wob = Math.sin(state.t * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(x + 40 + wob, y - 2);
      ctx.quadraticCurveTo(x + 46, y - 18, x + 40 + wob, y - 30);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 76 - wob, y - 2);
      ctx.quadraticCurveTo(x + 70, y - 18, x + 76 - wob, y - 30);
      ctx.stroke();
    }
  }

  function drawKitchen(state) {
    // meja dapur / counter
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(852, 430, 258, 90);
    ctx.fillStyle = PALETTE.wood;
    rr(ctx, 844, 414, 274, 20, 4);
    ctx.fill();
    // laci
    ctx.fillStyle = PALETTE.woodLight;
    rr(ctx, 872, 448, 150, 66, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    rr(ctx, 878, 454, 138, 54, 3);
    ctx.stroke();
    ctx.fillStyle = '#3a2c1c';
    rr(ctx, 934, 474, 26, 8, 4);
    ctx.fill();
    // kompor satu tungku
    const kx = 872, ky = 356;
    ctx.fillStyle = '#2b2b2e';
    rr(ctx, kx, ky + 44, 140, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#3f3f44';
    rr(ctx, kx + 6, ky + 18, 128, 28, 6);
    ctx.fill();
    // api
    if (state.cooking) {
      const f = 0.7 + Math.sin(state.t * 9) * 0.3;
      ctx.fillStyle = `rgba(255, ${Math.round(140 + 60 * f)}, 40, 0.9)`;
      ctx.beginPath();
      ctx.moveTo(kx + 46, ky + 18);
      ctx.quadraticCurveTo(kx + 58, ky - 14 - 10 * f, kx + 70, ky + 18);
      ctx.quadraticCurveTo(kx + 82, ky - 8 - 8 * f, kx + 94, ky + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#1c1c1f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(kx + 70, ky + 18, 22, 0, Math.PI * 2);
    ctx.stroke();
    // wajan di atas kompor setelah masak / sebelum masak
    ctx.fillStyle = '#22242a';
    ctx.beginPath();
    ctx.ellipse(kx + 70, ky + 14, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (state.cooked) {
      ctx.fillStyle = PALETTE.nasgor;
      ctx.beginPath();
      ctx.ellipse(kx + 70, ky + 10, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // piring nasi goreng di meja dapur
    if (state.cooked) {
      const px = 1022, py = 384;
      ctx.fillStyle = PALETTE.plate;
      ctx.beginPath();
      ctx.ellipse(px + 44, py + 34, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.nasgor;
      ctx.beginPath();
      ctx.ellipse(px + 44, py + 26, 32, 14, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.fillRect(px + 30, py + 12, 8, 4);
      ctx.fillRect(px + 52, py + 16, 8, 4);
      ctx.fillStyle = '#8e2a20';
      ctx.fillRect(px + 40, py + 8, 10, 4);
      // uap
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const wob = Math.sin(state.t * 2 + 1) * 3;
      ctx.beginPath();
      ctx.moveTo(px + 36 + wob, py + 4);
      ctx.quadraticCurveTo(px + 42, py - 10, px + 36 + wob, py - 20);
      ctx.stroke();
    }
  }

  function drawFridge(state) {
    const x = 1108, y = 296;
    ctx.fillStyle = PALETTE.fridgeDark;
    rr(ctx, x, y, 116, 224, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.fridge;
    rr(ctx, x + 4, y + 4, 108, 216, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.fridgeDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 78);
    ctx.lineTo(x + 112, y + 78);
    ctx.stroke();
    // gagang
    ctx.fillStyle = '#7d8a91';
    rr(ctx, x + 92, y + 20, 8, 44, 4);
    ctx.fill();
    rr(ctx, x + 92, y + 92, 8, 44, 4);
    ctx.fill();
    // magnet + catatan
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(x + 26, y + 30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5d76e';
    rr(ctx, x + 44, y + 18, 40, 30, 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    text('beli', x + 64, y + 30, 9, '#3a2c1c', 'center');
    text('telur!', x + 64, y + 42, 9, '#3a2c1c', 'center');
    // stiker
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.arc(x + 30, y + 120, 10, 0, Math.PI * 2);
    ctx.fill();
    void state;
  }

  function drawGalon() {
    const x = 16, y = 462;
    ctx.fillStyle = '#9fc4d8';
    rr(ctx, x + 8, y + 10, 50, 76, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 16, y + 16, 8, 64);
    ctx.fillStyle = '#2e5f7d';
    rr(ctx, x + 18, y, 30, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#7fb3cc';
    ctx.fillRect(x + 8, y + 78, 50, 8);
    ctx.fillStyle = '#c9b896';
    text('AIR', x + 33, y + 52, 10, '#2e5f7d', 'center', 'bold');
  }

  function drawFan(state) {
    const x = 660, y = 330;
    // tiang + kaki
    ctx.fillStyle = '#3f3f44';
    ctx.fillRect(x - 4, y + 90, 8, 100);
    ctx.beginPath();
    ctx.ellipse(x, y + 192, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // kepala kipas berputar pelan
    ctx.save();
    ctx.translate(x, y + 52);
    ctx.rotate(state.t * 2.2);
    ctx.fillStyle = 'rgba(207, 216, 220, 0.85)';
    for (let i = 0; i < 3; i += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.ellipse(0, -26, 12, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#9fb0b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 52, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3f3f44';
    ctx.beginPath();
    ctx.arc(x, y + 52, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSandals() {
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.ellipse(452, 556, 26, 9, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(500, 560, 26, 9, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8c26a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(452, 552);
    ctx.lineTo(452, 562);
    ctx.moveTo(500, 556);
    ctx.lineTo(500, 566);
    ctx.stroke();
  }

  function drawRian(state, px, py) {
    // Rian, anak kos: kaos oblong putih, sarung kotak-kotak, rambut acak-acakan.
    const x = px === undefined ? 748 : px;
    const y = py === undefined ? 300 : py; // kepala di atas
    const sway = Math.sin(state.t * 1.1) * 2;
    // kaki + sandal
    ctx.fillStyle = PALETTE.skinDark;
    ctx.fillRect(x - 14 + sway, y + 196, 12, 18);
    ctx.fillRect(x + 6 + sway, y + 196, 12, 18);
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.ellipse(x - 8 + sway, y + 216, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 12 + sway, y + 216, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // sarung kotak-kotak
    ctx.fillStyle = PALETTE.sarung;
    ctx.beginPath();
    ctx.moveTo(x - 30 + sway, y + 118);
    ctx.lineTo(x + 34 + sway, y + 118);
    ctx.lineTo(x + 30 + sway, y + 200);
    ctx.lineTo(x - 26 + sway, y + 200);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.sarungLine;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 28 + sway, y + 140 + i * 20);
      ctx.lineTo(x + 32 + sway, y + 140 + i * 20);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 4 + sway, y + 118);
    ctx.lineTo(x - 2 + sway, y + 200);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 16 + sway, y + 118);
    ctx.lineTo(x + 14 + sway, y + 200);
    ctx.stroke();
    // kaos oblong putih
    ctx.fillStyle = PALETTE.shirt;
    rr(ctx, x - 34 + sway, y + 52, 72, 70, 12);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    text('KOS', x + 2 + sway, y + 92, 16, '#c0392b', 'center', 'bold');
    text('02.00', x + 2 + sway, y + 110, 10, '#8a6f56', 'center');
    // lengan
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.ellipse(x - 38 + sway, y + 96, 10, 26, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 42 + sway, y + 96, 10, 26, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // tangan memegang sendok (alat masak andalan)
    ctx.strokeStyle = '#9fb0b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 46 + sway, y + 116);
    ctx.lineTo(x + 62 + sway, y + 96);
    ctx.stroke();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.ellipse(x + 64 + sway, y + 92, 7, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // leher + kepala
    ctx.fillStyle = PALETTE.skin;
    ctx.fillRect(x - 8 + sway, y + 40, 20, 16);
    ctx.beginPath();
    ctx.arc(x + 2 + sway, y + 18, 26, 0, Math.PI * 2);
    ctx.fill();
    // rambut acak-acakan bangun tidur
    ctx.fillStyle = PALETTE.hair;
    ctx.beginPath();
    ctx.arc(x + 2 + sway, y + 8, 27, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 22 + sway, y + 4);
    ctx.lineTo(x - 30 + sway, y - 14);
    ctx.lineTo(x - 14 + sway, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 6 + sway, y - 16);
    ctx.lineTo(x + 12 + sway, y - 30);
    ctx.lineTo(x + 16 + sway, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 22 + sway, y - 2);
    ctx.lineTo(x + 32 + sway, y - 14);
    ctx.lineTo(x + 26 + sway, y + 2);
    ctx.closePath();
    ctx.fill();
    // mata ngantuk + kantung mata
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.arc(x - 8 + sway, y + 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 12 + sway, y + 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 80, 50, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 14 + sway, y + 28);
    ctx.quadraticCurveTo(x - 8 + sway, y + 32, x - 2 + sway, y + 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 6 + sway, y + 28);
    ctx.quadraticCurveTo(x + 12 + sway, y + 32, x + 18 + sway, y + 28);
    ctx.stroke();
    // mulut menguap / lapar
    ctx.strokeStyle = '#7d3a34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 2 + sway, y + 34, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // gelembung lapar
    if (!state.won) {
      const pop = 0.5 + Math.sin(state.t * 2.4) * 0.5;
      ctx.fillStyle = `rgba(245, 236, 215, ${0.55 + pop * 0.45})`;
      ctx.font = font(15, 'bold');
      ctx.textAlign = 'left';
      ctx.fillText('lapar...', x + 44 + sway, y - 6 - pop * 6);
    }
  }

  // ---- scene 2: warung Pak Slamet di seberang jalan ----

  function drawStreetSky(state) {
    // langit malam + atap rumah jauh
    const grad = ctx.createLinearGradient(0, 0, 0, 430);
    grad.addColorStop(0, PALETTE.sky2);
    grad.addColorStop(1, PALETTE.sky2Light);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 430);
    ctx.fillStyle = '#fff8d0';
    const stars = [[60, 40], [180, 90], [300, 50], [430, 110], [560, 60], [900, 70], [1050, 40], [1180, 100], [760, 130], [240, 150]];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // bulan (digeser kiri supaya tidak ketutup lampu jalan)
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1000, 65, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sky2;
    ctx.beginPath();
    ctx.arc(988, 57, 26, 0, Math.PI * 2);
    ctx.fill();
    // siluet atap rumah tetangga
    ctx.fillStyle = PALETTE.roofFar;
    ctx.fillRect(40, 360, 300, 70);
    ctx.beginPath();
    ctx.moveTo(30, 362);
    ctx.lineTo(190, 300);
    ctx.lineTo(350, 362);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(980, 380, 260, 50);
    ctx.beginPath();
    ctx.moveTo(970, 382);
    ctx.lineTo(1110, 330);
    ctx.lineTo(1250, 382);
    ctx.closePath();
    ctx.fill();
    // trotoar + jalan
    ctx.fillStyle = PALETTE.sidewalk;
    ctx.fillRect(0, 430, FIELD.width, 40);
    ctx.fillStyle = PALETTE.street;
    ctx.fillRect(0, 470, FIELD.width, 74);
    ctx.fillStyle = PALETTE.streetLine;
    for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, 508, 52, 6);
    void state;
  }

  function drawGangSign() {
    // papan "GANG KOS" di ujung kiri: jalan pulang
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(96, 210, 10, 130);
    ctx.fillStyle = PALETTE.signGreen;
    rr(ctx, 20, 150, 170, 56, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8c26a';
    ctx.lineWidth = 3;
    rr(ctx, 20, 150, 170, 56, 8);
    ctx.stroke();
    text('<- GANG KOS', 105, 186, 20, '#f5ecd7', 'center', 'bold');
  }

  function drawCrates(state) {
    // tumpukan kardus krupuk; korek terselip di sini
    const boxes = [
      [96, 452, 84, 56],
      [186, 452, 78, 56],
      [130, 398, 88, 54],
    ];
    for (const [x, y, w, h] of boxes) {
      ctx.fillStyle = PALETTE.crate;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = PALETTE.crateDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + w, y + h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.stroke();
    }
    text('KRUPUK', 172, 430, 13, '#5a3a1a', 'center', 'bold');
    // koreknya kelihatan sedikit setelah ditemukan
    if (state.gotKorek) {
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(150, 392, 10, 8);
    }
  }

  function drawLampPost() {
    // tiang lampu jalan di ujung kanan, jauh dari motor
    const x = 1235, y = 90;
    ctx.strokeStyle = '#2b2b2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x, y + 30);
    ctx.quadraticCurveTo(x, y, x - 40, y);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x - 40, y + 8, 6, x - 40, y + 8, 120);
    glow.addColorStop(0, 'rgba(255, 216, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 216, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160, y - 110, 240, 240);
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.beginPath();
    ctx.ellipse(x - 40, y + 8, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x - 40, y + 10, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWarung(state) {
    // gerobak warung Pak Slamet: tenda garis, spanduk, etalase gorengan
    const x = 560, top = 250;
    // tiang + tenda
    ctx.fillStyle = PALETTE.stallWoodDark;
    ctx.fillRect(x, top + 30, 12, 210);
    ctx.fillRect(x + 420, top + 30, 12, 210);
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.awningRed : PALETTE.awningWhite;
      ctx.beginPath();
      ctx.moveTo(x - 10 + i * 64, top);
      ctx.lineTo(x + 54 + i * 64, top);
      ctx.lineTo(x + 46 + i * 64, top + 44);
      ctx.lineTo(x - 2 + i * 64, top + 44);
      ctx.closePath();
      ctx.fill();
    }
    // spanduk
    ctx.fillStyle = '#f4ead2';
    rr(ctx, x + 30, top + 56, 372, 44, 6);
    ctx.fill();
    text('WARUNG PAK SLAMET', x + 216, top + 78, 20, '#c0392b', 'center', 'bold');
    text('BUKA 24 JAM - GORENGAN - KOPI - GAS 3 KG', x + 216, top + 94, 11, '#5a4632', 'center');
    // lampu gantung warung
    const glow = ctx.createRadialGradient(x + 216, top + 120, 8, x + 216, top + 120, 150);
    glow.addColorStop(0, 'rgba(255, 216, 130, 0.45)');
    glow.addColorStop(1, 'rgba(255, 216, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + 66, top - 30, 300, 300);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 216, top + 100);
    ctx.lineTo(x + 216, top + 116);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.beginPath();
    ctx.arc(x + 216, top + 124, 12, 0, Math.PI * 2);
    ctx.fill();
    // meja warung + etalase kaca
    ctx.fillStyle = PALETTE.stallWoodDark;
    ctx.fillRect(x + 16, 440, 400, 80);
    ctx.fillStyle = PALETTE.stallWood;
    rr(ctx, x + 8, 424, 416, 22, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(207, 216, 220, 0.35)';
    rr(ctx, x + 30, 330, 200, 94, 6);
    ctx.fill();
    ctx.strokeStyle = '#9fb0b8';
    ctx.lineWidth = 2;
    rr(ctx, x + 30, 330, 200, 94, 6);
    ctx.stroke();
    // gorengan di etalase
    const snacks = [[70, 396], [110, 400], [150, 394], [190, 400]];
    for (const [sx, sy] of snacks) {
      ctx.fillStyle = '#d98a2b';
      ctx.beginPath();
      ctx.ellipse(x + sx, sy, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b96f1e';
      ctx.beginPath();
      ctx.ellipse(x + sx, sy + 2, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // dandang + uap, termos, toples kerupuk
    ctx.fillStyle = '#9fb0b8';
    ctx.beginPath();
    ctx.ellipse(x + 300, 408, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d8a91';
    ctx.fillRect(x + 268, 408, 64, 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const wob = Math.sin(state.t * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(x + 300 + wob, 396);
    ctx.quadraticCurveTo(x + 306, 380, x + 300 + wob, 368);
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    rr(ctx, x + 356, 360, 26, 64, 6);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(x + 356, 372, 26, 18);
    text('KOPI', x + 369, 386, 9, '#c0392b', 'center', 'bold');
    // tabung gas cadangan di atas meja warung (hadiah misi)
    if (!state.gotGas) {
      ctx.fillStyle = PALETTE.gasGreen;
      rr(ctx, x + 386, 368, 30, 56, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.gasGreenDark;
      ctx.fillRect(x + 395, 356, 12, 14);
      ctx.fillStyle = '#f5ecd7';
      ctx.font = font(8, 'bold');
      ctx.textAlign = 'center';
      ctx.fillText('GAS', x + 401, 400);
    }
  }

  function drawSlamet(state) {
    // Pak Slamet: peci, kumis, kemeja + celemek, berdiri di kiri warung
    const x = 500, y = 220;
    const sway = Math.sin(state.t * 1.1 + 2) * 1.5;
    // badan + celemek
    ctx.fillStyle = PALETTE.slametShirt;
    rr(ctx, x - 36 + sway, y + 58, 76, 96, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.apron;
    rr(ctx, x - 26 + sway, y + 66, 56, 88, 8);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    text('SLAMET', x + 2 + sway, y + 96, 11, '#c0392b', 'center', 'bold');
    // lengan bersandar ke meja
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.ellipse(x - 40 + sway, y + 108, 10, 26, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 44 + sway, y + 108, 10, 26, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // leher + kepala
    ctx.fillStyle = PALETTE.skin;
    ctx.fillRect(x - 8 + sway, y + 44, 20, 16);
    ctx.beginPath();
    ctx.arc(x + 2 + sway, y + 22, 26, 0, Math.PI * 2);
    ctx.fill();
    // peci hitam
    ctx.fillStyle = PALETTE.peci;
    ctx.beginPath();
    ctx.ellipse(x + 2 + sway, y + 2, 27, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 25 + sway, y - 2, 54, 8);
    // kumis tebal + mata ramah
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath();
    ctx.ellipse(x - 8 + sway, y + 30, 10, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 12 + sway, y + 30, 10, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.arc(x - 8 + sway, y + 20, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 12 + sway, y + 20, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7d3a34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 2 + sway, y + 38, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // gelembung sapaan (di kiri kepala, supaya tidak ketutup label hotspot)
    if (!state.gotGas) {
      const pop = 0.5 + Math.sin(state.t * 2.4) * 0.5;
      ctx.fillStyle = `rgba(245, 236, 215, ${0.55 + pop * 0.45})`;
      ctx.font = font(15, 'bold');
      ctx.textAlign = 'left';
      ctx.fillText('Rian!', x - 108 + sway, y - 4 - pop * 6);
    }
  }

  function drawMotor() {
    // motor tua Pak Slamet, parkir di kanan jalan
    const x = 980, y = 470;
    ctx.fillStyle = '#1c1c1f';
    ctx.beginPath();
    ctx.arc(x + 30, y + 35, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 170, y + 35, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fb0b8';
    ctx.beginPath();
    ctx.arc(x + 30, y + 35, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 170, y + 35, 9, 0, Math.PI * 2);
    ctx.fill();
    // tangki + rangka
    ctx.fillStyle = PALETTE.motor;
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 30);
    ctx.lineTo(x + 104, y - 16);
    ctx.lineTo(x + 150, y - 16);
    ctx.lineTo(x + 178, y + 30);
    ctx.lineTo(x + 150, y + 34);
    ctx.lineTo(x + 76, y + 34);
    ctx.closePath();
    ctx.fill();
    // jok
    ctx.fillStyle = PALETTE.motorDark;
    rr(ctx, x + 78, y - 32, 76, 16, 6);
    ctx.fill();
    // stang + lampu depan
    ctx.strokeStyle = '#3f3f44';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 150, y - 16);
    ctx.lineTo(x + 168, y - 44);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.beginPath();
    ctx.arc(x + 172, y - 46, 7, 0, Math.PI * 2);
    ctx.fill();
    // pelat nomor
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(x + 84, y + 44, 62, 16);
    ctx.fillStyle = '#1c1c1f';
    ctx.font = font(11, 'bold');
    ctx.textAlign = 'center';
    ctx.fillText('B 1998 SL', x + 115, y + 56);
  }

  // ---- hotspot ----

  function drawHotspots(state) {
    if (state.screen !== SCREEN_PLAY) return;
    const list = state.scene === 'warung' ? HOTSPOTS2 : HOTSPOTS;
    for (const hs of list) {
      if (hs.needsCooked && !state.cooked) continue;
      if (hs.needsGasOut && !state.gasOut) continue;
      const cx = hs.x + hs.w / 2;
      const top = hs.y - 26;
      const pulse = 0.55 + Math.sin(state.t * 3 + hs.x) * 0.45;
      // label
      ctx.font = font(14, 'bold');
      const labelW = ctx.measureText(hs.label).width + 18;
      ctx.fillStyle = PALETTE.hotspotBg;
      rr(ctx, cx - labelW / 2, top - 4, labelW, 22, 11);
      ctx.fill();
      ctx.fillStyle = PALETTE.hotspot;
      ctx.textAlign = 'center';
      ctx.fillText(hs.label, cx, top + 12);
      // marker denyut di tengah hotspot
      ctx.fillStyle = `rgba(255, 215, 106, ${0.35 + pulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(cx, hs.y + hs.h / 2, 9 + pulse * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.hotspot;
      ctx.beginPath();
      ctx.arc(cx, hs.y + hs.h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(cx, hs.y + hs.h / 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- HUD: dialog + inventory ----

  function drawItemIcon(itemId, x, y, size) {
    const s = size;
    if (itemId === 'nasi') {
      ctx.fillStyle = PALETTE.plate;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.72, s * 0.42, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.rice;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.6, s * 0.34, s * 0.22, 0, Math.PI, 0);
      ctx.fill();
    } else if (itemId === 'telur') {
      ctx.fillStyle = PALETTE.eggWhite;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s / 2, s * 0.26, s * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.ellipse(x + s / 2 - s * 0.05, y + s / 2 - s * 0.06, s * 0.16, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'kecap') {
      ctx.fillStyle = PALETTE.kecap;
      rr(ctx, x + s * 0.32, y + s * 0.28, s * 0.36, s * 0.58, 4);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(x + s * 0.38, y + s * 0.12, s * 0.24, s * 0.18);
      ctx.fillStyle = '#f4ead2';
      ctx.fillRect(x + s * 0.32, y + s * 0.5, s * 0.36, s * 0.16);
      ctx.fillStyle = '#c0392b';
      ctx.font = font(9, 'bold');
      ctx.textAlign = 'center';
      ctx.fillText('KECAP', x + s / 2, y + s * 0.62);
    } else if (itemId === 'nasgor') {
      ctx.fillStyle = PALETTE.plate;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.72, s * 0.42, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.nasgor;
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.58, s * 0.34, s * 0.24, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.fillRect(x + s * 0.36, y + s * 0.34, s * 0.1, s * 0.06);
      ctx.fillRect(x + s * 0.56, y + s * 0.4, s * 0.1, s * 0.06);
    } else if (itemId === 'gas') {
      ctx.fillStyle = PALETTE.gasGreen;
      rr(ctx, x + s * 0.3, y + s * 0.3, s * 0.4, s * 0.56, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.gasGreenDark;
      ctx.fillRect(x + s * 0.42, y + s * 0.16, s * 0.16, s * 0.16);
      ctx.fillStyle = '#f5ecd7';
      ctx.font = font(8, 'bold');
      ctx.textAlign = 'center';
      ctx.fillText('GAS', x + s / 2, y + s * 0.64);
    } else if (itemId === 'korek') {
      ctx.fillStyle = '#c0392b';
      rr(ctx, x + s * 0.36, y + s * 0.3, s * 0.28, s * 0.56, 4);
      ctx.fill();
      ctx.fillStyle = '#e8e4da';
      ctx.fillRect(x + s * 0.4, y + s * 0.18, s * 0.2, s * 0.14);
      ctx.fillStyle = PALETTE.yolk;
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s * 0.12, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDialog(state) {
    const d = state.dialogue;
    ctx.fillStyle = PALETTE.dialogBg;
    rr(ctx, DIALOG_X, DIALOG_Y, DIALOG_W, DIALOG_H, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.dialogEdge;
    ctx.lineWidth = 2;
    rr(ctx, DIALOG_X, DIALOG_Y, DIALOG_W, DIALOG_H, 10);
    ctx.stroke();
    // nama pembicara
    ctx.fillStyle = d.speaker === 'Mochi' ? PALETTE.cat : PALETTE.accent;
    ctx.font = font(15, 'bold');
    ctx.textAlign = 'left';
    ctx.fillText(d.speaker, DIALOG_X + 18, DIALOG_Y + 26);
    const lines = wrapText(d.text, DIALOG_W - 36, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = font(18);
    lines.slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, DIALOG_X + 18, DIALOG_Y + 56 + i * 24);
    });
  }

  function drawInventory(state) {
    ctx.fillStyle = PALETTE.invBg;
    ctx.fillRect(0, INV_Y, FIELD.width, INV_H);
    ctx.fillStyle = PALETTE.invEdge;
    ctx.fillRect(0, INV_Y, FIELD.width, 3);
    text('TAS KOS', 18, INV_Y + 46, 15, PALETTE.muted, 'left', 'bold');
    const slots = 4;
    const slotSize = 56;
    const gap = 12;
    const startX = 130;
    for (let i = 0; i < slots; i += 1) {
      const x = startX + i * (slotSize + gap);
      const y = INV_Y + 12;
      const item = state.inventory[i];
      ctx.fillStyle = item ? PALETTE.invSlotGot : PALETTE.invSlot;
      rr(ctx, x, y, slotSize, slotSize, 8);
      ctx.fill();
      ctx.strokeStyle = item ? PALETTE.accent : PALETTE.invEdge;
      ctx.lineWidth = item ? 2 : 1;
      rr(ctx, x, y, slotSize, slotSize, 8);
      ctx.stroke();
      if (item) {
        drawItemIcon(item.id, x + 6, y + 2, 44);
        text(ITEMS[item.id].short, x + slotSize / 2, y + slotSize - 4, 10, PALETTE.text, 'center');
      }
    }
    // petunjuk misi
    const bahanCount = ['nasi', 'telur', 'kecap'].filter((k) => state.got[k]).length;
    const hint = state.won
      ? 'KENYANG! Misi selesai.'
      : state.cooked
        ? 'Nasi goreng sudah jadi. Klik piringnya, makan!'
        : state.gasOut && !state.gotGas
          ? 'Gas habis! Ke warung Pak Slamet, bantu cari koreknya.'
          : state.gasOut && state.gotGas
            ? 'Tabung gas sudah ada. Masak di kompor!'
            : `Bahan: ${bahanCount}/3 — cari nasi, telur, kecap, lalu masak di kompor.`;
    text(hint, FIELD.width - 18, INV_Y + 46, 14, PALETTE.muted, 'right');
  }

  // ---- overlays ----

  function drawTitle(state) {
    ctx.fillStyle = PALETTE.titleBg;
    ctx.fillRect(0, 0, FIELD.width, DIALOG_Y);
    // panel judul
    ctx.fillStyle = 'rgba(36, 29, 24, 0.95)';
    rr(ctx, 290, 120, 700, 300, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    rr(ctx, 290, 120, 700, 300, 16);
    ctx.stroke();
    text('NASI GORENG', 640, 208, 58, PALETTE.accent, 'center', 'bold');
    text('JAM 2 PAGI', 640, 268, 58, PALETTE.text, 'center', 'bold');
    text('sebuah petualangan kuliner anak kos', 640, 306, 19, PALETTE.muted, 'center');
    text('Warung tutup. Dompet tinggal Rp7.000. Perut tidak bisa dinego.', 640, 336, 16, PALETTE.text, 'center');
    // tombol MULAI
    const bx = 540, by = 356, bw = 200, bh = 52;
    ctx.fillStyle = PALETTE.button;
    rr(ctx, bx, by, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.buttonEdge;
    ctx.lineWidth = 2;
    rr(ctx, bx, by, bw, bh, 10);
    ctx.stroke();
    text('MULAI', 640, by + 36, 24, PALETTE.buttonText, 'center', 'bold');
    state.titleButton = { x: bx, y: by, w: bw, h: bh };
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m > 0 ? `${m} menit ${s} detik` : `${s} detik`;
  }

  function drawWin(state) {
    ctx.fillStyle = PALETTE.winBg;
    ctx.fillRect(0, 0, FIELD.width, DIALOG_Y);
    ctx.fillStyle = 'rgba(36, 29, 24, 0.95)';
    rr(ctx, 290, 110, 700, 330, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    rr(ctx, 290, 110, 700, 330, 16);
    ctx.stroke();
    text('KENYANG!', 640, 196, 64, PALETTE.accent, 'center', 'bold');
    text('Rian habis satu piring nasi goreng racikan sendiri.', 640, 238, 19, PALETTE.text, 'center');
    text('Tabung gas pinjaman Pak Slamet kembali utuh. Mochi dapat sebutir nasi.', 640, 268, 19, PALETTE.text, 'center');
    // piring kosong + skor
    drawItemIcon('nasgor', 600, 290, 80);
    text(`Waktu masak: ${formatTime(state.elapsed)}`, 640, 396, 18, PALETTE.muted, 'center');
    text('Bahan dikumpulkan: 3/3  •  Porsi: 1 piring penuh', 640, 424, 16, PALETTE.muted, 'center');
    const bx = 540, by = 448, bw = 200, bh = 52;
    ctx.fillStyle = PALETTE.button;
    rr(ctx, bx, by, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.buttonEdge;
    ctx.lineWidth = 2;
    rr(ctx, bx, by, bw, bh, 10);
    ctx.stroke();
    text('Main lagi', 640, by + 36, 22, PALETTE.buttonText, 'center', 'bold');
    state.winButton = { x: bx, y: by, w: bw, h: bh };
  }

  function draw(state) {
    resize();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(-view.x / view.scale, -view.y / view.scale, FIELD.width + (2 * view.x) / view.scale, FIELD.height + (2 * view.y) / view.scale);
    if (state.scene === 'warung') {
      drawStreetSky(state);
      drawGangSign();
      drawCrates(state);
      drawLampPost();
      drawWarung(state);
      drawSlamet(state);
      drawMotor();
      drawRian(state, 350, 300);
    } else {
      drawWall();
      drawFloor();
      drawWindow(state);
      drawDoor(state);
      drawPoster();
      drawCalendar();
      drawMattress();
      drawMochi(state);
      drawGalon();
      drawFan(state);
      drawTableAndCooker(state);
      drawKitchen(state);
      drawFridge(state);
      drawSandals();
      drawRian(state);
    }
    drawHotspots(state);
    drawDialog(state);
    drawInventory(state);
    if (state.screen === SCREEN_TITLE) drawTitle(state);
    if (state.screen === SCREEN_WIN) drawWin(state);
  }

  return { draw, view };
}
