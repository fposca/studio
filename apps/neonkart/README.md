# NeonKart

Juego de carreras independiente ambientado en Buenos Aires 2049. Reutiliza la geometrÃ­a estÃ¡tica de la avenida y el Obelisco de NeonBoy Universe, pero tiene su propia entrada, estado, controles, puntuaciÃ³n y compilaciÃ³n. El paquete no incluye los NPC, autos ni misiones del otro juego.

## Ejecutar

Desde la raÃ­z del repositorio:

```bash
corepack pnpm run dev:neonkart
corepack pnpm run build:neonkart
corepack pnpm run preview:neonkart
```

El servidor de desarrollo usa `http://127.0.0.1:5177/`. El build web queda en `dist-neonkart/` con rutas relativas. La app Android independiente y su APK local se describen en [ANDROID.md](./ANDROID.md).

Los siete vehÃ­culos de NeonBoy se eligen en el garaje del menÃº. Cada uno conserva la misma ruta y controles, pero cambia su habilidad y compensaciÃ³n; la selecciÃ³n permanece al cambiar de circuito. Las seis skins nuevas se generan desde los GLB originales con `node apps/neonkart/scripts/prepare-kart-skins.mjs`; el script conserva los originales y produce modelos comprimidos para la web. Las vistas del selector son capturas transparentes de esos mismos modelos en `assets/skins/`.

Para la web, cada circuito tiene una captura ligera de su propio escenario 3D como fondo del menu (`assets/buenosAiresMenu.jpg`, `assets/infernalMenu.jpg` y `assets/orbitalMenu.jpg`), y los modelos de carrera de `models/web/` tienen texturas de 512 px y clips de animaciÃ³n comprimidos; las nuevas skins usan texturas de hasta 768 px. `node apps/neonkart/scripts/optimize-race-models.mjs` regenera esos recursos desde las copias originales sin alterarlas. La salida `dist-neonkart/` es la carpeta que se debe publicar completa.

## Jugar

- W / flecha arriba: acelerar; S / flecha abajo: frenar y retroceder.
- A/D o flechas laterales: doblar; Espacio: saltar. La direcciÃ³n es progresiva y se suaviza a alta velocidad.
- Arrastrar sobre la pista con mouse o dedo: rotar la cÃ¡mara en 360 grados. Rueda del mouse: zoom.
- V o el botÃ³n de cÃ¡mara: interior y seguimiento desde atrÃ¡s. En la vista interior, arrastrar permite mirar a los lados; C o Centrar vuelve a mirar al frente. En vistas exteriores, C restaura el seguimiento.
- La cÃ¡mara mantiene las proporciones de la ventana desde el primer fotograma y se retrae ante edificios y el arco de largada.
- En pantallas tÃ¡ctiles, la flecha superior de la ruedita acelera y el giro se hace inclinÃ¡ndola a los lados. La flecha inferior frena; a la derecha quedan SALTO y el arma, con botones más grandes.
- Circuito de aproximadamente 709 metros y 16 metros de ancho, con rectas extendidas y curvas norte y sur. Los cinco puntos de control impiden completar una vuelta usando el recorrido corto anterior.
- Tres vueltas al circuito. El kart tiene tres puntos de energÃ­a. Una embestida entrante de un rival o una bomba de Saladino quita energÃ­a. Chocar por cuenta propia contra la pista, alcanzar a otro kart o atropellar peatones no quita vida. Solo un choque fuerte contra la pared deja mareado al conductor. Atropellar al viejo o a Saladino suma 100 puntos; el peatÃ³n veloz en silla de ruedas suma 200.
- El peatÃ³n usa las animaciones `viejo-caminando`, `viejo-respirando` y `viejo-cae`; tras el impacto sale despedido y desaparece.

Los GLB de `models/` son copias WebP optimizadas de los originales en `src/assets/neonboy-animaciones/neonkart/`; los archivos originales no se modificaron.

## Audio

Motor procedural con ralentÃ­, aceleraciÃ³n, cambios de rÃ©gimen y frenado; impactos de barrera/rivales, peatones, salto, aterrizaje y vuelta completada. Se genera con Web Audio, se desbloquea al iniciar la carrera y respeta el botÃ³n de sonido, la pausa y la pestaÃ±a en segundo plano. La cuenta regresiva utiliza el MP3 local `3 2 1 Countdown with Sound.mp3`, precargado antes de habilitar la carrera y sincronizado con 3, 2, 1 y YA. Sus fragmentos se pausan y reanudan junto con la carrera.

La ampliaciÃ³n usa `openAvenueEnds: true` al cargar la ciudad: retira los cierres antiguos y aleja el horizonte decorativo. El valor predeterminado conserva el escenario de NeonBoy Universe.

