import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type MouseEvent, type PointerEvent } from 'react';
import { Pesgo, type PesgoChart, type PesgoEnums } from 'proessentials-react';
import { createChartMemory, type ChartMemory } from './chartMemory';
import { BACKGROUND, chartColors, MARKER, TEXT, type Palette } from './colors';
import type { Change, Region } from './settings';
import type { Surface } from './surface';

interface Shown {
  surface: Surface;
  region?: Region;
  palette: Palette;
  section: number;
}

interface Props extends Shown {
  longest: number;
  onChange: Dispatch<Change>;
}

interface Pointed {
  x: number;
  y: number;
  column: number;
  row: number;
  height: number;
  /** What the map showed at that moment. */
  surface: Surface;
  region?: Region;
}

/** The same surface from above. A click moves the section, a box zooms this chart and the surface. */
export function MapChart({ longest, onChange, ...next }: Props) {
  const chart = useRef<PesgoChart>(null);
  const memory = useRef<ChartMemory>(undefined);
  const shown = useRef<Shown>(undefined);
  const pressed = useRef({ x: 0, y: 0 });
  const [pointed, setPointed] = useState<Pointed>();
  const { surface, region, palette, section } = next;

  useEffect(() => () => {
    memory.current?.free();
    memory.current = undefined;
    shown.current = undefined;
  }, []);

  function show(Pesgo1: PesgoChart, E: PesgoEnums) {
    const before = shown.current;
    shown.current = next;
    if (before?.surface !== surface) memory.current!.show(surface);
    draw(Pesgo1, E, next, before);
  }

  function pointAt(event: MouseEvent<HTMLDivElement>): Pointed | undefined {
    if (!chart.current) return undefined;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - left, event.clientY - top];
    const { ok, graphX, graphY } = chart.current.PeFunction.ConvPixelToGraph(x, y);
    const [column, row] = [Math.round(graphX), Math.round(graphY)];
    const inside = ok && column >= 0 && column < surface.columns && row >= 0 && row < surface.rows;
    return inside ? { x, y, column, row, height: surface.heights[row * surface.columns + column], surface, region } : undefined;
  }

  return (
    <div className="map">
      <Pesgo
        ref={chart}
        className="chart"
        deps={[surface, region, palette, section]}
        onInit={(Pesgo1, E) => {
          initialize(Pesgo1, E);
          const { X, Y, Z } = Pesgo1.PeData;
          memory.current = createChartMemory(X, Y, Z, longest);
          shown.current = undefined;
          const zoomed = () => {
            const { Mode, MinX, MaxX, MinY, MaxY } = Pesgo1.PeGrid.Zoom;
            onChange({ region: Mode ? { left: MinX, right: MaxX, front: MinY, back: MaxY } : undefined });
          };
          Pesgo1.PeZoomIn.add(zoomed);
          Pesgo1.PeZoomOut.add(zoomed);
          Pesgo1.PeHorzScroll.add(zoomed);
          Pesgo1.PeVertScroll.add(zoomed);
          show(Pesgo1, E);
        }}
        onUpdate={show}
        onPointerDown={(event: PointerEvent) => { pressed.current = { x: event.clientX, y: event.clientY }; }}
        onPointerMove={event => setPointed(pointAt(event))}
        onPointerLeave={() => setPointed(undefined)}
        onClick={event => {
          const place = pointAt(event);
          const moved = Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > 4;
          if (place && !moved) onChange({ section: place.row / (surface.rows - 1) });
        }}
      />
      {pointed?.surface === surface && pointed.region === region && (
        <dl className="popup" style={{ '--x': `${pointed.x}px`, '--y': `${pointed.y}px` } as CSSProperties}>
          <dt>Column</dt><dd>{pointed.column}</dd>
          <dt>Row</dt><dd>{pointed.row}</dd>
          <dt>Height</dt><dd>{pointed.height.toPrecision(4)} {surface.unit}</dd>
        </dl>
      )}
    </div>
  );
}

