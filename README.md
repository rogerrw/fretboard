# Fretboard

A front-end viewer for fretted instruments. The first instrument is a Stratocaster-style electric guitar: sunburst body, maple neck, and the usual hardware, drawn with Three.js.

Drag to orbit the guitar. Scroll to zoom. The page is a static client app — there is no backend.

## Stack

- React and TypeScript
- Three.js via [React Three Fiber](https://r3f.docs.pmnd.rs/)
- Vite

## Scripts

```bash
npm install
npm run dev
```

`npm run build` typechecks and writes a static bundle to `dist/`.

## Layout

Instrument meshes live under `src/instruments/`. The Stratocaster is built from measurements in inches (25.5 inch scale, 21 frets) rather than a downloaded model, so the parts stay in the repo and can be swapped or extended. `src/scene/Stage.tsx` is the black studio: lights, environment reflections, and orbit controls.
