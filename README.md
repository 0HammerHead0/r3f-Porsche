# 2023 Porsche 911 GT3 RS · local preview

Run `npm ci` with Node 22.12+ and start Vite with `npm run dev`. Drag the dot up around the ring or focus it and press Enter. Release early to return to the opening shot. Reset returns from the closing shot.

## Previous builds

Use `npm run build` and `npm run preview` for profiling. Development loads Theatre Studio. Run `npm run lint` and then `npm run smoke` against a fresh build. The smoke test starts its own preview and uses locally installed Chrome to check idle draws, a short drag, portrait resizing, keyboard playback and reset.

The baseline is commit `c90a67b`. Sizes use decimal MB. Chrome ran locally in a fresh browser context for each Vite production preview at 960 × 540.

| Measurement | Original | Carrera 4S | Mustang GT |
| --- | ---: | ---: | ---: |
| GLB transfer | 171.69 MB | 4.64 MB | 3.33 MB |
| Triangles stored in GLBs | 1,443,663 | 654,293 | 83,634 |
| Cold page transfer | 204.55 MB | 8.06 MB | 5.34 MB |
| First animation frame after a large WebGL draw | 5.16 s | 1.79 s | 0.76 s |
| Indexed draws in the opening frame after warmup | 310 | 65 | 174 |
| Rendered frames in a subsequent three seconds at rest | 188 | 0 | 0 |

These single runs used different scenes. Sum Chrome Network.loadingFinished encodedDataLength through three seconds after the first animation frame following a drawElements call with over 10,000 indices. The Mustang's reflection capture can trigger this marker during initialization, before the whole scene is ready. Group drawElements calls by document.timeline.currentTime for the draw counts. The Mustang rendered 361 frames over 6.01 seconds in the moving sample. Test physical phones separately.

## Car and lighting

This local branch uses [Ddiaz Design’s 2023 Porsche 911 GT3 RS](https://sketchfab.com/3d-models/2023-porsche-911-gt3-rs-27-carrera-tribute-992-f17a982d5d8a4d97baef4b00b51a4e9a) from [Supercar Vault](https://github.com/Nissmo89/Supercar-Vault-3D/tree/main/models). See [credits](public/credits.txt) for the CC BY-NC-SA 4.0 terms. The 20.72 MB download in `source-assets/gt3-rs.glb` is batched and Draco-compressed to 3.23 MB with 253,890 triangles before and after. Black paint is set during asset preparation. The runtime neutralizes the green trim and adjusts glass and light materials.

The original round basement, ramp and five angled tube lights come from `source-assets/compressed.glb`. The asset pipeline removes the GT2 RS, cleans collapsed triangles and adds a second UV set for baked lighting. The room uses a shared concrete texture with procedural joint grime and moss. Pipes, electrical cabinets and suspended cables share one additional mesh.

The car reflects a one-time cube capture of the basement. A separate 896 × 512 mirrored view updates the puddles on rendered frames. The mist is static and the scene renders on demand. Distant concrete retains baked spill and indirect fill while the central contact shadows stay intact. Cycles bakes contact shadows, overhead fill and perimeter lighting. Moving the car or changing the room geometry requires a new bake.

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
