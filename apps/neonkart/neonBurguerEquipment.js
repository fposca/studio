// One set of rules is used both by the catalogue buttons and the transaction.
export function shopOffer(item, vehicle, balance, raceAmmo = null) {
  const blocked = (label, reason) => ({ action: 'blocked', label, reason, disabled: true });
  const installed = (label = 'INSTALADO') => ({ action: 'installed', label, reason: 'Ya está instalado en este vehículo.', disabled: true });
  if (!item) return blocked('NO DISPONIBLE', 'Producto no disponible.');
  if (item.kind === 'motor') {
    if (vehicle.motor === item.level) return installed();
    if (vehicle.motor > item.level) return blocked('COMPRADO', 'Ya tenés instalado un motor superior.');
    if (vehicle.motor < item.level - 1) return blocked('REQUIERE MOTOR ANTERIOR', 'Primero necesitás el motor anterior.');
  }
  if (item.kind === 'wheel') {
    if (vehicle.wheel === item.id) return installed('INSTALADAS');
    if (vehicle.wheels?.includes(item.id)) return { action: 'equip', label: 'INSTALAR GRATIS', disabled: false };
  }
  if (item.kind === 'chains' && vehicle.chains) return installed('CADENAS INSTALADAS');
  if (item.kind === 'cosmetic' && vehicle.cosmetics?.includes(item.id)) return installed('EQUIPADO');
  if (item.kind === 'avatar' && vehicle.avatar?.includes(item.id)) return installed('ACTIVO');
  if (item.kind === 'mount' && vehicle.mounts?.includes(item.weapon)) return installed('MONTURA INSTALADA');
  if (item.kind === 'footWeapon' && vehicle.footWeapons?.includes(item.weapon)) return installed('ARMA A PIE COMPRADA');
  if (item.kind === 'footAmmo') {
    if (!vehicle.footWeapons?.includes(item.weapon)) return blocked('REQUIERE ARMA A PIE', 'Primero comprá el arma a pie de esta recarga.');
    const count = vehicle.footAmmo?.[item.weapon] || 0;
    if (count + item.amount > item.cap) return blocked('MUNICIÓN COMPLETA', `Tenés ${count}/${item.cap}. La recarga debe entrar completa.`);
  }
  if (item.kind === 'shield' && (vehicle.shields || 0) + item.amount > item.cap)
    return blocked('ESCUDO LLENO', 'El máximo es de 9 cargas; el paquete debe entrar completo.');
  if (item.kind === 'ammo') {
    if (!vehicle.mounts?.includes(item.weapon)) return blocked('REQUIERE MONTURA', 'Primero necesitás la montura de esta arma.');
    const count = (raceAmmo || vehicle.ammo)?.[item.weapon] || 0;
    if (count + item.amount > item.cap) return blocked('SIN ESPACIO PARA LA RECARGA', `Esta recarga supera el límite de ${item.cap}. Tenés ${count} cargas.`);
  }
  if (balance < item.price) return blocked(`FALTAN ${item.price - balance} MONEDAS`, 'No te alcanzan las monedas.');
  return { action: 'buy', disabled: false, label: ['ammo', 'footAmmo'].includes(item.kind) ? 'COMPRAR Y CARGAR' : item.kind === 'shield' ? 'COMPRAR 3 CARGAS' : 'COMPRAR E INSTALAR', balanceAfter: balance - item.price };
}

export function installationMessage(item, racing = false) {
  if (item.kind === 'footWeapon') return 'Arma a pie lista con munición inicial. Bajate con E, elegila con Q y dispará con F o clic. El arma y la munición sobrante quedan guardadas para este avatar.';
  if (item.kind === 'footAmmo') return `${item.amount} cargas a pie guardadas. Q para elegir el arma; F o clic para disparar. Se descuentan al disparar, no al iniciar una carrera.`;
  if (item.kind === 'shield') return 'Tres cargas de escudo listas para este vehículo. Cada ataque bloqueado gasta una; las restantes se conservan entre carreras.';
  if (item.kind === 'ammo') return racing
    ? `${item.amount} ${item.weapon === 'bazooka' ? 'cohete cargado' : 'disparos cargados'}. Listos para usar al volver a la pista.`
    : `${item.amount} ${item.weapon === 'bazooka' ? 'cohete reservado' : 'disparos reservados'} para la próxima carrera.`;
  if (item.kind === 'mount') return 'Arma instalada con una carga inicial. Al largar aparece en Armamento: F dispara y Q cambia de arma. Las recargas extra se compran aparte.';
  if (item.kind === 'cosmetic') return 'Adorno instalado en este vehículo. Es permanente y solo visual.';
  if (item.kind === 'avatar') return 'Mejora permanente activada para este personaje a pie.';
  if (item.kind === 'chains') return 'Cadenas instaladas en este vehiculo. Mejoran el agarre en hielo y nieve; ya podes correr en Glaciar y 7 Lagos con cualquier rueda.';
  if (item.kind === 'wheel') return 'Ruedas instaladas. Podés volver a cambiarlas gratis.';
  return 'Motor instalado. La velocidad y la aceleración ya están mejoradas.';
}
