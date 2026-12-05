# Third-Party Notices & Open-Source Attributions

## 雪迹 · Cold Smoke (`cold-smoke-main`)

- **License**: MIT License
- **Copyright**: Copyright (c) 2026 Huisky
- **Source Scope Used in `chongli-ski-game`**:
  1. `public/assets/coldsmoke/tripo-mesh.bin`, `tripo-albedo.jpg`, `tripo-normal.jpg`, `tripo-orm.jpg`, `tripo-binda.json`:
     Extracted from Cold Smoke's `src/08k_tripo.js` (22,300-triangle, 28-bone Tripo3D Beanie Freeride mesh and PBR textures).
  2. `public/fonts/CormorantGaramond.woff2`, `Jost.woff2`, `NotoSerifSC.woff2`:
     Editorial typography assets bundled under Cold Smoke `xhs/fonts/`.
  3. Three.js adaptations inspired by Cold Smoke's open-source modules:
     - 28-bone analytical alpine ski & snowboard skeleton solver (`src/08_skier.js`, `src/08a_board.js`)
     - 7-theme atmospheric sky, aurora, nebula, cloud sea & dynamic snow weather (`src/05_sky.js`, `src/05b_weather.js`, `src/12_nebula.js`, `src/13_clouds.js`)
     - Screen-stable snow micro-glints & corduroy surface cues (`src/04_terrain.js`, `src/04b_snow.js`, based on Wang & Bowles 2016)
     - Real-time carved snow trenches & backlit powder spray (`src/17_tracks.js`, `src/10_spray.js`)
     - Procedural WebAudio wind, snow carve & ambient winter chord synthesis (`src/18_sound.js`, `src/18b_music.js`)
     - Dark-cinema obsidian HUD aesthetic & topographic Route Card composition (`src/19_ui.js`, `src/94_routecard.js`)

```text
MIT License

Copyright (c) 2026 Huisky

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