## Puesto de conducciÃ³n

La vista interior usa un tablero 3D propio: fibra de carbono, volante de cuero con base plana, radios de aluminio cepillado con perforaciones, costuras, tornillos, interruptores y pantalla digital. El conjunto queda mÃ¡s abajo y el volante ocupa menos pantalla para despejar la calle. El volante sigue la direcciÃ³n real; la pantalla muestra velocidad en km/h (tambiÃ©n en reversa), marcha automÃ¡tica, rÃ©gimen, vuelta y energÃ­a. No agrega descargas de modelos o texturas.

La cÃ¡mara acompaÃ±a aceleraciÃ³n, frenado y curvas, con vibraciÃ³n suave de rodadura y sacudidas breves en barreras, rivales, peatones y aterrizajes. La vibraciÃ³n fÃ­sica se solicita mediante `navigator.vibrate` cuando el dispositivo y navegador la admiten; en escritorio funciona la respuesta visual y sonora. Los efectos se congelan durante la pausa. El modelo exterior de NeonBoy vuelve a mostrarse al salir de la cabina.

## Cajas, armas y turbo

Hay 18 cajas sobre el piso, distribuidas en seis filas del circuito. PasÃ¡ por encima con el kart para recogerlas; no hace falta saltar. El premio aparece sobre la caja y se aplica al kart; las cajas reaparecen a los 14 segundos de carrera.

- Vida: recupera un corazÃ³n, hasta tres. Con la vida completa se convierte en turbo.
- Llamarada: un disparo de fuego de mayor tamaÃ±o.
- Pulso de agua: tres disparos.
- Metralla: tres salvas de cinco proyectiles cada una.
- Bazuca: un cohete con explosiÃ³n de Ã¡rea. Puede alcanzar varios peatones a la vez y deja a los rivales aturdidos por mÃ¡s tiempo.
- Turbo: impulso automÃ¡tico por 6 segundos, hasta 158 km/h en las rectas; podÃ©s frenarlo. Al terminar vuelve suavemente a la velocidad normal. Otro turbo renueva el contador a 6 segundos.

F o DISPARAR utiliza una carga; mantenerlo apretado no gasta las siguientes. Las armas se acumulan por tipo: recoger otra caja suma sus cargas y conserva las anteriores. La nueva arma se equipa automÃ¡ticamente; Q o los iconos del arsenal permiten cambiarla. Al agotar un arma, el juego equipa otra disponible. Los impactos a distancia dan 100 puntos, activan la caÃ­da/desapariciÃ³n del peatÃ³n y no daÃ±an al jugador. Los proyectiles se detienen en los bordes de la pista. La pausa congela duraciones y proyectiles; reiniciar limpia todos los premios y efectos.

El HUD indica el arma equipada, las cargas acumuladas de cada tipo y el tiempo de turbo; el botÃ³n tÃ¡ctil aparece junto al salto. Incluye efectos visuales y sonidos procedurales diferenciados. Las cajas y efectos pertenecen solo a NeonKart.

La minicÃ¡mara superior izquierda muestra a NeonBoy de frente en ambas vistas principales. Usa el modelo real animado y el entorno de la carrera, con una captura de hasta 384 px a 20 fps, sin duplicar los modelos. Los otros corredores y peatones se excluyen de esa toma para que no tapen su cara. Se restaura la visibilidad y el estado del renderizador antes del siguiente fotograma principal. El recuadro se adapta al tamaÃ±o de pantalla y se congela con la pausa.

## Choques y mareo

Los roces suaves no provocan mareo ni daÃ±o. Solo un impacto perpendicular de mÃ¡s de 6 m/s produce una inmovilizaciÃ³n progresiva de 0,65 a 4 segundos, segÃºn su fuerza. Rozar lateralmente una barrera permite deslizarse sin confundir la velocidad total con la fuerza del golpe. Atropellar a un rival no frena a NeonBoy: el kart golpeado se desv?a hacia el muro, y al chocarlo aparecen sus pajaritos y suena el impacto. Si el rival embiste a NeonBoy, le quita una vida. Tras un choque fuerte con pajaritos o cualquier golpe que quite una vida, NeonBoy titila y queda protegido durante cinco segundos de tiempo de carrera; en ese lapso los ataques no quitan vida ni aplican hechizos. La pausa congela la protecciÃ³n. Los golpes con peatones no activan pajaritos ni bloqueo de controles.

Durante el mareo no se puede acelerar, retroceder ni iniciar un salto; el turbo tampoco lo salta. Un salto ya iniciado completa su caÃ­da. Tres pajaritos 3D con alas animadas giran sobre la cabeza, acompaÃ±ados por gorjeos originales y una oscilaciÃ³n leve de la cÃ¡mara. Se ven tambiÃ©n en la minicÃ¡mara frontal del modo interior. Un indicador muestra el tiempo de recuperaciÃ³n. El efecto termina solo, se congela con la pausa y se limpia al reiniciar.

