# 2005 Mustang GT camera tour

Run `npm ci` with Node 22.12+ and start Vite with `npm run dev`. Drag the dot up around the ring or focus it and press Enter. Release early to return to the opening shot. Reset returns from the closing shot.

## Measuring the tour

Use `npm run build` and `npm run preview` for profiling. Development loads Theatre Studio. Run `npm run lint` and then `npm run smoke` against a fresh build. The smoke test starts its own preview and uses locally installed Chrome to check continuous weather at rest and faster weather in motion, a short drag, portrait resizing, keyboard playback and reset.

The baseline is commit `c90a67b`. Sizes use decimal MB. Chrome ran locally in a fresh browser context for each Vite production preview at 960 × 540.

| Measurement | Original | Carrera 4S | Mustang GT |
| --- | ---: | ---: | ---: |
| GLB transfer | 171.69 MB | 4.64 MB | 3.33 MB |
| Triangles stored in GLBs | 1,443,663 | 654,293 | 83,634 |
| Cold page transfer | 204.55 MB | 8.06 MB | 5.34 MB |
| First animation frame after a large WebGL draw | 5.16 s | 1.79 s | 0.76 s |
| Indexed draws in the opening frame after warmup | 310 | 65 | 90 |
| Rendered frames in a subsequent three seconds at rest | 188 | 0 | 75 |

These single runs used different scenes. Sum Chrome Network.loadingFinished encodedDataLength through three seconds after the first animation frame following a drawElements call with over 10,000 indices. The Mustang's reflection capture can trigger this marker during initialization, before the whole scene is ready. Group drawElements calls by document.timeline.currentTime for the draw counts. The Mustang rendered 360 frames over 6.01 seconds in the moving sample. Test physical phones separately.

## Car and lighting

The GT2 RS is preserved in the source scene. Commit 03d8c8f contains the Carrera 4S version. The current [2005 Ford Mustang GT by Ricy](https://sketchfab.com/3d-models/2005-ford-mustang-gt-26b6b60cf2804370ac3c64424242dc1f) comes from [FormDrive](https://github.com/nesdesignco/FormDrive/blob/main/public/models/mustang-2005.glb) under [CC BY 4.0](public/credits.txt). The pipeline batches meshes, re-encodes Draco geometry and compresses textures to WebP. The input has 82,015 triangles and the output has 82,001. There is no decimation step.

The original round basement, ramp and five angled tube lights come from `source-assets/compressed.glb`. The asset pipeline removes the GT2 RS, cleans collapsed triangles and adds a second UV set for baked lighting. The room uses a shared concrete texture with procedural joint grime and moss. Pipes, electrical cabinets and suspended cables share one additional mesh.

The car reflects a one-time cube capture of the basement. A separate 896 × 512 mirrored view updates the puddles on rendered frames. Rain and mist run at roughly 24 fps while the camera is stationary. Both use a shared clock driven by smoothed camera travel with a minimum rate at rest. When the tab is hidden, the weather timer stops requesting renders. Layer 1 contains the moving atmosphere and is excluded from the mirrored view so the floor can reuse its reflection until the camera moves or its projection changes. This saves the second scene pass while stationary. Moving shots use more draws (153 in the sampled tour frame). Cycles bakes contact shadows, overhead fill and perimeter lighting. Moving the car or changing the room geometry requires a new bake.

## Building assets

Production assets are checked in. For a complete rebuild use Git LFS, Node and Blender 5.2 from the repository root. Keep the car transform in `src/Experience.jsx` and floor dimensions in `src/floor.js` synchronized with `scripts/bake.py`.

```sh
git lfs pull
npm run assets
node scripts/prepare-bake.mjs
blender -b --factory-startup --python-exit-code 1 -P scripts/bake.py
node scripts/pack-bake.mjs
npm run assets
npm run build
npm run smoke
```

The preparation step strips the car materials for baking. Cycles writes linear illumination to a temporary buffer in `.bake/` with sRGB encoding. The packing step saves the ground and wall WebPs and the wall UVs. The second asset build embeds those UVs in `studio.glb`. Commit both lightmaps and `source-assets/room-uv.bin` with the matching models.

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
