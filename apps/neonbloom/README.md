# NeonBloom

Juego independiente de combate 3D de NeonBoy Universe. Reutiliza NeonBurguer, los cuatro NeonBoy de NeonKart y la arquitectura del Cementerio de la Recoleta.

Desarrollo: npm run dev:neonbloom. Dirección local: http://127.0.0.1:5178/.
Build web independiente: npm run build:neonbloom. Salida: dist-neonbloom/.

La portada permite comenzar por NeonBurguer o entrar directamente a **Probar Recoleta** con el personaje elegido.

## Recorrido

Hay cuatro escenarios y diecinueve oleadas:

1. NeonBurguer: dos oleadas en el comedor. Se abre la persiana con E y se avanza al salón recreativo para dos oleadas más. Al final se restablece la energía.
2. El depósito: tres oleadas. La última incluye al jefe El Encargado. Tras despejar el sector se abre la salida.
3. Cementerio de la Recoleta: un recorrido peatonal largo entre el pórtico, los panteones y las criptas. Seis oleadas, con pausas para avanzar a los siguientes sectores y un portón final. Reutiliza mausoleos, cielo nocturno, faroles, neblina y texturas de piedra y adoquines de NeonKart. Incluye tumbas adicionales, suministros y bidones.

Los círculos rojos anticipan apariciones y los anillos ámbar anuncian golpes. Salir del anillo evita el daño. Las cajas dan 10 cartuchos y 2 cohetes; los botiquines recuperan 30 de salud y se conservan si la salud está completa. Se recogen con E una sola vez por intento. Los bidones explotan al dispararles o patearlos y pueden dañar también al jugador cercano. El combo sube el multiplicador cada tres eliminaciones seguidas, hasta x4; se pierde al recibir daño o tras seis segundos sin eliminar un enemigo.

4. Buenos Aires: seis oleadas en la avenida, con combate a pie y un tramo en vehículo para atropellar zombis.

En el comedor de NeonBurguer, acercate al mostrador y pulsá E para hablar con el vendedor. La conversación pausa el combate y abre la armería. Las monedas N de los cuatro escenarios se guardan por separado de NeonKart. Cada NeonBoy puede comprar granadas, lanzallamas, motosierra, ametralladora y cañón de plasma; las armas compradas reaparecen cargadas en cada partida. También hay munición, armadura pesada y vida extra hasta 125 de salud.

## Controles

W/S o arriba/abajo: avanzar y retroceder. A/D o izquierda/derecha: girar. Z/X: desplazarse lateralmente. Shift: correr. Arrastrar el ratón: cámara; rueda: zoom. V: alternar primera y tercera persona. Clic/J: disparar. K/espacio: patada. L: orbe. 1/2/3: pistola, escopeta y bazooka. 4/5/6/7/8: armas compradas en la armería. E: interactuar. Esc: pausa. Hay controles táctiles y el aviso de interacción se puede tocar.

El plano desplegable indica la posición del jugador, los enemigos y el objetivo. NeonBloomLayout.js define pisos transitables, accesos, suministros y entradas enemigas. STAGES define las oleadas. NeonBloomCemetery.js construye el cementerio a partir de los módulos existentes de NeonKart. El escenario de cementerio se crea solo cuando se entra a ese nivel.

## Verificación

- node --test apps/neonbloom/NeonBloomRules.test.js apps/neonbloom/NeonBloomLayout.test.js
- Con el servidor activo: node apps/neonbloom/scripts/stages-smoke.mjs comprueba local y depósito.
- node apps/neonbloom/scripts/cemetery-smoke.mjs comprueba el acceso directo, los tres sectores, las seis oleadas y la salida.
- node apps/neonbloom/scripts/controls-smoke.mjs comprueba movimiento y cámaras.
- node apps/neonbloom/scripts/menu-smoke.mjs comprueba los cuatro personajes y la portada adaptable.

Las armas de NeonBloom se definen en NeonBloomWeapon.js: NB-09, BREACH/12 y KRAKEN, con materiales compartidos, mecanismos animados y encuadres propios. NeonBloomBallistics.js dibuja trazadoras, cohetes con aletas, estelas e impactos usando geometrías compartidas y buffers fijos de partículas. La trayectoria visual nace en el cañón y converge con la trayectoria de colisión original.

- node apps/neonbloom/scripts/weapons-smoke.mjs comprueba armas, municiones, impactos, ambas cámaras y limpieza de efectos al cambiar de escenario. Capturas en test-results/neonbloom-weapons/.

- node apps/neonbloom/scripts/vendor-smoke.mjs comprueba el diálogo, la tienda, las cinco armas, armadura, vida extra, persistencia y vista móvil.
