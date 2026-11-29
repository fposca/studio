# Iguazu material upgrade — v2

Generation mode: built-in `image_gen` tool. Optimized to 1024 × 1024 WebP for the game; both textures are reused by all waterfalls.

## iguazu-water-flow-v2.webp

Saved path: `apps/neonkart/assets/iguazu-water-flow-v2.webp`.

Final prompt:

> Use case: photorealistic-natural. Asset type: seamless grayscale texture for an animated 3D waterfall material, square texture filling the entire image edge to edge. Photograph-derived dense rushing whitewater falling vertically downward, close-up of a powerful Iguazu waterfall curtain, thousands of fine irregular vertical water filaments, overlapping turbulent frothy sheets, broken droplets and soft vapor detail at multiple scales. Natural complex white foam and silver water against charcoal gray shadow gaps. Even neutral illumination. No horizon, no rocks, no foliage, no landscape, no pool, no border, no text, no objects, no perspective. Continuous repeating texture in both axes, no distinct top or bottom, no large empty areas. High frequency realistic hydrodynamic detail, not lines drawn on a surface, not a painting. Pure grayscale.

## iguazu-wet-basalt-v2.webp

Saved path: `apps/neonkart/assets/iguazu-wet-basalt-v2.webp`.

Final prompt:

> Use case: photorealistic-natural. Asset type: square seamless physically based game material base color texture, fills image edge to edge. Orthographic close-up of an ancient damp basalt cliff at Iguazu waterfalls, dark neutral charcoal brown volcanic rock, irregular subtly horizontal eroded strata, mineral pores, small angular fissures, broken stone ledges, subtle olive moss in about 15 percent of cracks. Photographic tactile detail, natural irregular surfaces, rich fine scale detail, varied weathering, slightly wet. Flat diffuse neutral light for a material albedo, no harsh shadows or baked directional lighting, no specular glints. Seamless on all edges. No sky, no trees, no waterfalls, no plants sticking out, no text, no frame, no perspective, no separate objects. Avoid geometric tiles or repeating manufactured patterns.

The old `iguazuPanorama.webp` remains on disk; the race scenery now uses layered 3D cliffs and animated water instead of that billboard. The existing level-select artwork is unchanged.

