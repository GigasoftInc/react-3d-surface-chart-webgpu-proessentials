import type { Dispatch } from 'react';
import { MapChart } from './MapChart';
import { SectionChart } from './SectionChart';
import type { Change, Settings } from './settings';
import { SurfaceChart } from './SurfaceChart';
import { useSurface } from './useSurface';

interface Props {
  webGpu: boolean;
  settings: Settings;
  onChange: Dispatch<Change>;
}

/** Points on the longest side. Without WebGPU the processor draws the map, a phone has a smaller screen and graphics card. */
function pointsPerSide(webGpu: boolean) {
  if (!webGpu) return 300;
  return Math.min(window.innerWidth, window.innerHeight) < 600 ? 700 : 1400;
}

/** The three charts. They share the surface, the section, the zoomed part and the colors. */
export function Viewer({ webGpu, settings, onChange }: Props) {
  const longest = pointsPerSide(webGpu);
  const { surface, busy, error } = useSurface(settings.source, settings, longest);
  const { region, palette, height, light, section, view, turning } = settings;

  if (!surface) return <p className="notice">{error ?? 'Loading the surface ...'}</p>;
  const { rows, columns } = surface;
  return (
    <div className="viewer" aria-busy={busy}>
      <dl className="readout">
        <div><dt>Points</dt><dd>{(rows * columns).toLocaleString('en-US')}</dd></div>
        <div><dt>Size</dt><dd>{columns} x {rows}</dd></div>
        <div><dt>Section in row</dt><dd>{Math.round(section * (rows - 1))}</dd></div>
        <div><dt>Shown</dt><dd>{region ? `${Math.round(region.right - region.left)} x ${Math.round(region.back - region.front)}` : 'all'}</dd></div>
        {error && <div role="alert">{error}</div>}
      </dl>
      <div className="surface">
        {webGpu
          ? (
            <SurfaceChart
              longest={longest} surface={surface} region={region} palette={palette} height={height} light={light} section={section} view={view}
              turning={turning}
              onView={seen => onChange({ view: seen })}
            />
          )
          : <p className="notice">The 3D surface needs WebGPU, and this browser does not offer it. The other two charts do without.</p>}
      </div>
      <MapChart longest={longest} surface={surface} region={region} palette={palette} section={section} onChange={onChange} />
      <div className="section">
        <SectionChart surface={surface} region={region} section={section} />
      </div>
    </div>
  );
}
