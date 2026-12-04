import { actorGuideShot } from "./halloweenGuideCamera.js";

export const WELCOME_TOUR_STEPS = [
  { id: "welcome", label: "Movimiento", eyebrow: "PRIMEROS PASOS / CONTROLES", title: "Movete a tu ritmo.",
    text: "Caminá con WASD o las flechas. En el celular usá el joystick de la izquierda; arrastrá la pantalla para mirar y tocá CORRER si querés acelerar.", action: "Moverse, mirar y correr", hint: "Los corazones indican tu vida. Si los perdés, podés volver a tu última partida guardada.", icon: "compass" },
  { id: "instrumental", label: "Interacción", eyebrow: "TOCAR / HABLAR / RECOGER", title: "Acercate y tocá.",
    text: "Cuando estés cerca de un disco, personaje u objeto, aparece una indicación. Tocá E o el botón de interacción para abrirlo, hablar o recogerlo.", action: "Interactuar", hint: "El Archivo de secretos registra tus hallazgos; los objetos recogidos se conservan en tu partida.", icon: "disc", group: "instrumental" },
  { id: "band", label: "Música", eyebrow: "DISCOS / ROCKOLA", title: "Escuchá la tienda.",
    text: "Los discos abren canciones y la rockola reproduce videos. Explorar y escuchar también te ayuda a descubrir nuevas pistas.", action: "Abrir disco o rockola", hint: "Los controles de música y efectos están separados en Ajustes.", icon: "music", group: "band" },
  { id: "story", label: "Objetivos", eyebrow: "GUÍA / ARCHIVO", title: "Seguí las pistas.",
    text: "Hablá con personajes, observá el entorno y buscá secretos. La Guía muestra el objetivo actual; el Archivo indica lo que ya descubriste.", action: "Consultar GUÍA y Archivo", hint: "Podés explorar libremente: la Guía orienta sin revelar la solución.", icon: "people" },
  { id: "return", label: "Otra realidad", eyebrow: "VISTA / VISIÓN", title: "Mirá de otra manera.",
    text: "Cuando consigas los anteojos, el botón VISIÓN C activa una vista alternativa por un tiempo. También podés cambiar la cámara con V.", action: "VISION C y cambio de cámara", hint: "No hace falta descubrir todo de una vez. Podés volver a este tutorial desde Ajustes.", icon: "compass" },
];

export function welcomeTourShots({ player, albums, positions, actors, obstacles, layout }) {
  const hero = actorGuideShot(player, player.yaw + Math.PI, obstacles, layout);
  function albumShot(group, preferred) {
    const index = albums.findIndex(a => a.id === preferred && a.group === group);
    const spot = positions[index >= 0 ? index : albums.findIndex(a => a.group === group)];
    return { position: { x: spot.x + Math.sin(spot.yaw) * 4.2, y: 2.9, z: spot.z + Math.cos(spot.yaw) * 4.2 },
      focus: { x: spot.x, y: 2.15, z: spot.z }, duration: 8, travel: 2.6 };
  }
  const people = ["roxy", "rulo"].flatMap(id => {
    const actor = actors.get(id);
    return actor ? [{ ...actorGuideShot(actor.root.position, actor.root.rotation.y, obstacles, layout), step: 3, duration: 4.8, travel: 1.8 }] : [];
  });
  return { stops: [
    { ...hero, step: 0, duration: 5, travel: 1.8 },
    { ...albumShot("instrumental", "gloom"), step: 1 },
    { ...albumShot("band", "holy-fire"), step: 2 },
    ...people,
    { return: true, step: 4, duration: 5, travel: 2.6 },
  ] };
}
