// The epilogue reuses the intact 1999 shop without rewriting earlier timelines.
export const CHAPTER16_EPILOGUE_DIALOGUES = Object.freeze({
  arrival: [
    { speaker: "NEONBOY", text: "La disquería está intacta... Volvimos a 1999." },
    { speaker: "DESCONECTADA", text: "A una línea temporal estabilizada. Lo que viste destruido no desapareció de nuestra historia; llegamos antes de que ocurriera." },
    { speaker: "NEONBOY", text: "Entonces esta vez podemos dejarla en paz. Voy a saludar a los demás." },
  ],
  tito: [
    { speaker: "TITO", text: "¡NeonBoy! ¿Dónde carajo te metiste?" },
    { speaker: "NEONBOY", text: "No me vas a creer, Tito. Salvé el universo." },
    { speaker: "TITO", text: "Bueno, pero... ¿trajiste la cinta?" },
    { speaker: "NEONBOY", text: "¡No podés ser tan hinchapelotas!" },
    { speaker: "TITO", text: "¿Qué querés? ¡Tengo una disquería que atender!" },
  ],
  roxy: [
    { speaker: "ROXY", text: "¿Y qué pasó con Rulo?" },
    { speaker: "NEONBOY", text: "Encontró lo que estaba buscando. El problema es que casi nos cuesta todo." },
    { speaker: "ROXY", text: "Siempre pensé que estaba medio loco." },
    { speaker: "NEONBOY", text: "Sí... Pero esta vez se pasó de rosca." },
  ],
  hugo: [
    { speaker: "HUGO", text: "Entonces la señal finalmente desapareció." },
    { speaker: "NEONBOY", text: "Eso parece." },
    { speaker: "HUGO", text: "¿Y la grabación?" },
    { speaker: "NEONBOY", text: "La próxima vez que encontremos un canal desconocido, mejor no lo tocamos." },
    { speaker: "HUGO", text: "Me parece una excelente idea." },
  ],
  farewell: [
    { speaker: "DESCONECTADA", text: "Creo que llegó el momento de volver a mi época." },
    { speaker: "NEONBOY", text: "¿Segura? Acá por lo menos la gente te mira cuando le hablás." },
    { speaker: "DESCONECTADA", text: "Por eso mismo tengo que regresar. Quiero que en mi ciudad vuelvan a hacerlo." },
    { speaker: "NEONBOY", text: "Bueno... Si alguna vez volvés, te invito a un recital." },
    { speaker: "DESCONECTADA", text: "Trato hecho." },
  ],
  song: [
    { speaker: "NEONBOY", text: "Después de todo lo que pasó... Creo que ya era hora de escuchar un poco de música." },
  ],
});

export const CHAPTER16_EPILOGUE_SONGS = import.meta.glob("../assets/neonboy-animaciones/capitulo16/epilogue-song.mp3", { eager: true, query: "?url", import: "default" });
export const chapter16EpilogueSongUrl = Object.values(CHAPTER16_EPILOGUE_SONGS)[0] || null;
