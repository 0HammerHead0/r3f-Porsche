# Porsche 911 camera tour

Run `npm ci` with Node 22.12+ and start Vite with `npm run dev`. Drag the dot up around the ring or focus it and press Enter. Release early to return to the opening shot. Reset returns from the closing shot.

## Measuring the tour

Use `npm run build` and `npm run preview` for profiling. Development loads Theatre Studio. Run `npm run lint` and then `npm run smoke` against a fresh build. The smoke test starts its own preview and uses locally installed Chrome to check idle draws, a short drag, portrait resizing, keyboard playback and reset.

The baseline is commit `c90a67b`. Sizes use decimal MB. Chrome ran locally in a fresh browser context for each Vite production preview at 960 × 540.

| Measurement | Baseline | Optimized |
| --- | ---: | ---: |
| GLB on disk | 171.69 MB | 6.69 MB |
| Embedded images | 156.66 MB | 4.67 MB |
| GLB triangles | 1,443,663 | 352,635 |
| Concrete maps on disk | 27.81 MB | 1.34 MB |
| Environment on disk | 5.45 MB | 2.07 MB |
| Cold page transfer | 204.55 MB | 9.98 MB |
| First animation frame after a large WebGL draw | 5.16 s | 2.87 s |
| Indexed draws in the opening frame after warmup | 310 | 127 |
| Rendered frames in a subsequent three seconds at rest | 188 | 0 |

The transfer and time are single-run observations. Sum Chrome Network.loadingFinished encodedDataLength through three seconds after the first animation frame following a drawElements call with over 10,000 indices. This timing includes local shader startup and only approximates first presentation. For draw counts, group drawElements calls by document.timeline.currentTime. Both runs were near 60 Hz during motion on this computer. The gain here is less work per frame and no idle drawing. Check GPU time, texture memory and thermal behavior on real phones before setting mobile targets.

## Building assets

The deployable GLB, WebP maps and HDR are checked in. Only asset regeneration needs the originals. Run `git lfs pull`, then `npm run assets` and rebuild. The original GLB and HDR stay in Git LFS under source-assets, outside Vite's public directory. Re-encode from these originals to avoid accumulating losses. One single-triangle primitive falls back to uncompressed storage when Draco skips it. The glTF validator reports zero errors and 15 tangent-space warnings.

- The source already uses Draco. Embedded images account for 91% of it. Bound texture dimensions before adjusting mesh compression. WebP reduces transfer, while the 1024 px cap also reduces decoded memory. Consider KTX2 if profiling shows texture residency still limits mobile devices.
- Preserve small trim and simplify dense surfaces with meshoptimizer. Only the grille allows simplification across split normals. Check wheel spokes, grille openings and panel seams in close-ups after changing the error limits.
- The scene is static apart from the camera and titles. Theatre invalidates on changes. GSAP advances time at 1.2 sequence units per second. Text follows that same clock. Keep shadow baking only while lights and casters stay static.
- The floor still renders a second view. Its target is 512 px. Tinted transparent glass avoids rendering the scene again for physical refraction. Review highlights, glazing and the wet floor against the original before shipping. The canvas has a 2.1 megapixel budget and a 1.5 device pixel ratio cap.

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
