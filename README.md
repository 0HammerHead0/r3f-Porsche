# Porsche 911 camera tour

Run `npm ci` with Node 22.12+ and start Vite with `npm run dev`. Drag the dot up around the ring or focus it and press Enter. Release early to return to the opening shot. Reset returns from the closing shot.

## Measuring the tour

Use `npm run build` and `npm run preview` for profiling. Development loads Theatre Studio. Run `npm run lint` and then `npm run smoke` against a fresh build. The smoke test starts its own preview and uses locally installed Chrome to check idle draws, a short drag, portrait resizing, keyboard playback and reset.

The baseline is commit `c90a67b`. Sizes use decimal MB. Chrome ran locally in a fresh browser context for each Vite production preview at 960 × 540.

| Measurement | Original | First optimization | Carrera 4S |
| --- | ---: | ---: | ---: |
| Car and room GLBs | 171.69 MB | 6.69 MB | 4.64 MB |
| Triangles stored in GLBs | 1,443,663 | 352,635 | 654,293 |
| Cold page transfer | 204.55 MB | 9.98 MB | 8.06 MB |
| First animation frame after a large WebGL draw | 5.16 s | 2.87 s | 1.79 s |
| Indexed draws in the opening frame after warmup | 310 | 127 | 65 |
| Rendered frames in a subsequent three seconds at rest | 188 | 0 | 0 |

The transfer and time are single-run observations, not performance guarantees. Sum Chrome Network.loadingFinished encodedDataLength through three seconds after the first animation frame following a drawElements call with over 10,000 indices. For draw counts, group drawElements calls by document.timeline.currentTime. The camera tour ran near 60 Hz on this computer. Profile on physical phones before setting mobile targets.

## Car and lighting

The original scene and the first optimization (commit `93cba91`) used a GT2 RS. The first pass simplified already sparse body panels, which broke up reflected lines in close-ups. This version uses the [Lionsharp Studios / Karol Miklas Carrera 4S](https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf) from the [PlayCanvas examples](https://github.com/playcanvas/web-components/tree/main/examples/assets/models). The original file is unchanged. See [credits and CC BY-SA 4.0 terms](public/credits.txt). It contains 652,660 triangles. The scene draws 475,042 car triangles after hiding the duplicate varnish shell and flat shadow card. No mesh simplification runs on the Carrera.

The car uses an HDR environment plus a shader that compares the reflected view ray with each of the five tube segments. These highlights follow the camera and approximate glossy reflections. The shader does not trace occlusion against other objects. One point light provides overhead fill. Six perimeter lights, diffuse floor lighting and the car's contact shadow are baked into two 1024 px WebP maps totaling 270 KB. The dark areas in the concrete roughness map mask the puddles. Water smooths the surface normals and reflects the HDR environment and five overhead tubes. The baked shadow attenuates highlights under the car. There is no second camera pass or runtime shadow map.

## Building assets

Production files are checked in. For changes to the room or HDR, run `git lfs pull` and `npm run assets`. The source GT2 RS stays in `source-assets/compressed.glb` and is excluded from the shipped room. The Carrera is a separate file under `public/models`.

Re-bake after changing the car placement, walls, floor or perimeter lights. Keep the placement in `scripts/bake.py` in sync with `src/Experience.jsx`. From the repository root with Blender 5.2 on the PATH, run the following commands in order.

```sh
node scripts/prepare-bake.mjs
blender -b --factory-startup --python-exit-code 1 -P scripts/bake.py
node scripts/pack-bake.mjs
npm run assets
npm run build
npm run smoke
```

The preparation step removes collapsed faces and writes temporary geometry to `.bake/`. Cycles bakes diffuse irradiance and the packing step saves the wall UVs and lightmaps. Commit the matching UV buffer, maps and studio GLB together. Check the floor shadow under the front tires, glazing, highlight continuity and the portrait tour before shipping.

## Astra references

The [GameSlop listing](https://gameslop.live/games/strada-passo-sera/) links to [Strada](https://strada-passo-sera.lexn8.chatgpt.site/). Its [resolution planner](https://github.com/Leonxlnx/Strada/blob/49c6e860c5370dbeac152e8b1a59f57cb88c219a/src/driving-resolution.js) budgets pixels. Its [chase camera optimization](https://github.com/Leonxlnx/Strada/blob/49c6e860c5370dbeac152e8b1a59f57cb88c219a/src/coach-lod.js) drops faces only in proven camera ranges. This tour approaches from multiple sides, so it keeps all views available. [Storm Run](https://starknightt.github.io/storm-run/) [caps DPR and reserves drawing-buffer preservation for fixed captures](https://github.com/StarKnightt/storm-run/blob/162601ab8455cb142fb33d2ae0601d6d311b0e8f/src/main.js).

Additional visual references, grouped by what to study. These include stylized scenes and are attributed to Astra by the linked catalogs. Only Strada and Storm Run were used for source review.

| Study | Live scenes | Attribution |
| --- | --- | --- |
| Car paint and coastal light | [Aetherdrive](https://kiyeonjeon21.github.io/aetherdrive/) and [Apex Coast](https://rokumongames.com/play/apex-coast) | [Aetherdrive](https://browsergaming.com/games/aetherdrive/) and [Apex Coast](https://browsergaming.com/games/apex-coast/) |
| Sunset and wet night streets | [Grid Hour](https://gridhour.gg/) and [Shuto](https://shuto-edenfall.tokengremlin.chatgpt.site/) | [Grid Hour](https://browsergaming.com/games/grid-hour/) and [Shuto](https://browsergaming.com/games/shuto-edenfall/) |
| Interior lighting and scale | [Catskills Cabin](https://catskills-cabin-in-3d.marvin471512.chatgpt.site/) and [Paris Métro](https://metro-paris-simulator.openai.chatgpt.site/) | [Project index](https://astra.vibeany.app/en/library) |
| Water and reflected light | [Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) and [Blacktide](https://blacktide.ododo1981.chatgpt.site/) | [Live demo catalog](https://astra.vibeany.app/en/playground) |
| Camera movement across scales | [Strata](https://strata-silicon-vista.openai.chatgpt.site/) and [Sunwind Cycling](https://sunwind-cycling-h7k9.tokengremlin.chatgpt.site/) | [Project index](https://astra.vibeany.app/en/library) |

For more creator posts and demos see the [Astra X collection](https://github.com/flowith-ai/awesome-gpt-6.3-astra) and [Three.js gallery](https://madewiththreejs.com/).