function initialize(Pesgo1: PesgoChart, E: PesgoEnums) {
  Pesgo1.PeConfigure.RenderEngine = E.RenderEngine.Direct3D;
  Pesgo1.PePlot.Allow.ContourColors = true;
  Pesgo1.PePlot.Method = E.SGraphPlottingMethod.ContourColors;
  Pesgo1.PeData.DuplicateDataX = E.DuplicateData.PointIncrement;
  Pesgo1.PeData.DuplicateDataY = E.DuplicateData.SubsetIncrement;
  Pesgo1.PeData.ComputeShader = true;

  Pesgo1.PeString.MainTitle = '';
  Pesgo1.PeString.SubTitle = '';
  Pesgo1.PeString.XAxisLabel = '';
  Pesgo1.PeString.YAxisLabel = '';
  Pesgo1.PeColor.BitmapGradientMode = false;
  Pesgo1.PeColor.QuickStyle = E.QuickStyle.DarkNoBorder;
  Pesgo1.PeColor.Desk = BACKGROUND;
  Pesgo1.PeColor.GraphBackground = BACKGROUND;
  Pesgo1.PeColor.Text = TEXT;
  Pesgo1.PeFont.Fixed = true;
  Pesgo1.PeFont.FontSize = E.FontSize.Medium;
  Pesgo1.PeLegend.Show = false;
  Pesgo1.PeGrid.LineControl = E.GridLineControl.None;
  Pesgo1.PeGrid.GridBands = false;
  Pesgo1.PeGrid.Configure.AutoMinMaxPadding = 0;
  Pesgo1.PeAnnotation.Show = true;

  const { Allow, Menu, Scrollbar } = Pesgo1.PeUserInterface;
  Allow.FocalRect = false;
  Allow.Zooming = E.AllowZooming.HorzAndVert;
  Allow.ZoomStyle = E.ZoomStyle.Ro2Not;
  Scrollbar.ScrollingHorzZoom = true;
  Scrollbar.ScrollingVertZoom = true;
  Scrollbar.MouseWheelFunction = E.MouseWheelFunction.Disabled;
  Menu.PlotMethod = E.MenuControl.Hide;
  Menu.DataShadow = E.MenuControl.Hide;
  Menu.MarkDataPoints = E.MenuControl.Hide;
  Menu.ShowLegend = E.MenuControl.Hide;
  Menu.LegendLocation = E.MenuControl.Hide;
  Pesgo1.PeConfigure.ImageAdjustTop = 50;
  Pesgo1.PeConfigure.PrepareImages = true;
  Pesgo1.PeConfigure.CacheBmp = true;
}

function draw(Pesgo1: PesgoChart, E: PesgoEnums, { surface, region, palette, section }: Shown, before?: Shown) {
  const { Configure, Option, Zoom } = Pesgo1.PeGrid;
  if (before?.surface !== surface) {
    Pesgo1.PeData.Subsets = surface.rows;
    Pesgo1.PeData.Points = surface.columns;
    Configure.ManualScaleControlX = E.ManualScaleControl.MinMax;
    Configure.ManualMinX = 0;
    Configure.ManualMaxX = surface.columns - 1;
    Configure.ManualScaleControlY = E.ManualScaleControl.MinMax;
    Configure.ManualMinY = 0;
    Configure.ManualMaxY = surface.rows - 1;
    // The chart leaves out what is beyond its colors, so there is a little more room at both ends.
    const margin = (surface.highest - surface.lowest || 1) * 0.001;
    Configure.ManualScaleControlZ = E.ManualScaleControl.MinMax;
    Configure.ManualMinZ = surface.lowest - margin;
    Configure.ManualMaxZ = surface.highest + margin;
    Option.GridAspect = surface.rows / surface.columns;
  }
  if (!region) Zoom.Mode = false;

  if (before?.palette !== palette) {
    const colors = chartColors(palette);
    Pesgo1.PeColor.ContourColors.clear();
    colors.forEach((color, i) => { Pesgo1.PeColor.ContourColors[i] = color; });
    Pesgo1.PeColor.ContourColorBlends = Math.min(Math.floor(90 / colors.length), 20);
    Pesgo1.PeColor.ContourColorSet = E.ContourColorSet.ContourColors;
  }

  const { Line } = Pesgo1.PeAnnotation;
  Line.YAxis[0] = Math.round(section * (surface.rows - 1));
  Line.YAxisType[0] = E.LineAnnotationType.MediumSolid;
  Line.YAxisColor[0] = MARKER;
  Line.YAxisInFront[0] = E.AnnotationInFront.InFront;
  Line.YAxisShow = true;

  Pesgo1.PeFunction.Force3dxNewColors = true;
  Pesgo1.PeFunction.Force3dxVerticeRebuild = true;
  Pesgo1.PeFunction.ReinitializeResetImage();
}
