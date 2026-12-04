# NeonKart para Android

Versión local: **0.1.20**, identificador **ar.com.neonboy.neonkart**. Se instala como una app independiente, contiene los circuitos y recursos del juego y no necesita el servidor de desarrollo.

APK de prueba local: `../../release-assets/neonkart-v0.1.20-android-local-test.apk`. Usa la misma clave que el APK release 0.1.9, por lo que puede actualizarlo en el teléfono. Los APK debug anteriores usan otra firma. Requiere Android 7/API 24 o posterior y WebView con WebGL 2.

El archivo para la ficha de Google Play es `../../release-assets/neonkart-google-play-icon-512.png`, generado desde `src/assets/neonboy-animaciones/neonkart/neonkartgoogle.png`. El mismo arte se usa en el lanzador Android con sus tamaños y recorte adaptable.

## Compilar

Desde la raíz del repositorio, con las dependencias web instaladas:

```powershell
npm --prefix apps/neonkart ci
powershell -ExecutionPolicy Bypass -File apps/neonkart/scripts/build-android-release.ps1 -LocalTest
```

El script compila `dist-neonkart-android/`, sincroniza Capacitor, ejecuta `assembleRelease`, firma el APK con la clave de NeonKart y verifica la firma. Con -LocalTest genera el archivo de prueba local usando la misma firma. En su primer uso crea la clave en `%USERPROFILE%\.android` y guarda la contraseña protegida con DPAPI para futuras actualizaciones.

El build web normal continúa separado: `npm run build:neonkart`, salida `dist-neonkart/`. Los scripts Android no compilan ni reemplazan archivos de NeonBoy Halloween o Universe.

## Gráficos y controles

El botón con el monitor abre **Gráficos** desde la intro o la carrera. Hay perfiles Automática, Baja, Media, Alta y Ultra; resolución 65/80/100 %, sombras, límite 30/60 FPS, cámara frontal y contador de FPS. Se aplican sin reiniciar la carrera y se guardan en `neonkart.graphics.v1`, independiente del sonido.

Android inicia con calidad automática/media, objetivo 30 FPS y sombras desactivadas según ese perfil. Automática detecta caídas sostenidas por debajo del 90 % del objetivo y cuadros tardíos. Tras un margen de 3 segundos baja de perfil; si Baja sigue sin alcanzar el objetivo, reduce gradualmente la resolución interna hasta el 70 % del ajuste elegido. La recupera en pasos lentos tras 12 segundos estables. Ignora menús, pausas y segundo plano; respeta los perfiles manuales. La resolución se limita por presupuesto de píxeles, incluso en pantallas de alta densidad. Los perfiles también ajustan distancia de dibujo, mapas de sombra y resolución/frecuencia de la cámara frontal. Los controles y la interfaz conservan su resolución nativa.

El joystick circular inferior izquierdo permite girar progresivamente, acelerar al mantener la flecha superior y frenar hacia abajo. A la derecha quedan SALTO y el botón de arma, ahora más grandes; el salto se puede pulsar con otro dedo mientras se mantiene la aceleración en la ruedita. Al soltar, cancelar el toque o pausar, se libera la entrada.

El icono de pantalla permite mostrar u ocultar las barras de Android; en navegador activa o sale de pantalla completa. Desde la pausa o el resultado, MENÚ PRINCIPAL vuelve a la selección de circuitos para iniciar otro nivel.

En Android los avisos de persecución, hechizo y turbo aparecen como indicadores pequeños debajo de la cámara frontal. El arma y su cantidad de cargas se ven en el propio botón de disparo; la indicación de caja queda encima de la fila de botones. Los paneles grandes se conservan en escritorio.

La app abre en horizontal y oculta las barras del sistema, recuperables deslizando desde el borde. Acelerar, girar y saltar admiten varios dedos. Atrás cierra los ajustes o pausa una carrera. Ir a otra app pausa la simulación y el audio; al volver hay que tocar Continuar. Los menús limitan el render 3D a 12 FPS y en segundo plano se suspende.

## Optimizaciones de la versión 0.1.5

- Inframundo: luz ambiental y direccional más claras, mayor exposición y basalto legible, conservando lava y cielo infernal.
- Copias de modelos simplificadas y comprimidas en `models/optimized/`. Conservan esqueletos, nombres de huesos, clips y texturas. Los originales permanecen intactos. `node apps/neonkart/scripts/optimize-race-models.mjs` las regenera y valida; el informe está en `models/optimized/optimization-report.json`.
- El render omite personajes muy lejanos según perfil; sus posiciones, ataques, colisiones y progresión siguen activos. Animaciones lejanas a 12/5 Hz; jugador, ataques y caídas a frecuencia completa.
- Edificios, jacarandás, rocas y cordones divididos en sectores que cada cámara puede descartar. Se conservan geometrías, colores, materiales, animación del viento y colisiones. Los atributos especiales de los LED no se dividen.
- Una luz estable para las sirenas y otra para la bola de fuego cercana: cambian color/intensidad sin cambiar la cantidad de luces del shader al aparecer/desaparecer. Las farolas adicionales de Buenos Aires siguen el mismo criterio.
- Cámara frontal a 6/10 Hz en Baja/Media y tablero digital a 12 Hz en móvil, sin regenerar mipmaps de la pantalla. El control y el movimiento mantienen el límite de FPS elegido.

Comparación de Inframundo en la misma vista inicial, perfil Media, 915 × 412 CSS y cámara frontal activada: **1.551.067 → 363.045 triángulos por cuadro (76,6 % menos)**. Los sectores aumentan las llamadas de dibujo de 151 a 208 a cambio de evitar geometría invisible; la ganancia neta depende de la GPU/CPU. APK local: aproximadamente **68,6 → 34,0 MB**. Estas cifras son carga geométrica y tamaño, no un porcentaje de aumento de FPS en el Samsung S23 Ultra.

