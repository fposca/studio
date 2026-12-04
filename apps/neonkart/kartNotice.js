import { SIGNATURE_POWERS } from './kartSignatureRules.js';
import { ITEM_TYPES } from './kartItemRules.js';

const normalized = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const weaponDetails = {
  fire: 'Fuego a corta distancia', water: 'Pulso de agua a distancia',
  shrapnel: 'Ráfagas de alta velocidad', mine: 'Trampa de proximidad', bazooka: 'Explosión de área',
};

// Present every circuit's existing events through one visual vocabulary.
// Keep the original message as the accessible announcement, including unknown future events.
export function describeKartNotice(message, touch = false) {
  const clean = String(message || '').trim(), key = normalized(clean);
  const [title, ...parts] = clean.replace(/[¡!]/g, '').split(' / ');
  const base = { title, detail: parts.join(' · '), category: 'EN CARRERA', icon: 'info',
    color: '#8ee9ee', metric: '', unit: '', action: null, announcement: clean, tone: 'info' };
  const notice = data => ({ ...base, ...data });
  const fireAction = (hold = false, mine = false) => ({ key: touch ? '' : 'F',
    label: hold ? touch ? 'Mantené DISPARAR' : 'Mantener para cargar' : mine ? touch ? 'Tocá MINA' : 'Soltar mina' : touch ? 'Tocá DISPARAR' : 'Disparar' });

  for (const [type, item] of Object.entries(ITEM_TYPES)) {
    if (!item.charges || !key.startsWith(normalized(item.name) + ' / ')) continue;
    const count = clean.match(/\b(\d+)\s+(?:DISPAROS?|MINAS?|USOS?|COHETES?)\b/i)?.[1] || item.charges;
    return notice({ category: 'ARMA RECOGIDA', title: item.name, detail: weaponDetails[type],
      icon: type, color: item.color, metric: String(count).padStart(2, '0'),
      unit: type === 'mine' ? 'MINAS' : Number(count) === 1 ? 'DISPARO' : 'DISPAROS', action: fireAction(false, type === 'mine'), tone: 'weapon' });
  }
  const signature = Object.values(SIGNATURE_POWERS).find(power => key.startsWith(normalized(power.name)));
  if (signature) {
    const unlocked = key.includes('DESBLOQUEADO');
    return notice({ category: unlocked ? 'PODER PERMANENTE DESBLOQUEADO' : 'PODER EXCLUSIVO ACTIVADO',
      title: signature.name, detail: unlocked ? 'Mantené F / DISPARAR 1,2 s. Recarga de 20 s.' : signature.id === 'ice' ? 'Congela enemigos y rivales hacia adelante' : signature.id === 'nitro' ? '+55% velocidad máxima / +80% aceleración' : parts.join(' · '),
      icon: signature.icon, color: signature.color, metric: unlocked ? '600' : signature.duration ? String(signature.duration).padStart(2, '0') : '',
      unit: unlocked ? 'MONEDAS' : 'SEGUNDOS', action: unlocked ? fireAction(true) : null, tone: unlocked ? 'reward' : signature.id === 'ice' ? 'cold' : 'boost' });
  }
  if (key.startsWith('HALO LED DESBLOQUEADO')) return notice({ category: 'MEJORA PERMANENTE', title: 'HALO LED',
    detail: 'Un haz de luz rodea tu vehículo', icon: 'orb', color: '#86f3e9', metric: '1000', unit: 'MONEDAS', tone: 'reward' });
  if (key.startsWith('LANZALLAMAS LATERAL')) return notice({ category: 'ARMA DESBLOQUEADA', title: 'LANZALLAMAS LATERAL',
    detail: 'Fuego a ambos lados. Tres usos por carrera.', icon: 'fire', color: '#ffbb79', metric: '03', unit: 'CARGAS',
    action: { key: touch ? '' : 'R', label: touch ? 'Tocá LATERAL' : 'Descarga lateral' }, tone: 'reward' });
  if (key.startsWith('FUEGO LATERAL /')) return notice({ category: 'DEFENSA LATERAL ACTIVADA', title: 'LANZALLAMAS',
    detail: 'Descarga de fuego hacia ambos costados', icon: 'fire', color: '#ffbb79', metric: key.match(/(\d+) DE 3/)?.[1] || '0', unit: 'CARGAS RESTANTES', tone: 'weapon' });
  if (key.startsWith('TURBO /')) return notice({ category: 'POTENCIA ACTIVADA', title: 'TURBO',
    detail: 'Aprovechá la velocidad extra', icon: 'boost', color: '#8affde', metric: '06', unit: 'SEGUNDOS', tone: 'boost' });
  if (key.startsWith('ORBE DESBLOQUEADO')) return notice({ category: 'PODER DESBLOQUEADO', title: 'ORBE DE ENERGÍA',
    detail: 'Cargá un disparo de máximo poder', icon: 'orb', color: '#c3a6ff', action: fireAction(true), tone: 'reward' });
  if (key.startsWith('+1 VIDA') || key.startsWith('+5% VIDA')) {
    const hearts = key.match(/(\d+) CORAZONES/), recovery = key.startsWith('+5%');
    return notice({ category: hearts ? 'MEJORA PERMANENTE' : 'ENERGÍA RECUPERADA', title: hearts ? 'VIDA EXTRA' : recovery ? 'RECUPERACIÓN ZOMBIE' : 'MÁS ENERGÍA',
      detail: hearts ? 'Aumentó tu capacidad de vida' : recovery ? 'Recompensa por recoger monedas' : 'Seguí en carrera', icon: 'heart', color: '#ff9acc',
      metric: hearts ? hearts[1].padStart(2, '0') : recovery ? '+5%' : '+1', unit: hearts ? 'CORAZONES' : 'VIDA', tone: 'reward' });
  }
  if (/VUELTA \d+ COMPLETADA/.test(key) || key === '¡META!') return notice({ category: 'PROGRESO DE CARRERA',
    title: key === '¡META!' ? '¡META!' : 'VUELTA COMPLETADA', detail: key === '¡META!' ? 'Llegaste al final del circuito' : 'Seguí acelerando hacia la meta',
    icon: 'flag', color: '#ffe08c', metric: key.match(/VUELTA (\d+)/)?.[1]?.padStart(2, '0') || '', unit: 'VUELTA', tone: 'reward' });
  if (/NEUTRALIZADO|DESTRUIDA|EVADISTE/.test(key)) {
    const points = clean.match(/\+(\d+)/);
    return notice({ category: key.includes('EVADISTE') ? 'FUERA DE PELIGRO' : 'AMENAZA ELIMINADA',
      title: title.replace(/\s*\+\d+$/, ''), detail: 'Tenés el camino libre para avanzar',
      icon: 'shield', color: '#9ff1c3', metric: points ? `+${points[1]}` : '', unit: 'PUNTOS', tone: 'reward' });
  }
  if (key.startsWith('HOMBRE LOBO /')) return notice({ category: 'CAZADOR DEL CEMENTERIO', title: 'HOMBRE LOBO',
    detail: key.includes('GOLPES') ? 'Seguí chocando o disparando' : 'Te persigue: esquivá sus patadas', icon: 'warning', color: '#ffac92',
    metric: key.match(/(\d+) GOLPES/)?.[1] || '3', unit: 'IMPACTOS', tone: 'danger' });
  if (key.includes('CONGELADO') || key.startsWith('FRIO /')) return notice({ category: key.includes('CONGELADO') ? 'EFECTO RECIBIDO' : 'IMPACTO CONFIRMADO',
    title: key.includes('CONGELADO') ? 'CONGELADO' : 'RIVAL RALENTIZADO', detail: key.includes('CONGELADO') ? 'El control vuelve en unos segundos' : 'Aprovechá para adelantarlo',
    icon: 'snow', color: '#a2e9ff', tone: 'cold' });
  if (key.includes('HECHIZO')) return notice({ category: 'EFECTO RECIBIDO', title: 'BAJO UN HECHIZO',
    detail: 'Tu velocidad está reducida', icon: 'orb', color: '#c5a1ff', tone: 'danger' });
  if (key.startsWith('TRAMPOLIN')) return notice({ category: 'SALTO ESPECIAL', title: '¡AL AIRE!',
    detail: 'Recogé las monedas durante el salto', icon: 'boost', color: '#91e7ff', tone: 'boost' });
  if (key.includes('VENDE AJO') || key.startsWith('CAMIONETA /')) return notice({ category: 'OBSTÁCULO EN PISTA', title: 'CAMIONETA VENDE AJO',
    detail: key.includes('GOLPES RESTANTES') ? 'Seguí chocando o disparando' : 'Abrite paso con choques o disparos',
    icon: 'warning', color: '#ffb879', metric: key.match(/(\d+) GOLPES/)?.[1] || '', unit: 'RESTANTES', tone: 'danger' });
  if (/BOMBA|IMPACTO|EMBIST|LAVA|METEOR|SUSTANCIA|TUMBA|APARICION|CARAMBANO|BOLA DE NIEVE|TRONCO|CHORRO|ROCA|MINA|MURO|DISPARO|RAYO|REMOLINO|FUEGO|PATADA/.test(key)) {
    return notice({ category: 'CUIDADO EN LA PISTA', detail: parts.join(' · ') || 'Mantené el control y seguí corriendo',
      icon: 'warning', color: '#ff9c8a', tone: 'danger' });
  }
  return base;
}
