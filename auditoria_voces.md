# Auditoría de voces — NeonBoy Universe (capítulos 1–16)

Generado a partir del código fuente y archivos presentes en el proyecto. Los CSV están en UTF-8 con BOM y usan punto y coma como separador.

## Alcance y criterio

Se inventariaron intervenciones con hablante, líneas de conversación, elecciones visibles de NeonBoy, monólogos en paneles, subtítulos de combate, llamadas, cinemáticas y epílogo. La variante Halloween/Android se incluye dentro del capítulo 1 y se distingue por escenario. Las pistas de interfaz, objetivos, carteles y efectos de sonido sin frase no se contabilizan.

**EXISTE + CONECTADO** significa que el archivo está físicamente presente y que la ruta de ejecución tiene un resolver/reproductor para esa línea. Esto verifica la integración técnica, no que el contenido audible coincida palabra por palabra con el texto ni que la reproducción se haya probado en un dispositivo. **FALTA** significa que hay un nombre/ruta esperado pero no se encontró el archivo. **SIN ASIGNAR** significa que el código no define audio para esa intervención. Las opciones de respuesta visibles se listan aunque no se vocalicen automáticamente.

## Totales

| Métrica | Cantidad |
|---|---:|
| Intervenciones inventariadas | 1051 |
| Frases únicas por personaje + texto literal | 1039 |
| Intervenciones repetidas en otros eventos/escenarios | 12 |
| Intervenciones con audio físico y conectado | 121 |
| Intervenciones sin audio técnico verificado | 930 |
| Frases únicas con al menos una intervención grabada y conectada | 121 |
| Frases únicas sin ninguna intervención grabada y conectada | 918 |
| Cobertura real de intervenciones | 11.5 % |
| Cobertura de frases únicas | 11.6 % |
| Archivos fuente de voz encontrados | 168 |

Una misma frase puede estar grabada en una versión del juego y carecer de integración en otra. Por eso se muestran cobertura por intervención y por frase única.

## Por capítulo

| Capítulo | Intervenciones | Con audio conectado |
|---:|---:|---:|
| 1 | 194 | 121 |
| 2 | 81 | 0 |
| 3 | 201 | 0 |
| 4 | 100 | 0 |
| 5 | 1 | 0 |
| 6 | 33 | 0 |
| 7 | 12 | 0 |
| 8 | 41 | 0 |
| 9 | 25 | 0 |
| 10 | 17 | 0 |
| 11 | 71 | 0 |
| 12 | 20 | 0 |
| 13 | 34 | 0 |
| 14 | 61 | 0 |
| 15 | 101 | 0 |
| 16 | 59 | 0 |

## Por personaje

| Personaje | Intervenciones |
|---|---:|
| NEONBOY | 495 |
| RULO | 92 |
| HUGO | 66 |
| TITO | 61 |
| RIKY | 44 |
| ROXY | 40 |
| EL JUEZ DEL ABISMO | 25 |
| DESCONECTADA | 22 |
| CHARLY | 17 |
| BARQUERO | 16 |
| LA DESCONECTADA | 16 |
| PIXEL | 15 |
| NICO | 13 |
| SOBERANO | 13 |
| VICKY | 12 |
| CENTINELA 09 | 10 |
| VIAJERO | 9 |
| TESTIGO DE LAS CENIZAS | 8 |
| VIGILANTE | 8 |
| ALMA ERRANTE | 7 |
| NEX-9 | 7 |
| VOZ DESCONOCIDA | 5 |
| EL REGUETONERO | 4 |
| GUARDIÁN DE HOLY FIRE | 4 |
| GUARDIÁN DE UNHOLY FIRE | 4 |
| VOZ DEL TRONO | 4 |
| ARCHIVISTA | 3 |
| CENTINELA DEL ABISMO | 3 |
| CIUDADANO | 3 |
| NEON EVIL | 3 |
| CLAUDIA | 2 |
| DIEGO | 2 |
| GERA | 2 |
| MAXI | 2 |
| MEDUSA | 2 |
| PABLITO | 2 |
| PEATÓN | 2 |
| SKELETON-HOLY | 2 |
| SKELETON-UNHOLY | 2 |
| BONES | 1 |
| FREDDY | 1 |
| GUARDIÁN DE HOLY/UNHOLY FIRE | 1 |
| JASON | 1 |

## Archivos de voz existentes sin uso verificado

Se encontraron 47 archivos fuente sin conexión demostrable a una intervención de este inventario. Las copias de builds Android/web, música y efectos SFX no se cuentan como grabaciones fuente.

- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-24-Así-que-derrotaste-a-mi-pequeño-sirviente...-Qué.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-25-Cinco-preguntas-sobre-la-existencia.-Cinco-oport.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-25-Y-cuidado-con-tus-respuestas...-llevo-siglos-esc.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-26-Decime,-mortal...-¿qué-convierte-realmente-a-alg.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-26-El-dominio-propio...-Qué-respuesta-tan-irritante.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-26-Ja,-ja,-ja!-Confundís-el-poder-con-la-necesidad.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-27-¡Maldita-sea!-Los-valientes-siempre-arruinan-mis.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-27-¡Qué-decepción!-Hasta-mis-sombras-saben-más-sobr.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-27-Qué-es-el-verdadero-valor.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-28-Cuándo-es-verdaderamente-libre-un-ser.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-31-Responsabilidad...-¡Qué-palabra-desagradable!-Po.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-36-¡Ja!-La-libertad-sin-responsabilidad-es-una-jaul.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-36-Responsabilidad...-¡Qué-palabra-desagradable!-Po.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-37-¿Redención-¡Otra-de-esas-ideas-que-me-complican.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-37-Si-todos-llevan-oscuridad-dentro...-¿qué-disting.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-38-Crear...-incluso-sabiendo-que-todo-termina.-Quiz.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-38-Ja,-ja,-ja!-Pretender-ser-perfecto...-Esa-mentir.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-38-Última-pregunta,-NeonBoy...-Si-todo-lo-que-const.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-40-¡Imposible!-¡Nadie-había-superado-mi-juicio!.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-40-¡Qué-existencia-tan-pequeña!-Vivir-para-impresio.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-43-¿Creíste-que-iba-a-dejarte-marchar-por-responder.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-44-¡Ja,-ja,-ja!-¡La-ignorancia-humana-nunca-deja-de.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-44-No-puede-ser!...-¡Un-simple-músico-derrotando-al.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-44-Pero-no-te-preocupes...-¡también-disfruto-destru.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-44-Tu-alma-no-ha-superado-mi-juicio.mp3`
- `src/assets/neonboy-animaciones/voces/demonio final/Demonio-2026-11-03-16-44-YO-NO-PIERDO-JAMÁS!.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-13-neonboy-intro-01.mp3-Año-1999...-¿Otra-vez-¿Cómo.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-14-Hay-algo-extraño-en-este-lugar...-Y-no-estoy-hab.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-14-Si-esto-es-una-simulación,-por-lo-menos-podrían.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-15-¡Vas-a-pagar-por-eso!.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-15-Para-ser-un-demonio,-hablás-demasiado.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-15-Te-faltaron-un-par-de-ensayos,-amigo.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-18-Yippee-kai-ie,-hijo-de-mala-madre!.mp3`
- `src/assets/neonboy-animaciones/voces/neonboy/Noob-Saibot-2026-11-03-21-19-Los-demonios-tienen-el-infierno...-Yo-tengo-mi-g.mp3`
- `src/assets/neonboy-animaciones/voces/roxy/roxy¿Otra-vez-vos-¿No-te-había-dicho-que-te-fueras.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-bien pibe que mas queres.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-con esa mascara seguro no ves.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-Es-un-solo-muy-complicado,-pibe!.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-ese disco es una leyenda.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-flojo pibe.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-ja esa estuvo buna.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-No-confundas-tecnología-con-magia-negra!.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-Puede-ser...-pero-a-mí-no-me-saques-mi-amplifica.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-tu guitarra suena como una licuadora.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/rulo-una espuesta tan debil como amplificadr.mp3`
- `src/assets/neonboy-animaciones/voces/rulo/ruo-elegi bien no todas las preguntas.mp3`
- `src/assets/neonboy-animaciones/voces/tito/tito-Bien,-pibe.-¿Qué-más-querés-saber.mp3`

## Referencias rotas o rutas esperadas sin archivo

Se identificaron 311 referencias explícitas a voces ausentes. Cuando un módulo conserva un `audioId` o `futureAudio` pero no llama a un reproductor, el CSV también lo marca **NO CONECTADO**.

- Cap. 10 — `src/game/Chapter10Sequence.jsx:9` — `archivista-cap10-01.mp3` (ID: `src/game/Chapter10Sequence.jsx:9:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:10` — `neonboy-cap10-01.mp3` (ID: `src/game/Chapter10Sequence.jsx:10:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:11` — `archivista-cap10-02.mp3` (ID: `src/game/Chapter10Sequence.jsx:11:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:14` — `hugo-cap10-01.mp3` (ID: `src/game/Chapter10Sequence.jsx:14:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:15` — `neonboy-cap10-02.mp3` (ID: `src/game/Chapter10Sequence.jsx:15:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:16` — `hugo-cap10-02.mp3` (ID: `src/game/Chapter10Sequence.jsx:16:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:17` — `neonboy-cap10-03.mp3` (ID: `src/game/Chapter10Sequence.jsx:17:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:18` — `hugo-cap10-03.mp3` (ID: `src/game/Chapter10Sequence.jsx:18:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:19` — `neonboy-cap10-04.mp3` (ID: `src/game/Chapter10Sequence.jsx:19:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:20` — `hugo-cap10-04.mp3` (ID: `src/game/Chapter10Sequence.jsx:20:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:21` — `hugo-cap10-05.mp3` (ID: `src/game/Chapter10Sequence.jsx:21:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:24` — `hugo-cap10-06.mp3` (ID: `src/game/Chapter10Sequence.jsx:24:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:25` — `neonboy-cap10-05.mp3` (ID: `src/game/Chapter10Sequence.jsx:25:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:26` — `hugo-cap10-07.mp3` (ID: `src/game/Chapter10Sequence.jsx:26:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:27` — `neonboy-cap10-06.mp3` (ID: `src/game/Chapter10Sequence.jsx:27:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:28` — `voz-abismo-cap10-01.mp3` (ID: `src/game/Chapter10Sequence.jsx:28:4`)
- Cap. 10 — `src/game/Chapter10Sequence.jsx:29` — `neonboy-cap10-07.mp3` (ID: `src/game/Chapter10Sequence.jsx:29:4`)
- Cap. 11 — `src/game/underworldDialogues.js:17` — `neonboy-infierno-intro-01.mp3` (ID: `neonboy-infierno-intro-01`)
- Cap. 11 — `src/game/underworldDialogues.js:18` — `neonboy-infierno-intro-02.mp3` (ID: `neonboy-infierno-intro-02`)
- Cap. 11 — `src/game/underworldDialogues.js:19` — `neonboy-infierno-intro-03.mp3` (ID: `neonboy-infierno-intro-03`)
- Cap. 11 — `src/game/underworldDialogues.js:23` — `alma-01.mp3` (ID: `alma-01`)
- Cap. 11 — `src/game/underworldDialogues.js:24` — `neonboy-alma-01.mp3` (ID: `neonboy-alma-01`)
- Cap. 11 — `src/game/underworldDialogues.js:25` — `alma-02.mp3` (ID: `alma-02`)
- Cap. 11 — `src/game/underworldDialogues.js:26` — `neonboy-alma-02.mp3` (ID: `neonboy-alma-02`)
- Cap. 11 — `src/game/underworldDialogues.js:27` — `alma-03.mp3` (ID: `alma-03`)
- Cap. 11 — `src/game/underworldDialogues.js:28` — `neonboy-alma-03.mp3` (ID: `neonboy-alma-03`)
- Cap. 11 — `src/game/underworldDialogues.js:29` — `alma-04.mp3` (ID: `alma-04`)
- Cap. 11 — `src/game/underworldDialogues.js:33` — `alma-05.mp3` (ID: `alma-05`)
- Cap. 11 — `src/game/underworldDialogues.js:34` — `neonboy-alma-04.mp3` (ID: `neonboy-alma-04`)
- Cap. 11 — `src/game/underworldDialogues.js:35` — `alma-06.mp3` (ID: `alma-06`)
- Cap. 11 — `src/game/underworldDialogues.js:39` — `barquero-01.mp3` (ID: `barquero-01`)
- Cap. 11 — `src/game/underworldDialogues.js:40` — `neonboy-barquero-01.mp3` (ID: `neonboy-barquero-01`)
- Cap. 11 — `src/game/underworldDialogues.js:41` — `barquero-02.mp3` (ID: `barquero-02`)
- Cap. 11 — `src/game/underworldDialogues.js:42` — `neonboy-barquero-02.mp3` (ID: `neonboy-barquero-02`)
- Cap. 11 — `src/game/underworldDialogues.js:43` — `barquero-03.mp3` (ID: `barquero-03`)
- Cap. 11 — `src/game/underworldDialogues.js:44` — `neonboy-barquero-03.mp3` (ID: `neonboy-barquero-03`)
- Cap. 11 — `src/game/underworldDialogues.js:45` — `barquero-04.mp3` (ID: `barquero-04`)
- Cap. 11 — `src/game/underworldDialogues.js:46` — `neonboy-barquero-04.mp3` (ID: `neonboy-barquero-04`)
- Cap. 11 — `src/game/underworldDialogues.js:47` — `barquero-05.mp3` (ID: `barquero-05`)
- Cap. 11 — `src/game/underworldDialogues.js:51` — `barquero-06.mp3` (ID: `barquero-06`)
- Cap. 11 — `src/game/underworldDialogues.js:52` — `neonboy-barquero-05.mp3` (ID: `neonboy-barquero-05`)
- Cap. 11 — `src/game/underworldDialogues.js:53` — `barquero-07.mp3` (ID: `barquero-07`)
- Cap. 11 — `src/game/underworldDialogues.js:57` — `barquero-08.mp3` (ID: `barquero-08`)
- Cap. 11 — `src/game/underworldDialogues.js:58` — `neonboy-barquero-06.mp3` (ID: `neonboy-barquero-06`)
- Cap. 11 — `src/game/underworldDialogues.js:59` — `barquero-09.mp3` (ID: `barquero-09`)
- Cap. 11 — `src/game/underworldDialogues.js:60` — `neonboy-barquero-07.mp3` (ID: `neonboy-barquero-07`)
- Cap. 11 — `src/game/underworldDialogues.js:64` — `centinela-01.mp3` (ID: `centinela-01`)
- Cap. 11 — `src/game/underworldDialogues.js:65` — `neonboy-centinela-01.mp3` (ID: `neonboy-centinela-01`)
- Cap. 11 — `src/game/underworldDialogues.js:68` — `centinela-02.mp3` (ID: `centinela-02`)
- Cap. 11 — `src/game/underworldDialogues.js:69` — `neonboy-centinela-02.mp3` (ID: `neonboy-centinela-02`)
- Cap. 11 — `src/game/underworldDialogues.js:72` — `centinela-03.mp3` (ID: `centinela-03`)
- Cap. 11 — `src/game/underworldDialogues.js:73` — `neonboy-centinela-03.mp3` (ID: `neonboy-centinela-03`)
- Cap. 11 — `src/game/underworldDialogues.js:77` — `testigo-01.mp3` (ID: `testigo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:78` — `neonboy-testigo-01.mp3` (ID: `neonboy-testigo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:79` — `testigo-02.mp3` (ID: `testigo-02`)
- Cap. 11 — `src/game/underworldDialogues.js:80` — `neonboy-testigo-02.mp3` (ID: `neonboy-testigo-02`)
- Cap. 11 — `src/game/underworldDialogues.js:81` — `testigo-03.mp3` (ID: `testigo-03`)
- Cap. 11 — `src/game/underworldDialogues.js:82` — `neonboy-testigo-03.mp3` (ID: `neonboy-testigo-03`)
- Cap. 11 — `src/game/underworldDialogues.js:83` — `testigo-04.mp3` (ID: `testigo-04`)
- Cap. 11 — `src/game/underworldDialogues.js:84` — `neonboy-testigo-04.mp3` (ID: `neonboy-testigo-04`)
- Cap. 11 — `src/game/underworldDialogues.js:85` — `testigo-05.mp3` (ID: `testigo-05`)
- Cap. 11 — `src/game/underworldDialogues.js:88` — `testigo-combate-01.mp3` (ID: `testigo-combate-01`)
- Cap. 11 — `src/game/underworldDialogues.js:91` — `testigo-derrota-01.mp3` (ID: `testigo-derrota-01`)
- Cap. 11 — `src/game/underworldDialogues.js:92` — `neonboy-testigo-05.mp3` (ID: `neonboy-testigo-05`)
- Cap. 11 — `src/game/underworldDialogues.js:96` — `neonboy-puente-nuevo-01.mp3` (ID: `neonboy-puente-nuevo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:99` — `neonboy-puente-nuevo-02.mp3` (ID: `neonboy-puente-nuevo-02`)
- Cap. 11 — `src/game/underworldDialogues.js:102` — `barquero-prueba-01.mp3` (ID: `barquero-prueba-01`)
- Cap. 11 — `src/game/underworldDialogues.js:103` — `neonboy-prueba-01.mp3` (ID: `neonboy-prueba-01`)
- Cap. 11 — `src/game/underworldDialogues.js:104` — `barquero-prueba-02.mp3` (ID: `barquero-prueba-02`)
- Cap. 11 — `src/game/underworldDialogues.js:105` — `neonboy-prueba-02.mp3` (ID: `neonboy-prueba-02`)
- Cap. 11 — `src/game/underworldDialogues.js:108` — `barquero-prueba-03.mp3` (ID: `barquero-prueba-03`)
- Cap. 11 — `src/game/underworldDialogues.js:109` — `barquero-prueba-04.mp3` (ID: `barquero-prueba-04`)
- Cap. 11 — `src/game/underworldDialogues.js:112` — `barquero-listo-01.mp3` (ID: `barquero-listo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:113` — `neonboy-listo-01.mp3` (ID: `neonboy-listo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:116` — `neonboy-barca-01.mp3` (ID: `neonboy-barca-01`)
- Cap. 11 — `src/game/underworldDialogues.js:117` — `barquero-barca-01.mp3` (ID: `barquero-barca-01`)
- Cap. 11 — `src/game/underworldDialogues.js:118` — `neonboy-barca-02.mp3` (ID: `neonboy-barca-02`)
- Cap. 11 — `src/game/underworldDialogues.js:119` — `barquero-barca-02.mp3` (ID: `barquero-barca-02`)
- Cap. 11 — `src/game/underworldDialogues.js:120` — `neonboy-barca-03.mp3` (ID: `neonboy-barca-03`)
- Cap. 11 — `src/game/underworldDialogues.js:123` — `alma-mecanismo-01.mp3` (ID: `alma-mecanismo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:126` — `neonboy-emboscada-01.mp3` (ID: `neonboy-emboscada-01`)
- Cap. 11 — `src/game/underworldDialogues.js:129` — `testigo-escudo-01.mp3` (ID: `testigo-escudo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:130` — `neonboy-escudo-01.mp3` (ID: `neonboy-escudo-01`)
- Cap. 11 — `src/game/underworldDialogues.js:133` — `neonboy-infierno-random-01.mp3` (ID: `neonboy-infierno-random-01`)
- Cap. 11 — `src/game/underworldDialogues.js:134` — `neonboy-infierno-random-02.mp3` (ID: `neonboy-infierno-random-02`)
- Cap. 11 — `src/game/underworldDialogues.js:135` — `neonboy-infierno-random-03.mp3` (ID: `neonboy-infierno-random-03`)
- Cap. 11 — `src/game/underworldDialogues.js:136` — `neonboy-infierno-random-04.mp3` (ID: `neonboy-infierno-random-04`)
- Cap. 11 — `src/game/underworldDialogues.js:137` — `neonboy-infierno-random-05.mp3` (ID: `neonboy-infierno-random-05`)
- Cap. 12 — `src/game/cathedralDialogues.js:28` — `neonboy-custodio-01.mp3` (ID: `neonboy-custodio-01`)
- Cap. 12 — `src/game/cathedralDialogues.js:30` — `neonboy-custodio-02.mp3` (ID: `neonboy-custodio-02`)
- Cap. 12 — `src/game/cathedralDialogues.js:32` — `neonboy-custodio-03.mp3` (ID: `neonboy-custodio-03`)
- Cap. 12 — `src/game/cathedralDialogues.js:34` — `neonboy-custodio-04.mp3` (ID: `neonboy-custodio-04`)
- Cap. 12 — `src/game/cathedralDialogues.js:36` — `neonboy-custodio-05.mp3` (ID: `neonboy-custodio-05`)
- Cap. 12 — `src/game/cathedralDialogues.js:39` — `neonboy-custodio-06.mp3` (ID: `neonboy-custodio-06`)
- Cap. 12 — `src/game/cathedralDialogues.js:41` — `neonboy-custodio-07.mp3` (ID: `neonboy-custodio-07`)
- Cap. 12 — `src/game/cathedralDialogues.js:43` — `neonboy-custodio-08.mp3` (ID: `neonboy-custodio-08`)
- Cap. 12 — `src/game/cathedralDialogues.js:45` — `neonboy-custodio-09.mp3` (ID: `neonboy-custodio-09`)
- Cap. 12 — `src/game/cathedralDialogues.js:47` — `neonboy-custodio-10.mp3` (ID: `neonboy-custodio-10`)
- Cap. 12 — `src/game/cathedralDialogues.js:51` — `neonboy-archivo-pista-01.mp3` (ID: `neonboy-archivo-pista-01`)
- Cap. 12 — `src/game/cathedralDialogues.js:56` — `neonboy-custodio-11.mp3` (ID: `neonboy-custodio-11`)
- Cap. 12 — `src/game/cathedralDialogues.js:58` — `neonboy-custodio-12.mp3` (ID: `neonboy-custodio-12`)
- Cap. 12 — `src/game/cathedralDialogues.js:60` — `neonboy-custodio-13.mp3` (ID: `neonboy-custodio-13`)
- Cap. 12 — `src/game/cathedralDialogues.js:64` — `neonboy-altar-01.mp3` (ID: `neonboy-altar-01`)
- Cap. 12 — `src/game/cathedralDialogues.js:66` — `neonboy-altar-02.mp3` (ID: `neonboy-altar-02`)
- Cap. 12 — `src/game/cathedralDialogues.js:68` — `neonboy-altar-03.mp3` (ID: `neonboy-altar-03`)
- Cap. 12 — `src/game/cathedralDialogues.js:70` — `neonboy-altar-04.mp3` (ID: `neonboy-altar-04`)
- Cap. 12 — `src/game/cathedralDialogues.js:75` — `neonboy-final-01.mp3` (ID: `neonboy-final-01`)
- Cap. 12 — `src/game/cathedralDialogues.js:77` — `neonboy-final-02.mp3` (ID: `neonboy-final-02`)
- Cap. 13 — `src/game/throneDialogues.js:5` — `voz-trono-01.mp3` (ID: `voz-trono-01`)
- Cap. 13 — `src/game/throneDialogues.js:6` — `neonboy-trono-01.mp3` (ID: `neonboy-trono-01`)
- Cap. 13 — `src/game/throneDialogues.js:7` — `voz-trono-02.mp3` (ID: `voz-trono-02`)
- Cap. 13 — `src/game/throneDialogues.js:8` — `neonboy-trono-02.mp3` (ID: `neonboy-trono-02`)
- Cap. 13 — `src/game/throneDialogues.js:9` — `voz-trono-03.mp3` (ID: `voz-trono-03`)
- Cap. 13 — `src/game/throneDialogues.js:10` — `neonboy-trono-03.mp3` (ID: `neonboy-trono-03`)
- Cap. 13 — `src/game/throneDialogues.js:11` — `voz-trono-04.mp3` (ID: `voz-trono-04`)
- Cap. 13 — `src/game/throneDialogues.js:14` — `soberano-01.mp3` (ID: `soberano-01`)
- Cap. 13 — `src/game/throneDialogues.js:15` — `neonboy-soberano-01.mp3` (ID: `neonboy-soberano-01`)
- Cap. 13 — `src/game/throneDialogues.js:16` — `soberano-02.mp3` (ID: `soberano-02`)
- Cap. 13 — `src/game/throneDialogues.js:17` — `neonboy-soberano-02.mp3` (ID: `neonboy-soberano-02`)
- Cap. 13 — `src/game/throneDialogues.js:18` — `soberano-03.mp3` (ID: `soberano-03`)
- Cap. 13 — `src/game/throneDialogues.js:19` — `neonboy-soberano-03.mp3` (ID: `neonboy-soberano-03`)
- Cap. 13 — `src/game/throneDialogues.js:20` — `soberano-04.mp3` (ID: `soberano-04`)
- Cap. 13 — `src/game/throneDialogues.js:21` — `neonboy-soberano-04.mp3` (ID: `neonboy-soberano-04`)
- Cap. 13 — `src/game/throneDialogues.js:22` — `soberano-05.mp3` (ID: `soberano-05`)
- Cap. 13 — `src/game/throneDialogues.js:25` — `soberano-combate-01.mp3` (ID: `soberano-combate-01`)
- Cap. 13 — `src/game/throneDialogues.js:26` — `neonboy-combate-01.mp3` (ID: `neonboy-combate-01`)
- Cap. 13 — `src/game/throneDialogues.js:28` — `neonboy-combate-02.mp3` (ID: `neonboy-combate-02`)
- Cap. 13 — `src/game/throneDialogues.js:30` — `soberano-final-01.mp3` (ID: `soberano-final-01`)
- Cap. 13 — `src/game/throneDialogues.js:31` — `neonboy-final-01.mp3` (ID: `neonboy-final-01`)
- Cap. 13 — `src/game/throneDialogues.js:32` — `soberano-final-02.mp3` (ID: `soberano-final-02`)
- Cap. 13 — `src/game/throneDialogues.js:33` — `neonboy-final-02.mp3` (ID: `neonboy-final-02`)
- Cap. 13 — `src/game/throneDialogues.js:34` — `soberano-final-03.mp3` (ID: `soberano-final-03`)
- Cap. 13 — `src/game/throneDialogues.js:35` — `neonboy-final-03.mp3` (ID: `neonboy-final-03`)
- Cap. 13 — `src/game/throneDialogues.js:36` — `soberano-final-04.mp3` (ID: `soberano-final-04`)
- Cap. 13 — `src/game/throneDialogues.js:37` — `neonboy-final-04.mp3` (ID: `neonboy-final-04`)
- Cap. 13 — `src/game/throneDialogues.js:38` — `soberano-final-05.mp3` (ID: `soberano-final-05`)
- Cap. 13 — `src/game/throneDialogues.js:41` — `neonboy-futuro-01.mp3` (ID: `neonboy-futuro-01`)
- Cap. 13 — `src/game/throneDialogues.js:42` — `soberano-final-06.mp3` (ID: `soberano-final-06`)
- Cap. 13 — `src/game/throneDialogues.js:43` — `neonboy-futuro-02.mp3` (ID: `neonboy-futuro-02`)
- Cap. 13 — `src/game/throneDialogues.js:44` — `soberano-final-07.mp3` (ID: `soberano-final-07`)
- Cap. 13 — `src/game/throneDialogues.js:45` — `neonboy-futuro-03.mp3` (ID: `neonboy-futuro-03`)
- Cap. 13 — `src/game/throneDialogues.js:46` — `neonboy-final-05.mp3` (ID: `neonboy-final-05`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:21` — `desconectada-14-01.mp3` (ID: `desconectada-14-01`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:28` — `neonboy-14-01.mp3` (ID: `neonboy-14-01`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:35` — `desconectada-14-02.mp3` (ID: `desconectada-14-02`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:42` — `neonboy-14-02.mp3` (ID: `neonboy-14-02`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:49` — `desconectada-14-03.mp3` (ID: `desconectada-14-03`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:56` — `neonboy-14-03.mp3` (ID: `neonboy-14-03`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:63` — `desconectada-14-04.mp3` (ID: `desconectada-14-04`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:70` — `neonboy-14-04.mp3` (ID: `neonboy-14-04`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:77` — `desconectada-14-05.mp3` (ID: `desconectada-14-05`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:86` — `neonboy-14-05.mp3` (ID: `neonboy-14-05`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:93` — `desconectada-14-06.mp3` (ID: `desconectada-14-06`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:100` — `neonboy-14-06.mp3` (ID: `neonboy-14-06`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:107` — `desconectada-14-07.mp3` (ID: `desconectada-14-07`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:119` — `vigilante-14-01.mp3` (ID: `vigilante-14-01`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:125` — `neonboy-vigilante-01.mp3` (ID: `neonboy-vigilante-01`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:131` — `vigilante-14-02.mp3` (ID: `vigilante-14-02`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:137` — `neonboy-vigilante-02.mp3` (ID: `neonboy-vigilante-02`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:143` — `vigilante-14-03.mp3` (ID: `vigilante-14-03`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:149` — `neonboy-vigilante-03.mp3` (ID: `neonboy-vigilante-03`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:155` — `vigilante-14-04.mp3` (ID: `vigilante-14-04`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:161` — `neonboy-vigilante-04.mp3` (ID: `neonboy-vigilante-04`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:169` — `vigilante-14-05.mp3` (ID: `vigilante-14-05`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:175` — `neonboy-vigilante-05.mp3` (ID: `neonboy-vigilante-05`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:183` — `vigilante-14-06.mp3` (ID: `vigilante-14-06`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:189` — `neonboy-vigilante-06.mp3` (ID: `neonboy-vigilante-06`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:195` — `vigilante-14-07.mp3` (ID: `vigilante-14-07`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:201` — `neonboy-vigilante-07.mp3` (ID: `neonboy-vigilante-07`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:207` — `vigilante-14-08.mp3` (ID: `vigilante-14-08`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:215` — `desconectada-14-08.mp3` (ID: `desconectada-14-08`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:221` — `neonboy-vigilante-08.mp3` (ID: `neonboy-vigilante-08`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:227` — `desconectada-14-09.mp3` (ID: `desconectada-14-09`)
- Cap. 14 — `src/game/buenosAiresDialogues.js:233` — `neonboy-vigilante-09.mp3` (ID: `neonboy-vigilante-09`)
- Cap. 15 — `src/game/chapter15Dialogues.js:6` — `ch15-arrival-01.mp3` (ID: `arrival-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:7` — `ch15-arrival-02.mp3` (ID: `arrival-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:8` — `ch15-arrival-03.mp3` (ID: `arrival-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:9` — `ch15-arrival-04.mp3` (ID: `arrival-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:10` — `ch15-arrival-05.mp3` (ID: `arrival-05`)
- Cap. 15 — `src/game/chapter15Dialogues.js:13` — `ch15-store-arrival-01.mp3` (ID: `store-arrival-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:14` — `ch15-store-arrival-02.mp3` (ID: `store-arrival-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:15` — `ch15-store-arrival-03.mp3` (ID: `store-arrival-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:16` — `ch15-store-arrival-04.mp3` (ID: `store-arrival-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:19` — `ch15-hugo-01.mp3` (ID: `hugo-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:20` — `ch15-hugo-02.mp3` (ID: `hugo-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:21` — `ch15-hugo-03.mp3` (ID: `hugo-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:22` — `ch15-hugo-04.mp3` (ID: `hugo-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:23` — `ch15-hugo-05.mp3` (ID: `hugo-05`)
- Cap. 15 — `src/game/chapter15Dialogues.js:24` — `ch15-hugo-06.mp3` (ID: `hugo-06`)
- Cap. 15 — `src/game/chapter15Dialogues.js:25` — `ch15-hugo-07.mp3` (ID: `hugo-07`)
- Cap. 15 — `src/game/chapter15Dialogues.js:26` — `ch15-hugo-08.mp3` (ID: `hugo-08`)
- Cap. 15 — `src/game/chapter15Dialogues.js:27` — `ch15-hugo-09.mp3` (ID: `hugo-09`)
- Cap. 15 — `src/game/chapter15Dialogues.js:28` — `ch15-hugo-10.mp3` (ID: `hugo-10`)
- Cap. 15 — `src/game/chapter15Dialogues.js:31` — `ch15-tito-01.mp3` (ID: `tito-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:32` — `ch15-tito-02.mp3` (ID: `tito-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:33` — `ch15-tito-03.mp3` (ID: `tito-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:34` — `ch15-tito-04.mp3` (ID: `tito-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:37` — `ch15-roxy-01.mp3` (ID: `roxy-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:38` — `ch15-roxy-02.mp3` (ID: `roxy-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:39` — `ch15-roxy-03.mp3` (ID: `roxy-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:40` — `ch15-roxy-04.mp3` (ID: `roxy-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:43` — `ch15-rulo-01.mp3` (ID: `rulo-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:44` — `ch15-rulo-02.mp3` (ID: `rulo-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:45` — `ch15-rulo-03.mp3` (ID: `rulo-03`)
- Cap. 15 — `src/game/chapter15Dialogues.js:46` — `ch15-rulo-04.mp3` (ID: `rulo-04`)
- Cap. 15 — `src/game/chapter15Dialogues.js:50` — `ch15-compare-01.mp3` (ID: `compare-01`)
- Cap. 15 — `src/game/chapter15Dialogues.js:51` — `ch15-compare-02.mp3` (ID: `compare-02`)
- Cap. 15 — `src/game/chapter15Dialogues.js:52` — `ch15-compare-03.mp3` (ID: `compare-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:5` — `neonboy-cap15-verificacion-tito-01.mp3` (ID: `verificacion-tito-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:6` — `tito-cap15-verificacion-tito-01.mp3` (ID: `verificacion-tito-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:7` — `neonboy-cap15-verificacion-tito-02.mp3` (ID: `verificacion-tito-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:8` — `tito-cap15-verificacion-tito-02.mp3` (ID: `verificacion-tito-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:9` — `neonboy-cap15-verificacion-tito-03.mp3` (ID: `verificacion-tito-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:10` — `tito-cap15-verificacion-tito-03.mp3` (ID: `verificacion-tito-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:11` — `neonboy-cap15-verificacion-tito-04.mp3` (ID: `verificacion-tito-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:12` — `tito-cap15-verificacion-tito-04.mp3` (ID: `verificacion-tito-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:15` — `neonboy-cap15-verificacion-roxy-01.mp3` (ID: `verificacion-roxy-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:16` — `roxy-cap15-verificacion-roxy-01.mp3` (ID: `verificacion-roxy-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:17` — `neonboy-cap15-verificacion-roxy-02.mp3` (ID: `verificacion-roxy-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:18` — `roxy-cap15-verificacion-roxy-02.mp3` (ID: `verificacion-roxy-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:19` — `neonboy-cap15-verificacion-roxy-03.mp3` (ID: `verificacion-roxy-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:20` — `roxy-cap15-verificacion-roxy-03.mp3` (ID: `verificacion-roxy-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:21` — `neonboy-cap15-verificacion-roxy-04.mp3` (ID: `verificacion-roxy-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:22` — `roxy-cap15-verificacion-roxy-04.mp3` (ID: `verificacion-roxy-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:25` — `neonboy-cap15-confrontacion-01.mp3` (ID: `confrontacion-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:26` — `rulo-cap15-confrontacion-01.mp3` (ID: `confrontacion-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:27` — `neonboy-cap15-confrontacion-02.mp3` (ID: `confrontacion-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:28` — `rulo-cap15-confrontacion-02.mp3` (ID: `confrontacion-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:29` — `neonboy-cap15-confrontacion-03.mp3` (ID: `confrontacion-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:30` — `rulo-cap15-confrontacion-03.mp3` (ID: `confrontacion-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:33` — `neonboy-cap15-revelacion-01.mp3` (ID: `revelacion-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:34` — `rulo-cap15-revelacion-01.mp3` (ID: `revelacion-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:35` — `neonboy-cap15-revelacion-02.mp3` (ID: `revelacion-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:36` — `rulo-cap15-revelacion-02.mp3` (ID: `revelacion-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:37` — `neonboy-cap15-revelacion-03.mp3` (ID: `revelacion-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:38` — `rulo-cap15-revelacion-03.mp3` (ID: `revelacion-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:39` — `neonboy-cap15-revelacion-04.mp3` (ID: `revelacion-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:40` — `rulo-cap15-revelacion-04.mp3` (ID: `revelacion-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:41` — `neonboy-cap15-revelacion-05.mp3` (ID: `revelacion-05`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:42` — `rulo-cap15-revelacion-05.mp3` (ID: `revelacion-05`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:43` — `rulo-cap15-revelacion-06.mp3` (ID: `revelacion-06`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:44` — `neonboy-cap15-revelacion-06.mp3` (ID: `revelacion-06`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:45` — `rulo-cap15-revelacion-07.mp3` (ID: `revelacion-07`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:46` — `neonboy-cap15-revelacion-07.mp3` (ID: `revelacion-07`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:47` — `rulo-cap15-revelacion-08.mp3` (ID: `revelacion-08`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:48` — `neonboy-cap15-revelacion-08.mp3` (ID: `revelacion-08`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:49` — `rulo-cap15-revelacion-09.mp3` (ID: `revelacion-09`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:50` — `neonboy-cap15-revelacion-09.mp3` (ID: `revelacion-09`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:51` — `rulo-cap15-revelacion-10.mp3` (ID: `revelacion-10`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:52` — `neonboy-cap15-revelacion-10.mp3` (ID: `revelacion-10`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:53` — `rulo-cap15-revelacion-11.mp3` (ID: `revelacion-11`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:56` — `rulo-cap15-despedida-01.mp3` (ID: `despedida-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:57` — `neonboy-cap15-despedida-01.mp3` (ID: `despedida-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:58` — `rulo-cap15-despedida-02.mp3` (ID: `despedida-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:59` — `neonboy-cap15-despedida-02.mp3` (ID: `despedida-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:60` — `rulo-cap15-despedida-03.mp3` (ID: `despedida-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:61` — `rulo-cap15-despedida-04.mp3` (ID: `despedida-04`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:64` — `tito-cap15-final-01.mp3` (ID: `final-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:65` — `roxy-cap15-final-01.mp3` (ID: `final-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:66` — `desconectada-cap15-final-01.mp3` (ID: `final-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:67` — `neonboy-cap15-final-01.mp3` (ID: `final-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:68` — `tito-cap15-final-02.mp3` (ID: `final-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:69` — `neonboy-cap15-final-02.mp3` (ID: `final-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:70` — `desconectada-cap15-final-02.mp3` (ID: `final-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:71` — `neonboy-cap15-final-03.mp3` (ID: `final-03`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:74` — `neonboy-cap15-cinta-01.mp3` (ID: `cinta-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:75` — `desconectada-cap15-cinta-01.mp3` (ID: `cinta-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:76` — `neonboy-cap15-cinta-02.mp3` (ID: `cinta-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:79` — `tito-cap15-reacciones-01.mp3` (ID: `reacciones-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:80` — `roxy-cap15-reacciones-01.mp3` (ID: `reacciones-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:81` — `rulo-cap15-reacciones-01.mp3` (ID: `reacciones-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:82` — `desconectada-cap15-reacciones-01.mp3` (ID: `reacciones-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:83` — `rulo-cap15-reacciones-02.mp3` (ID: `reacciones-02`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:84` — `neonboy-cap15-reacciones-01.mp3` (ID: `reacciones-01`)
- Cap. 15 — `src/game/chapter15FinalDialogues.js:85` — `rulo-cap15-reacciones-03.mp3` (ID: `reacciones-03`)
- Cap. 16 — `src/game/chapter16Dialogues.js:5` — `neonboy-cap16-01.mp3` (ID: `neonboy-cap16-01.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:6` — `desconectada-cap16-01.mp3` (ID: `desconectada-cap16-01.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:7` — `neonboy-cap16-02.mp3` (ID: `neonboy-cap16-02.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:8` — `desconectada-cap16-02.mp3` (ID: `desconectada-cap16-02.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:9` — `neonboy-cap16-03.mp3` (ID: `neonboy-cap16-03.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:12` — `neonboy-cap16-04.mp3` (ID: `neonboy-cap16-04.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:13` — `rulo-cap16-01.mp3` (ID: `rulo-cap16-01.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:14` — `neonboy-cap16-05.mp3` (ID: `neonboy-cap16-05.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:15` — `rulo-cap16-02.mp3` (ID: `rulo-cap16-02.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:16` — `neonboy-cap16-06.mp3` (ID: `neonboy-cap16-06.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:17` — `rulo-cap16-03.mp3` (ID: `rulo-cap16-03.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:18` — `neonboy-cap16-07.mp3` (ID: `neonboy-cap16-07.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:19` — `rulo-cap16-04.mp3` (ID: `rulo-cap16-04.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:20` — `desconectada-cap16-03.mp3` (ID: `desconectada-cap16-03.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:21` — `rulo-cap16-05.mp3` (ID: `rulo-cap16-05.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:22` — `neonboy-cap16-08.mp3` (ID: `neonboy-cap16-08.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:25` — `rulo-cap16-06.mp3` (ID: `rulo-cap16-06.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:26` — `neonboy-cap16-09.mp3` (ID: `neonboy-cap16-09.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:29` — `rulo-cap16-07.mp3` (ID: `rulo-cap16-07.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:30` — `neonboy-cap16-10.mp3` (ID: `neonboy-cap16-10.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:31` — `rulo-cap16-08.mp3` (ID: `rulo-cap16-08.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:32` — `desconectada-cap16-04.mp3` (ID: `desconectada-cap16-04.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:33` — `rulo-cap16-09.mp3` (ID: `rulo-cap16-09.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:34` — `neonboy-cap16-11.mp3` (ID: `neonboy-cap16-11.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:37` — `rulo-cap16-10.mp3` (ID: `rulo-cap16-10.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:38` — `neonboy-cap16-12.mp3` (ID: `neonboy-cap16-12.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:39` — `rulo-cap16-11.mp3` (ID: `rulo-cap16-11.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:40` — `neonboy-cap16-13.mp3` (ID: `neonboy-cap16-13.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:41` — `rulo-cap16-12.mp3` (ID: `rulo-cap16-12.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:42` — `neonboy-cap16-14.mp3` (ID: `neonboy-cap16-14.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:43` — `rulo-cap16-13.mp3` (ID: `rulo-cap16-13.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:44` — `neonboy-cap16-15.mp3` (ID: `neonboy-cap16-15.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:45` — `rulo-cap16-14.mp3` (ID: `rulo-cap16-14.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:46` — `neonboy-cap16-16.mp3` (ID: `neonboy-cap16-16.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:47` — `desconectada-cap16-05.mp3` (ID: `desconectada-cap16-05.mp3`)
- Cap. 16 — `src/game/chapter16Dialogues.js:48` — `neonboy-cap16-17.mp3` (ID: `neonboy-cap16-17.mp3`)

## Archivos presentes pero no integrados

No se detectaron coincidencias físicas explícitas sin conexión en las líneas inventariadas.

## Problemas de nomenclatura

- La disquería principal resuelve voces por prefijos de nombres descriptivos; pequeñas diferencias de acento, espacios o errores tipográficos pueden dejar una grabación sin coincidencia. Los nombres actuales de `recordStoreVoices.js` incluyen prefijos heterogéneos como `ruo-`, `roxyprefiero-` y `rulo-una espuesta`.
- Halloween usa IDs numerados para el Juez y NeonBoy, pero nombres descriptivos largos para Tito, Rulo, Roxy y guardianes (incluidos `guardian-`/`guardin-`).
- Los capítulos 10–16 declaran IDs para futuros MP3 en distintos formatos y carpetas. Un ID declarado no implica que el audio se reproduzca: se debe verificar también el resolver y la existencia del archivo.
- Algunas intervenciones están representadas por texto de panel o elección sin `audioId`, y otras usan un hablante contextual. Esas filas tienen `SIN ASIGNAR` y conservan la ubicación exacta en código para revisión.

## Recomendaciones para la integración posterior

1. Grabar primero las filas **ALTA** de `dialogos_pendientes.csv`, comenzando por trama, jefes, combates y cinemáticas.
2. Elegir un identificador de audio estable por intervención y registrar una relación explícita `ID → archivo`; conservar texto y archivo originales durante la migración.
3. Conectar el reproductor en los capítulos que hoy guardan solamente `audioId` o `futureAudio`, con subtítulo como respaldo si falta el MP3.
4. Validar cada lote con una prueba automática de rutas y una escucha humana de pronunciación, personaje, texto y duración.
5. Evitar deduplicar grabaciones solo por texto: el mismo texto puede necesitar interpretación diferente según el evento.

## Limitaciones de esta auditoría

El análisis es estático: no se ejecutaron todas las ramas, partidas guardadas, controles Android ni variantes de misión. Las frases construidas completamente en tiempo de ejecución o mediante expresiones con variables no pueden asignarse a una cadena literal única sin ejecutar el juego; el inventario conserva las cadenas literales identificables y la ubicación de origen. No se analizó el contenido acústico de los MP3 ni se verificó que cada toma diga exactamente el subtítulo. Los MP3 fuente descriptivos del Juez en `src/assets/.../voces/demonio final` se informan como no conectados aunque exista una exportación numerada en el paquete Halloween.

## Verificación de los informes

Los dos CSV contienen las mismas columnas; el CSV de pendientes es un subconjunto de las filas sin archivo conectado. La revisión de fuentes incluyó `src/game`, `apps/neonboy-halloween`, `src/assets/neonboy-animaciones/voces`, `halloween` y `apps/neonboy-halloween/audio`.

No se modificó el código del juego ni los audios.