## Validación local — 27/11/2026

- 57 pruebas automáticas de reglas de carrera, calidad y joystick aprobadas.
- En 0.1.5: modelos de los cuatro karts y todos los tipos de peatón cargados; caminar, reposo, lanzamiento y caída verificados. Cantidad de luces estable al activar la patrulla y simular las bolas de fuego. Sin excepciones JavaScript al cambiar entre los dos circuitos.
- En los recorridos cortos del emulador, Automática/Media mantuvo alrededor de 30 FPS a 1143 × 515 internos, con ambas vistas y aceleración táctil. Esto no reemplaza una prueba sostenida en el S23 Ultra.
- Compilación web de producción, sincronización Capacitor y compilación APK correctas; firma APK verificada.
- Instalado en el emulador Android API 36 **NeonBoy_API_36**, con GPU host NVIDIA. Vista horizontal de 915 × 412 píxeles CSS.
- Probados ambos circuitos, cuatro karts y peatones cargados, aceleración/giro simultáneos, salto, disparo con descuento de munición y las dos cámaras.
- Botón de pantalla completa probado en Android y navegador; en Android conserva el modo elegido al recuperar foco. Desde pausa se verificó el regreso al menú y el cambio entre Buenos Aires e Inframundo. En 568 × 272, menú y pausa siguen desplazables hasta sus botones.
- En 0.1.6 se retiraron los botones de salto izquierdo y acelerador derecho. La flecha superior de la ruedita acelera; FRENO, SALTO y el arma permanecen a la derecha.
- Joystick probado con eventos táctiles reales del WebView: giro proporcional, aceleración, salto/disparo con segundo dedo, cancelación y pausa mediante Atrás sin entradas retenidas.
- HUD revisado en ambas cámaras y medido a 915 × 412, 844 × 390, 740 × 360, 640 × 360 y 568 × 320: sin superposición entre indicadores, joystick y controles inferiores.
- Ajustes de calidad, resolución, sombras, 30/60 FPS, cámara frontal y FPS; persistencia al recargar y cambiar de circuito. Botón Atrás, ida al inicio de Android y retorno conservando la pausa.
- Música y cuenta regresiva desbloqueadas por toque; AudioContext en estado `running`. Sin excepciones JavaScript en los recorridos de prueba. Los recursos utilizados pertenecen al origen local de la app.
- En 0.1.7 los avisos de puntos por peatones son tarjetas compactas y translúcidas al borde de la pantalla, fuera de la línea de carrera y de los controles móviles. La disposición se verificó en navegador a 1440 × 810 y 800 × 360, con tres avisos simultáneos. La firma v2/v3 y el contenido del APK se verificaron; el emulador activo no respondió al instalar esta actualización.

El emulador AOSP de Halloween tenía GPU desactivada y resultó demasiado lento para evaluar el juego 3D. Se usó el AVD disponible `NeonBoy_API_36` con `-gpu host -no-snapshot-load -no-snapshot-save`, sin cambiar su configuración guardada. Las medidas de este emulador no representan un teléfono. Falta probar rendimiento sostenido, temperatura, consumo y sonido percibido en un celular físico.

## Pista de Buenos Aires 0.1.8 — 28/11/2026

- Ancho de carrera de 16 a 20 metros (+25 %); calzada, cordones, meta, veredas y mobiliario adaptados. Los rivales conservan sus carriles habituales y llegan al nuevo borde cuando son empujados.
- 57 pruebas aprobadas: incluye vueltas completas por ambos bordes, límites de colisión y empujones hasta el muro.
- Revisión 3D en navegador de recta, curvas y cabina, cuatro karts cargados y sin errores JavaScript. Muestreo de 4.800 posiciones con holgura para el kart frente a los obstáculos sólidos.
- Web de producción y APK release 0.1.8 (código 9) generados; firma v2/v3 verificada con la clave existente. Recursos del APK comparados con el build Android. No se instaló esta versión en el emulador; queda pendiente probarla en el celular.

## Choques contra la pared 0.1.9 — 28/11/2026

- El jugador necesita cuatro impactos fuertes y separados contra el límite de la pista para quedar mareado y ver pajaritos. Los roces suaves no cuentan; hay que volver al carril para registrar otro golpe.
- La racha vence tras ocho segundos sin golpes y se corta al chocar contra rivales o peatones, sufrir daño, o reiniciar la carrera. Los tres primeros choques mantienen el sonido y frenado normal; el cuarto conserva el mareo proporcional a la fuerza del impacto.
- Pruebas de reglas y comprobación en navegador de cuatro impactos: 59 pruebas aprobadas, tres vidas conservadas y pajaritos sólo en el cuarto golpe. Un rival interrumpe la racha.
- Web de producción y APK release 0.1.9 (código 10) generados; firma v2/v3 verificada con la clave existente y recursos comparados con los builds. No había emulador conectado para instalar esta versión.

- En 0.1.12 el aviso de carrera se mueve al lateral derecho y el desafío opcional se compacta para liberar el joystick. Al conducir, el joystick hacia abajo frena; el botón FRENO se retira para ampliar SALTO y DISPARAR. A pie, CORRER permanece disponible.
- En 0.1.13 el botón de cámara muestra la vista de destino: 1ª PERSONA en el kart y 3ª PERSONA al bajar. Su texto permanece visible en Android, incluso en pantallas angostas.