Las embestidas se distinguen por la velocidad relativa y la direcciÃ³n de aproximaciÃ³n: alcanzar por detrÃ¡s a un rival lento o detenido no cuenta como su ataque. Los contactos suaves y los karts que se alejan tampoco daÃ±an. Una misma colisiÃ³n con un rival no consume varios corazones por permanecer superpuestos, y el choque contra la pared no renueva indefinidamente el mareo; hay ademÃ¡s un breve margen de recuperaciÃ³n para poder salir de la barrera.

Los fondos del menu se seleccionan junto con el circuito; Buenos Aires muestra el Obelisco, Inframundo la ciudadela sobre lava y Orbita la esfera de energia.

## Nuevos peatones y bombas

Tres Saladinos recorren la pista y anuncian el lanzamiento con su animaciÃ³n de hechizo y una carga de fuego. La bomba sigue un arco, deja una estela y marca su destino en el asfalto; se puede esquivar. Tiene sonidos propios al salir y explotar. Un impacto resta una vida, con el mismo intervalo de protecciÃ³n que las embestidas y sin mareo de pared. Atropellar a Saladino interrumpe el lanzamiento pendiente.

Tres personajes en silla de ruedas cruzan mÃ¡s rÃ¡pido: al impactarlos suman +200, salen despedidos, giran 360 grados y desaparecen. El GLB no trae clips; el movimiento y el vuelo se animan en el juego. Las armas tambiÃ©n alcanzan a los nuevos peatones, con un solo premio por personaje.

`node scripts/prepare-neonkart-crowd.mjs` genera las copias optimizadas y extrae los clips. El archivo original `sladino-golpe.glb` contiene `mage_soell_cast_4` y se usa como poder de Saladino. Los recursos originales permanecen intactos.

## Arquitectura del circuito

Los 40 edificios del tramo original y las extensiones tienen acabados exclusivos de NeonKart: piedra, ladrillo y paneles de aluminio con relieve y suciedad, marcos profundos, cornisas, balcones, marquesinas y equipos de azotea. Un atlas comparte ocho interiores de ventanas y otro las vidrieras. Los detalles se agrupan en 11 llamadas de dibujo; no se agregan luces dinÃ¡micas. Las geometrÃ­as de colisiÃ³n conservan sus dimensiones y el constructor compartido de NeonBoy Universe permanece intacto.


## Minas rojas y efectos de atropello

Las cajas pueden entregar tres minas rojas. F o SOLTAR MINA deja una detrÃ¡s del kart. Se arma a los 0,8 segundos y permanece hasta explotar o durante 90 segundos; hay un mÃ¡ximo de 12 simultÃ¡neas. Los sensores comprueban todo el recorrido entre fotogramas, incluso con turbo. Saltar por encima permite evitarla. Una explosiÃ³n alcanza los karts cercanos: frena temporalmente a los rivales y resta un corazÃ³n a NeonBoy, incluyendo las minas propias, con sacudida y aviso rojo. El botÃ³n tÃ¡ctil muestra MINA cuando corresponde.

Todos los peatones salen despedidos y completan una vuelta de 360 grados antes de desaparecer. Conservan sus puntos (+100 o +200 para la silla de ruedas) y solo cuentan una vez. Los impactos emiten gotas verdes; algunos atropellos salpican brevemente los bordes de la pantalla en ambas cÃ¡maras, sin bloquear controles ni ocultar el centro. Se aÃ±aden golpes y gritos originales procedurales con variaciÃ³n de tono. La pausa congela minas y salpicaduras; reiniciar limpia los efectos. El silencio global tambiÃ©n se aplica a estos sonidos.

## Nivel 2: circuito infernal

ElegÃ­ **02 Â· Inframundo** en el menÃº o, tras ganar la carrera de Buenos Aires, pulsÃ¡ **Siguiente nivel**. Es una pista independiente de aproximadamente 1,86 km y 22 m de ancho, con tres vueltas y los mismos cuatro karts, peatones, cajas, armas y controles del primer circuito.

El escenario reutiliza los recursos originales del capÃ­tulo infernal de NeonBoy Universe: cielo, ciudadela, piedra, basalto y lava. La calzada y el arco de largada son propios de NeonKart. Hay charcos de lava y chorros de fuego que se pueden evitar saltando; las bolas incandescentes cruzan la pista por el aire. Estos obstÃ¡culos daÃ±an a NeonBoy y pueden aturdir a los rivales. La pausa congela los peligros, y reiniciar restablece la carrera.


