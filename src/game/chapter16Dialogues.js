const line = (speaker, text, number) => ({ speaker, text, audioId: `${speaker.toLowerCase()}-cap16-${String(number).padStart(2, "0")}.mp3` });

export const CHAPTER16_DIALOGUES = Object.freeze({
  intro: [
    line("NEONBOY", "Bueno... Creo que definitivamente llegamos al final del universo.", 1),
    line("DESCONECTADA", "Este lugar no pertenece a ninguna época.", 1),
    line("NEONBOY", "Genial. Espero que al menos tenga salida de emergencia.", 2),
    line("DESCONECTADA", "La transmisión está concentrándose en el centro.", 2),
    line("NEONBOY", "Entonces Rulo debe estar ahí.", 3),
  ],
  encounter: [
    line("NEONBOY", "¡Rulo! ¡Se terminó esta locura!", 4),
    line("RULO", "Escuchá, hermano... ¿No es la música más increíble que oíste en tu vida?", 1),
    line("NEONBOY", "Escucho interferencia, gritos y un amplificador que parece estar muriéndose.", 5),
    line("RULO", "Todavía no aprendiste a escuchar.", 2),
    line("NEONBOY", "Me hiciste recorrer medio universo para recuperar esos fragmentos.", 6),
    line("RULO", "Porque necesitaba que alguien hiciera lo que yo no podía.", 3),
    line("NEONBOY", "¿Y ahora qué? ¿Vas a destruir todas las dimensiones?", 7),
    line("RULO", "No quiero destruirlas. Quiero escuchar lo que existe cuando todas suenan juntas.", 4),
    line("DESCONECTADA", "Eso destruiría la separación entre las realidades.", 3),
    line("RULO", "Quizás esa separación nunca debió existir.", 5),
    line("NEONBOY", "Bueno, hermano... Se terminó el recital.", 8),
  ],
  shield: [
    line("RULO", "¡La señal está despertando! ¡Ya casi podemos escucharla completa!", 6),
    line("NEONBOY", "¡Lo único que voy a escuchar es cómo se rompe ese escudo!", 9),
  ],
  anomaly: [
    line("RULO", "Un momento... Esto no estaba en la grabación.", 7),
    line("NEONBOY", "¿Qué pasa? ¿Perdiste el control?", 10),
    line("RULO", "¡La señal no está respondiendo!", 8),
    line("DESCONECTADA", "¡NeonBoy! ¡No era música! ¡Estaba utilizando la transmisión para entrar a nuestras dimensiones!", 4),
    line("RULO", "Yo... solo quería escucharla.", 9),
    line("NEONBOY", "¡Y casi destruís todo por eso!", 11),
  ],
  defeat: [
    line("RULO", "No puede ser... Era perfecta.", 10),
    line("NEONBOY", "Ahí estuvo tu problema, Rulo.", 12),
    line("RULO", "¿Qué?", 11),
    line("NEONBOY", "Te obsesionaste tanto con encontrar la música perfecta que te olvidaste de escuchar la que tenías enfrente.", 13),
    line("RULO", "Yo solamente quería escuchar algo que nadie más había escuchado.", 12),
    line("NEONBOY", "Y para conseguirlo casi destruís todo.", 14),
    line("RULO", "Creí que podía controlarla.", 13),
    line("NEONBOY", "Pero ella te estaba usando a vos.", 15),
    line("RULO", "¿Y ahora qué va a pasar conmigo?", 14),
    line("NEONBOY", "Primero vamos a salir vivos de acá. Después hablamos.", 16),
    line("DESCONECTADA", "¡NeonBoy! ¡La transmisión está colapsando!", 5),
    line("NEONBOY", "¡Bueno, Rulo! ¡Se terminó tu recital!", 17),
  ],
});

// Only files actually provided by the user are requested. Missing voice stays subtitled.
const suppliedVoices = import.meta.glob("../assets/neonboy-animaciones/capitulo16/*.mp3", { eager: true, query: "?url", import: "default" });
export function chapter16VoiceUrl(audioId) {
  return suppliedVoices[`../assets/neonboy-animaciones/capitulo16/${audioId}`] || null;
}
