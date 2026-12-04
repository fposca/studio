# NeonBurguer — plan de tienda y progresión

## Objetivo

Convertir las monedas en decisiones: ahorrar para los premios de 200, 500, 600, 1000 y 1500 monedas o gastarlas en un vehículo mejor preparado para el próximo circuito. NeonBurguer es un local de comida rápida con garaje y AutoNeon en la 9 de Julio. El cartel usa el logo NeonBurguer y arcos dorados de neón. El local se reconoce desde la pista y tiene interior, mostrador, vendedor, una zona de estacionamiento y una ventanilla para vehículos.

La tienda está disponible desde el menú de circuitos y físicamente en la 9 de Julio. Son dos entradas al mismo inventario y al mismo saldo; la carrera continúa en el mismo lugar al salir de la tienda.

## Recorrido del jugador

1. **Desde el menú:** elegir NEONBURGUER, entrar directamente al local, comprar o equipar, y volver al menú con el circuito previamente seleccionado. Desde allí se puede cambiar de circuito y largar. No corre ningún reloj.
2. **Desde la 9 de Julio:** una entrada lateral señalizada conduce a una bahía fuera de la calzada. Cualquier vehículo puede usar la ventanilla. Los vehículos con personaje a pie pueden estacionar, bajar con `E`, entrar al local, acercarse al mostrador e interactuar con `G`. Los controles táctiles deben ofrecer esos mismos comandos.
3. **Dentro:** el vendedor permanece detrás del mostrador con animación de espera. Al hablar, mira a NeonBoy y reproduce gestos de conversación; luego abre un catálogo con vista previa de estadísticas, precio, saldo posterior y botón de compra o equipamiento. Si falta su GLB, un vendedor temporal conserva la interacción hasta recibir el modelo final.
4. **Al salir:** si se entró desde el menú se vuelve al menú; si se entró durante la carrera se vuelve a la bahía, con el vehículo donde estaba. El reloj y los rivales se detienen mientras se lee el catálogo, pero se aplica una parada fija de 8 segundos al salir: ese tiempo cuenta para la carrera y los rivales avanzan. La entrada solo se permite una vez por carrera. La tienda no puede utilizarse desde otros circuitos en marcha.

El modo a pie actual existe para original, deportivo amarillo, zombie y camioneta de helados. La ventanilla permite comprar con cualquier vehículo. Para que todos puedan entrar caminando, usar un NeonBoy a pie genérico en los modelos que todavía no tienen animaciones propias.

## Economía y guardado

El guardado necesita `saldo`, `monedasGanadas`, `premiosDesbloqueados`, `compras`, `equipamientoPorVehículo` y `consumibles`. Las compras descuentan solo del saldo disponible. Los premios de monedas se activan cuando el saldo alcanza su umbral por primera vez y quedan desbloqueados permanentemente. Así, comprar temprano retrasa el próximo premio, pero comprar después no elimina corazones, orbe, halo LED ni lanzallamas ya ganados.

Migración: el valor `total` guardado hoy pasa a ser el saldo inicial. Los premios correspondientes a ese total quedan marcados como desbloqueados. Mostrar en el menú `SALDO` y `PRÓXIMO PREMIO`, y en la tienda `SALDO DESPUÉS DE COMPRAR`. Guardar en `localStorage` al completar cada transacción; validar precio y saldo antes de descontar para impedir compras duplicadas. Los objetos coleccionables y pósteres siguen separados de esta economía.

## Catálogo inicial (precios de referencia)

| Categoría | Opción | Precio | Efecto y límite |
| --- | --- | ---: | --- |
| Motor | Motor callejero I | 120 | Mejora aceleración y velocidad; requiere motor de serie. |
| Motor | Motor turbo II | 260 | Segundo escalón; requiere el I. |
| Motor | Motor de competición III | 520 | Tercer escalón; requiere el II. |
| Ruedas | Saltadoras | 140 | Salto +18%; agarre en curvas -5%. |
| Ruedas | Anfibias | 160 | Mejor avance bajo el agua; velocidad en asfalto -4%. |
| Ruedas | Invernal | 160 | Mejor agarre y frenado en nieve y hielo; velocidad en asfalto -4%. |
| Arma | Montura de metralleta | 220 | Desbloquea un arma de salida; la munición se compra aparte. |
| Arma | Montura de bazuca | 420 | Desbloquea la bazuca de salida; máximo dos cohetes preparados por carrera. |
| Munición | Cargador de metralleta | 25 | Diez disparos preparados para la próxima carrera. |
| Munición | Cohete | 60 | Un disparo preparado para la próxima carrera. |
| Servicio | Nafta | 20 | Recarga una parte del tanque. |
| Servicio | Aceite | 30 | Recupera el estado del motor. |

