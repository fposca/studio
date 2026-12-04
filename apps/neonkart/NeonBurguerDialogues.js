export const NEONBURGUER_TOPICS = Object.freeze([
  { id: 'footArsenal', label: '¿Armas para combatir a pie?', lines: [
    { speaker: 'NEONBOY', text: 'Quiero una escopeta, fuego o una bazuca para cuando me bajo.' },
    { speaker: 'EMPLEADO', products: ['footShotgun', 'footFlamethrower', 'footRocketLauncher'], text: 'En A pie: escopeta por 680, lanzallamas por 1050 y bazuca de mano por 1450. Traen munición inicial. Bajate con E, elegí con Q y dispará con F o clic. Cada arma tiene su propia potencia.' },
    { speaker: 'EMPLEADO', products: ['footShells', 'footFuel', 'footRockets'], text: 'En Munición: seis cartuchos por 60, seis ráfagas de fuego por 90 o dos cohetes de mano por 180. El arma es permanente para este avatar; las cargas que sobren quedan guardadas entre carreras.' },
  ] },
  { id: 'motors', label: '¿Cuánto salen los motores?', lines: [
    { speaker: 'NEONBOY', text: 'Quiero que el kart tire más. ¿Por dónde empiezo?' },
    { speaker: 'EMPLEADO', products: ['motor1', 'motor2', 'motor3'], text: 'El motor callejero sale 120 monedas. Después viene el turbo por 260 y el de competición por 520. Se instalan en ese orden y cada uno mejora velocidad y aceleración.' },
  ] },
  { id: 'wheels', label: 'Contame de las ruedas', lines: [
    { speaker: 'NEONBOY', text: '¿Una misma rueda sirve para nieve, agua y saltos?' },
    { speaker: 'EMPLEADO', products: ['jump', 'water', 'winter'], text: 'No. Las saltadoras cuestan 140, las anfibias 160 y las invernales 160. Podés tener las tres, pero equipás una por vez. Cambiarlas después es gratis.' },
    { speaker: 'EMPLEADO', products: ['snowChains'], text: 'Para correr en Glaciar y 7 Lagos, las cadenas son obligatorias. Salen 220 monedas, se instalan en este vehiculo y sirven con cualquier rueda, incluso la invernal.' },
  ] },
  { id: 'weapons', label: '¿Y las armas?', lines: [
    { speaker: 'NEONBOY', text: 'Quiero salir mejor armado. ¿Cuánto me va a costar?' },
    { speaker: 'EMPLEADO', products: ['shrapnelMount', 'bazookaMount', 'shrapnelAmmo', 'bazookaAmmo'], text: 'La montura de metralleta vale 220 y la de bazuca 420. El cargador de diez disparos cuesta 25; cada cohete, 60. Cada montura trae una carga inicial; después comprá recargas. En carrera, F dispara y Q cambia de arma.' },
  ] },
  { id: 'shields', label: '¿Cómo funciona el escudo?', lines: [
    { speaker: 'NEONBOY', text: '¿Puedo evitar un ataque fuerte sin perder energía?' },
    { speaker: 'EMPLEADO', products: ['shieldPack'], text: 'El escudo cuesta 900 monedas por tres cargas. Cada impacto, congelamiento o hechizo bloqueado consume una. Podés guardar hasta nueve, y las que sobren siguen disponibles en la próxima carrera.' },
  ] },
  { id: 'savings', label: '¿Qué pasa con mis premios?', lines: [
    { speaker: 'NEONBOY', text: 'Si gasto mis monedas, ¿pierdo los corazones o el poder del auto?' },
    { speaker: 'EMPLEADO', text: 'Los premios que ya desbloqueaste se quedan. Pero gastar baja tu saldo: para llegar al siguiente premio vas a tener que juntar esas monedas otra vez.' },
  ] },
  { id: 'advice', label: 'Recomendame una mejora', lines: [
    { speaker: 'NEONBOY', text: 'Tengo pocas monedas. ¿Qué comprarías primero?' },
    { speaker: 'EMPLEADO', products: ['motor1', 'winter', 'water'], text: 'Si todavía no conocés el circuito, empezá por el motor callejero. En hielo convienen las invernales; bajo el agua, las anfibias. Guardá munición para cuando realmente la necesites.' },
  ] },
]);
