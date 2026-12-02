# Fretboard

A front-end viewer for fretted instruments. The first instrument is a Stratocaster-style electric guitar, drawn with Three.js.

The page opens on the fretboard, horizontal along the strings, with the high E on top and the low E on the bottom. Drag to orbit, back included. Scroll to zoom within a short range around that view. The page is a static client app with no backend.

## Stack

- React and TypeScript
- Three.js via [React Three Fiber](https://r3f.docs.pmnd.rs/)
- Vite

## Scripts

```bash
npm install
npm run dev
```

`npm run build` typechecks and writes a static bundle to `dist/`. `npm test` checks the fret map against synthetic points and against the real model.

## Model

The guitar is the mesh in `public/models/stratocaster.glb`. It is the [Three-Tone Sunburst Stratocaster-Style Guitar](https://willitblender.dev/assets/fbdd6ce1-bfe8-49a9-bb9d-4ab38b6a2f7a), released under CC0, so no attribution is required. The file is in meters, with +Y toward the headstock, +Z toward the front, and +X toward the treble side.

The viewer renders the file as authored. The 512 px sunburst map stays on the `Gloss three-tone sunburst` material, and the 1024 px maple grain map stays on `Clear lacquer maple`. A later texture can replace one material slot without merging the meshes.

## Fret map

`src/instruments/stratocaster/fret-map.ts` builds the fret map from the steel mesh. The fret wires are bars in that mesh. The nut and the saddle are the steel bars at the two ends of the scale. The file imports nothing, not even Three.js. `frets[0]` is the nut and `frets[n]` is fret `n`, so the model's 21 frets give 22 anchors. Each anchor has a center on the front of its bar, an `across` unit vector from bass to treble, an `up` vector, and a width in meters. The function throws unless it finds 21 frets, each within 5 mm of equal temperament.

`Stratocaster.tsx` computes the map once the model loads and publishes it through `useFretMap()` in `FretMapContext.tsx`. The value is `null` until the model loads. Later note marks should read that map instead of measuring the mesh again.

`src/scene/Stage.tsx` is the black studio. It holds the lights, the environment reflections, the orbit controls, and the opening camera. That camera looks straight at the fretboard and uses the high E direction as up.