Los motores son tres escalones acumulativos. Las ruedas son alternativas: solo un juego equipado por vehículo. Las compras permanentes se comparten en el garaje, pero cada kart conserva su configuración. Los atributos propios de cada vehículo siguen siendo reconocibles; limitar la combinación de bonificaciones de salto, velocidad y agarre para evitar resultados extremos.

Las armas compradas son un equipamiento de salida y usan un espacio separado de las armas obtenidas en cajas. Las cajas siguen siendo valiosas. La munición comprada es consumible y se entrega al comenzar la carrera, con límites por arma. El lanzallamas lateral de 1500 monedas conserva sus tres cargas propias y no se vende como duplicado.

## Nafta y aceite

Introducirlos **después** de comprobar que motores, ruedas y armas hacen divertida la tienda. La nafta alcanza aproximadamente para tres carreras; por debajo del mínimo se pierde turbo y algo de velocidad, pero el kart nunca queda inmóvil. El aceite baja solo por choques fuertes y penaliza ligeramente la aceleración; no se gasta solo por esperar en un menú. Una opción `SERVICIO COMPLETO` permite reponer ambos de un toque. La primera carga es gratuita para que el jugador entienda el sistema antes de pagar.

## Balance de carrera

Hoy el kart original llega a unos 31 m/s sin turbo y el deportivo amarillo tiene un 12% más de velocidad. Si se añaden mejoras encima, la carrera se vuelve todavía más fácil. El motor de serie debería empezar cerca de un 10–12% por debajo del rendimiento actual; motor I, II y III llevan el auto, gradualmente, hasta aproximadamente el rendimiento actual o apenas por encima. Conservar las ventajas particulares de cada kart. El nivel 1 debe seguir sirviendo de aprendizaje.

Medir tiempos y puestos antes de fijar porcentajes finales. En los circuitos posteriores, mejorar las líneas y aceleración de los rivales y su uso de turbo para que la dificultad aumente de forma visible. Probar con kart de serie, motor II y motor III, con y sin neumáticos adecuados, en 9 de Julio, Glaciar, 7 Lagos y Abismo. Objetivo: que una mejora facilite la victoria sin garantizarla.

## Extras que sí aportan decisiones

- **Pedido para llevar:** un único consumible de protección contra el próximo golpe o congelamiento. Sale con el kart al iniciar la carrera; no se acumula sin límite.
- **Contrato de reparto:** una misión opcional por circuito, fuera de la trayectoria principal, que paga monedas suficientes para una mejora pequeña y da un motivo para explorar a pie. No reemplaza los 15 objetos coleccionables existentes.
- **Vista previa en el garaje:** comparar velocidad, aceleración, salto y agarre antes y después de equipar. Mostrar ventajas y desventajas sobre hielo, asfalto y agua.

No añadir descuentos temporales ni obligaciones diarias: la repetición debe venir de probar configuraciones distintas y dominar circuitos, no de esperar un reloj externo.

## Orden de implementación

1. Guardado y migración de monedas, compra atómica, inventario, equipamiento y precios. Probar que gastar retrasa hitos nuevos sin quitar los ya obtenidos.
2. Tienda desde el menú con catálogo funcional, vista previa y retorno al circuito elegido. Aplicar los tres motores y tres ruedas; ajustar la potencia de serie y validar carreras.
3. Local de la 9 de Julio con entrada separada de la ruta, AutoNeon, interior y vendedor detrás del mostrador. Agregar interacción a pie, controles táctiles, retorno seguro y parada fija de carrera.
4. Armas de salida y munición limitada, con HUD claro. Medir su efecto sobre rivales y enemigos.
5. Nafta, aceite, servicios, efectos visuales y audio. Revisar rendimiento en web y Android; el interior y el vendedor solo se cargan al entrar a la tienda.

## Criterios de terminado

- Una compra desde el menú y otra desde la 9 de Julio descuentan del mismo saldo y siguen presentes al reiniciar la aplicación.
- Llegar a un hito desbloquea el premio una sola vez; gastar después no lo borra.
- El jugador no puede comprar sin saldo, duplicar compras ni entrar en la tienda desde un vehículo en movimiento.
- Se puede salir del local y volver exactamente a la carrera o al menú de origen, sin perder el kart ni bloquear la vuelta.
- Todos los vehículos pueden usar la ventanilla; los personajes a pie pueden hablar con el vendedor, que permanece detrás del mostrador.
- La configuración de serie sigue siendo jugable y las compras aportan ventajas medibles sin ganar automáticamente.
