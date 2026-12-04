import { drawShopProduct } from './NeonBurguerArt.js';
import { shopItem } from './NeonBurguerCatalog.js';

const DEPARTMENTS = [
  { title: 'ESCUDOS + RECARGAS', note: 'PROTECCIÓN Y MUNICIÓN', accent: '#83f4ed', products: ['shieldPack', 'bazookaAmmo'] },
  { title: 'ARMAS DEL ABISMO', note: 'EQUIPO SUBMARINO', accent: '#7ce0ff', products: ['waterMount', 'harpoonMount'] },
  { title: 'ESTÉTICA NEÓN', note: 'PERSONALIZÁ TU KART', accent: '#f7a1d1', products: ['neonSpoiler', 'holoCrown'] },
  { title: 'EXPLORACIÓN A PIE', note: 'MEJORAS PARA TU AVATAR', accent: '#c9f98c', products: ['sprintBoots', 'jumpModule'] },
];

export function createDepartmentSignCanvas(index) {
  const department = DEPARTMENTS[index];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const c = canvas.getContext('2d');
  const background = c.createLinearGradient(0, 0, 1024, 576);
  background.addColorStop(0, '#19303c');
  background.addColorStop(1, '#08131f');
  c.fillStyle = background;
  c.fillRect(0, 0, 1024, 576);
  c.fillStyle = department.accent;
  c.fillRect(36, 32, 7, 510);
  c.fillRect(56, 36, 165, 4);
  c.font = '800 21px Arial';
  c.letterSpacing = '3px';
  c.fillText(`NEONBURGUER / 0${index + 4}`, 65, 75);
  c.letterSpacing = '0px';
  c.fillStyle = '#f3f8f5';
  c.font = '900 54px Arial';
  c.fillText(department.title, 62, 143, 900);
  c.fillStyle = '#a6c9ce';
  c.font = '700 20px Arial';
  c.fillText(department.note, 65, 179);
  department.products.forEach((id, i) => {
    const item = shopItem(id);
    const x = 62 + i * 474;
    c.fillStyle = '#203947';
    c.beginPath();
    c.roundRect(x, 209, 448, 292, 16);
    c.fill();
    c.strokeStyle = '#648a9566';
    c.lineWidth = 2;
    c.stroke();
    drawShopProduct(c, id, x + 85, 208, 276, 192);
    c.fillStyle = '#f5f6f0';
    c.font = '800 26px Arial';
    c.fillText(item.name.toUpperCase(), x + 17, 427, 410);
    c.fillStyle = department.accent;
    c.font = '900 43px Arial';
    c.fillText(`${item.price} N`, x + 17, 480);
  });
  c.fillStyle = '#9db8bc';
  c.font = '700 16px Arial';
  c.fillText('PRECIOS EN MONEDAS · HABLÁ CON EL EMPLEADO', 64, 541);
  return canvas;
}

export function createCounterGuideCanvas(side) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 200;
  const c = canvas.getContext('2d');
  const items = side < 0 ? [
    ['01', 'MOTORES'], ['02', 'RUEDAS'], ['03', 'ESCUDOS'],
  ] : [
    ['04', 'ARMAS'], ['05', 'RECARGAS'], ['06', 'A PIE'],
  ];
  c.fillStyle = '#13242d';
  c.fillRect(0, 0, 1024, 200);
  c.fillStyle = '#e4ba72';
  c.fillRect(0, 0, 1024, 5);
  items.forEach(([number, label], i) => {
    const x = 18 + i * 335;
    c.fillStyle = '#192f39';
    c.beginPath();
    c.roundRect(x, 29, 318, 140, 12);
    c.fill();
    c.strokeStyle = '#5f9c9c88';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = '#83e6db';
    c.font = '900 30px Arial';
    c.fillText(number, x + 18, 85);
    c.fillStyle = '#f5f3de';
    c.font = '800 34px Arial';
    c.fillText(label, x + 18, 133, 280);
  });
  return canvas;
}

export function createFloorGuideCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 512, 512);
  c.strokeStyle = '#8ce8dbc4';
  c.lineWidth = 13;
  c.strokeRect(28, 28, 456, 456);
  c.strokeStyle = '#255e63';
  c.lineWidth = 5;
  c.strokeRect(48, 48, 416, 416);
  c.fillStyle = '#edfaf0';
  c.beginPath();
  c.moveTo(256, 115); c.lineTo(377, 252); c.lineTo(316, 252);
  c.lineTo(316, 357); c.lineTo(196, 357); c.lineTo(196, 252); c.lineTo(135, 252);
  c.closePath(); c.fill();
  c.fillStyle = '#73e0d2';
  c.fillRect(182, 385, 148, 12);
  return canvas;
}


export function createDepartmentTickerCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 144;
  const c = canvas.getContext('2d');
  const labels = [
    ['DEFENSA', 'ESCUDO x3', 'shieldPack', '#83f4ed'],
    ['ABISMO', 'ARMAS SUBMARINAS', 'waterMount', '#7ce0ff'],
    ['ESTETICA', 'TUNING NEON', 'neonSpoiler', '#f7a1d1'],
    ['A PIE', 'VELOCIDAD + SALTO', 'sprintBoots', '#c9f98c'],
  ];
  c.fillStyle = '#10212d';
  c.fillRect(0, 0, 2048, 144);
  labels.forEach(([title, subtitle, id, accent], i) => {
    const x = 16 + i * 506;
    c.fillStyle = accent;
    c.fillRect(x, 16, 5, 112);
    c.fillStyle = '#f5f7f0';
    c.font = '900 33px Arial';
    c.fillText(title, x + 23, 60, 470);
    c.fillStyle = '#aac4c9';
    c.font = '700 19px Arial';
    c.fillText(subtitle, x + 24, 95, 310);
    c.fillStyle = accent;
    c.font = '900 27px Arial';
    c.fillText(String(shopItem(id).price) + ' N', x + 347, 93, 130);
    if (i < labels.length - 1) {
      c.fillStyle = '#44646c';
      c.fillRect(x + 488, 19, 2, 106);
    }
  });
  return canvas;
}
