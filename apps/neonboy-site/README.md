# NeonBoy — sitio oficial

Proyecto independiente para la raíz de **https://neonboy.com.ar/**.
El código y todos los recursos necesarios están dentro de esta carpeta. No importa código de NeonKart, Zombie Neon ni del editor principal.

## Publicar

1. Ejecutá `npm run build` y `npm run package` si cambiaste el proyecto.
2. Abrí `release/neonboy-web-1.0.0.zip`.
3. Subí **el contenido del ZIP** a la raíz pública del hosting de neonboy.com.ar (habitualmente `public_html`). `index.html` debe quedar directamente en esa raíz.
4. Conservá las carpetas `assets`, `media`, `models`, `fonts`, `halloween`, `jugar` y `discografia` junto al HTML. No hace falta Node.js ni una base de datos en el servidor.

El ZIP ya preparado contiene el build completo de la presentación y un build web nuevo de Halloween. No requiere una redirección de todas las rutas al HTML principal: las rutas del juego son directorios con su propio `index.html`.

Rutas:

- `/`: presentación, discografía y proyectos.
- `/jugar/`: Halloween con controles de pantalla completa y vuelta a la web.
- `/halloween/`: juego completo, accesible también de forma directa.
- `/discografia/`: compatibilidad con el acceso anterior; lleva a `/jugar/`.

Subí los archivos sin borrar otras carpetas del hosting que quieras conservar, por ejemplo la política de privacidad del juego.

## Probar ahora en esta PC

Hace doble clic en `PROBAR-NEONBOY.cmd`. Abre el build local en el navegador, incluido Halloween. Deja esa ventana abierta mientras lo probas; al cerrarla se detiene el servidor local. Requiere Node.js, ya instalado en esta PC.

## Trabajar en este proyecto por separado

Requiere Node.js 22.12 o superior.

```sh
npm install
npm run dev
```

Abrí `http://127.0.0.1:5180/`. Para revisar la versión de producción:

```sh
npm run build
npm run preview
```

Abrí `http://127.0.0.1:4180/`.

`npm run package` usa Python 3 y guarda un ZIP de **solo los archivos que se suben al hosting** en `release/`. La carpeta `dist/` contiene los mismos archivos sin comprimir.

## Qué incluye

- Logo original de NeonBoy y renders existentes.
- Once producciones, portadas optimizadas y selección de temas del catálogo original.
- Reproductor de YouTube que se carga únicamente al elegir un tema. Los enlaces externos requieren conexión.
- Modelo animado de NeonBoy: giro con mouse, táctil o flechas del teclado, y animación de energía.
- Kart 3D interactivo y presentación de NeonKart, Zombie Neon y Neon Raga. Neon Raga enlaza a https://neonboy.com.ar/neonraga/ y se presenta como DAW para grabar guitarras y órganos, editar música y usar una pedalera digital. El juego incluido para jugar acá es Halloween.
- Red interactiva, portadas con profundidad y control general de movimiento.
- Preferencia de movimiento reducido, navegación por teclado, menús y diálogos accesibles.
- Recursos y fuentes alojados localmente; el juego no se descarga al abrir la portada, sino al entrar a jugar.
- Metadatos para buscadores y redes, imagen social y sitemap.

## Cambiar contenido

- `index.html`: presentación, biografía y textos de proyectos.
- `src/albums.json`: portadas, canciones y enlaces de la discografía. “Gea 432 Hz” está normalizado como se pidió.
- `src/style.css`: diseño y adaptación a celulares.
- `src/character.js`: modelos, luces, giro y animaciones.
- `src/network.js`: red que responde al cursor.
- `public/media/`: imágenes y portadas.
- `public/halloween/`: copia autónoma del build web del juego.

El juego se reconstruyó desde `apps/neonboy-halloween` con base `/halloween/`, sin modificar ese proyecto. Para actualizarlo desde el repositorio original, generá un build nuevo con esa misma base y reemplazá únicamente `public/halloween/` antes de compilar la web.

Las tipografías Barlow Condensed y Manrope se distribuyen con sus licencias OFL en `public/fonts/`.

## Comprobación funcional

Con la vista previa de producción abierta en 4180 y Chrome instalado:

```sh
npm run test:smoke
```

Prueba la discografía, el reproductor, los diálogos, la animación, la interacción 3D, el efecto Matrix, las vistas de 360/390/768/844 píxeles y el inicio del juego. Guarda capturas y un informe en `test-results/`.

La web no se publica automáticamente. El ZIP está preparado para que lo subas a tu hosting.
