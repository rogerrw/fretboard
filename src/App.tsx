import { Stage } from './scene/Stage';

export default function App() {
  return (
    <main className="app">
      <Stage />
      <h1 className="chrome title">Fretboard</h1>
      <p className="chrome model-name">Stratocaster</p>
      <p className="chrome hint">Drag to rotate · Scroll to zoom</p>
    </main>
  );
}
