import { useCallback, useReducer } from 'react';
import { Controls } from './Controls';
import { change, START } from './settings';
import { usePicture } from './usePicture';
import { useWebGpu } from './useWebGpu';
import { Viewer } from './Viewer';

export function App() {
  const [settings, onChange] = useReducer(change, START);
  const webGpu = useWebGpu();
  const onPicture = useCallback((picture: File) => onChange({ source: { kind: 'picture', picture } }), []);
  const { dragging, handlers } = usePicture(onPicture);

  return (
    <main {...handlers} data-dragging={dragging}>
      <header>
        <h1>React 3D Surface Chart on WebGPU</h1>
        <p>
          <a href="https://gigasoft.com/react-chart-library">React chart library by Gigasoft</a>
          <a href="https://github.com/GigasoftInc/react-3d-surface-chart-webgpu-proessentials">Source on GitHub</a>
        </p>
      </header>
      <section>
        <Controls settings={settings} onChange={onChange} />
        {webGpu === undefined
          ? <p className="notice">Waiting for the graphics card ...</p>
          : <Viewer webGpu={webGpu} settings={settings} onChange={onChange} />}
      </section>
      <footer>
        Drop or paste a picture, and it becomes a surface: bright is high, dark is low. It stays in this browser, nothing is sent.
        The canyon heights in feet are an estimate.
      </footer>
    </main>
  );
}