El circuito infernal tiene una presentaci?n m?s oscura: calzada de basalto poroso con relieve y fisuras incandescentes, bordes de piedra segmentados y lava con costra rocosa y corrientes animadas. Los charcos comparten el acabado de la lava del entorno. Las llamas de braseros y g?iseres son transl?cidas y turbulentas; las bolas de fuego tienen una corteza y una envoltura animada. Incluye brasas suspendidas, reflejos ambientales y sombras de contacto alrededor del kart. Los efectos usan el tiempo de la carrera y se detienen durante la pausa.


## Brujas y patrulla

Los dos circuitos incluyen tres brujas. Caminan, cargan y lanzan hechizos verdes con los clips originales `bruja-camianndo`, `bruja-hechizo` y `bruja-muere`. El hechizo reduce la velocidad y la aceleraciÃ³n al 46 % durante 4,5 segundos, sin quitar vida; un nuevo impacto renueva el tiempo. Atropellarlas interrumpe la carga, reproduce la caÃ­da y las proyecta hacia la cÃ¡mara: dejan una salpicadura verde en ambas vistas, que desaparece a los 4,5 segundos. Eliminarlas suma 100 puntos.

La patrulla aparece tras mantener al menos 90 km/h durante 1,6 segundos. Persigue por la pista, anuncia sus embestidas y dispara rÃ¡fagas individuales. Tiene sirena con volumen segÃºn distancia y balizas rojas y azules que iluminan el entorno. Sus ataques quitan una vida y usan la protecciÃ³n habitual entre golpes; no producen mareo de pared. No ocupa uno de los cuatro puestos de la carrera.

El policÃ­a queda fuera de carrera con un solo impacto del kart, un arma o una mina. Los proyectiles de una misma salva y el contacto continuo no repiten el golpe. Al recibirlo sale volando, gira, desaparece y suma 300 puntos. Tras derrotarlo hay 24 segundos sin patrulla; alejarse mÃ¡s de 105 metros durante cuatro segundos permite perderla.

El HUD muestra el Ãºnico impacto necesario para derrotar a la patrulla y el tiempo del hechizo. Sirena, magia, disparos e impactos respetan silencio, pausa y reinicio; hechizos y balas se detienen contra los bordes de la pista. `node scripts/prepare-neonkart-threats.mjs` prepara las copias optimizadas de los cuatro modelos originales, sin renombrarlos ni alterarlos.


## MÃºsica y volumen

La intro reproduce `Neon Kart RacerINTRO.mp3`; Buenos Aires usa `Neuro-Ruta-primernivel.mp3` y el circuito infernal `Turbo Inferno-segundonivel.mp3`; el nivel espacial usa `Nebula Dash-nivel3.mp3`, desde los originales en `src/assets/neonboy-animaciones/neonkart/`. Los temas se reproducen en bucle y cambian con una transiciÃ³n de volumen. La mÃºsica baja durante la cuenta regresiva para dejar escuchar 3, 2, 1 y YA.

El botÃ³n de altavoz de la esquina superior abre un panel disponible en la intro, carrera, pausa y resultados. Incluye ON/OFF global, volumen general de 0 a 100 % y volumen independiente de mÃºsica. El volumen general tambiÃ©n afecta motor, impactos, voces, armas, sirena y cuenta regresiva. Los ajustes se guardan localmente y se conservan entre circuitos y recargas; apagar el sonido conserva los porcentajes elegidos.

El navegador habilita la intro al primer clic, toque o pulsaciÃ³n de teclado. Pausar la carrera, cambiar de pestaÃ±a, silenciar o bajar el volumen a cero detiene la mÃºsica; al volver continÃºa desde la misma posiciÃ³n. Los MP3 usan reproducciÃ³n progresiva con un mezclador persistente, sin decodificar todos los temas en memoria ni reiniciar la intro al explorar los circuitos.


## Nivel 3: Ã“rbita Final

El tercer circuito recorre una pista orbital de tres vueltas. Tiene cajas de suministro en el piso, como Buenos Aires e Inframundo: se recogen al pasar con el kart, sin saltar. AdemÃ¡s de las plataformas de resonancia y las esferas de plasma, caen meteoritos en cinco tramos de la pista. Una marca luminosa avisa donde caerÃ¡n antes del descenso. El impacto crea una onda breve que puede alcanzar a NeonBoy o a los rivales, una vez por caÃ­da; se puede esquivar cambiando de carril o saltando. La pausa congela los peligros y reiniciar restablece su secuencia.

En Inframundo, los rivales golpeados por lava o fuego se desvÃ­an fuera de la trampa durante la recuperaciÃ³n y tienen un breve margen antes de poder recibir otro golpe del entorno.

