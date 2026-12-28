import type { Dispatch } from 'react';
import { gradient, PALETTES, type Palette } from './colors';
import { START, type Change, type Settings } from './settings';

interface Props {
  settings: Settings;
  onChange: Dispatch<Change>;
}

export function Controls({ settings, onChange }: Props) {
  const { source, smoothing, inverted, palette, height, light, section, region, view, turning } = settings;
  const isPicture = source.kind === 'leaf' || source.kind === 'picture';
  return (
    <div className="controls">
      <div role="group" aria-label="Surface">
        <button aria-pressed={source.kind === 'canyon'} onClick={() => onChange({ source: { kind: 'canyon' } })}>Grand Canyon</button>
        <button aria-pressed={source.kind === 'scan'} onClick={() => onChange({ source: { kind: 'scan' } })}>Material scan</button>
        <button aria-pressed={source.kind === 'leaf'} onClick={() => onChange({ source: { kind: 'leaf' } })}>Leaf</button>
        <label className="button" data-pressed={source.kind === 'picture'}>
          Your picture
          <input
            type="file"
            accept="image/*"
            onChange={event => {
              const picture = event.target.files?.[0];
              if (picture) onChange({ source: { kind: 'picture', picture } });
              event.target.value = '';
            }}
          />
        </label>
      </div>
      <div role="group" aria-label="View">
        <button onClick={() => onChange({ view: { rotation: 180, tilt: 90, centered: true }, turning: false })}>From above</button>
        <button onClick={() => onChange({ view: { ...START.view }, turning: false })}>From the side</button>
        <button aria-pressed={turning} onClick={() => onChange({ turning: !turning })}>Turn</button>
        <button disabled={!region} onClick={() => onChange({ region: undefined })}>Whole surface</button>
      </div>
      <div role="group" aria-label="Colors">
        {(Object.keys(PALETTES) as Palette[]).map(name => (
          <button key={name} className="palette" aria-pressed={name === palette} onClick={() => onChange({ palette: name })}>
            <span style={{ background: gradient(name) }} />{name}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Sliders">
        <Slider name="Section" value={section * 1000} max={1000} onChange={value => onChange({ section: value / 1000 })} />
        <Slider name="Height" value={height} max={100} onChange={value => onChange({ height: value })} />
        <Slider name="Rotation" value={view.rotation} max={359} onChange={rotation => onChange({ view: { rotation, tilt: view.tilt }, turning: false })} />
        <Slider name="Tilt" value={view.tilt} min={-90} max={90} onChange={tilt => onChange({ view: { rotation: view.rotation, tilt } })} />
        <Slider name="Light" value={light} max={359} onChange={value => onChange({ light: value })} />
        {isPicture && <Slider name="Smoothing" value={smoothing} max={10} onChange={value => onChange({ smoothing: value })} />}
        {isPicture && (
          <label>
            <input type="checkbox" checked={inverted} onChange={event => onChange({ inverted: event.target.checked })} />
            Dark is high
          </label>
        )}
      </div>
    </div>
  );
}

interface SliderProps {
  name: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}

function Slider({ name, value, min = 0, max, onChange }: SliderProps) {
  return (
    <label>
      {name}
      <input type="range" min={min} max={max} value={value} onChange={event => onChange(event.target.valueAsNumber)} />
    </label>
  );
}
