import { useEffect, useRef, type PointerEvent } from 'react';
import { Pe3do, type Pe3doChart, type Pe3doEnums } from 'proessentials-react';
import { createChartMemory, type ChartMemory } from './chartMemory';
import { BACKGROUND, chartColors, MARKER, PLANE, TEXT, type Palette } from './colors';
import type { Region, View } from './settings';
import type { Surface } from './surface';
import { useAnimation } from './useAnimation';

/** The longest side in the units of the 3D space. */
const SIZE = 3;

interface Shown {
  surface: Surface;
  region?: Region;
  palette: Palette;
  height: number;
  light: number;
  section: number;
  view: View;
}

interface Props extends Shown {
  longest: number;
  turning: boolean;
  /** The visitor has turned the surface with the mouse, or it turns by itself. */
  onView: (view: View) => void;
}

/** The surface on WebGPU. Drag to turn it, use the wheel to zoom, Shift and drag to move it. */
export function SurfaceChart({ longest, turning, onView, ...next }: Props) {
  const chart = useRef<Pe3doChart>(null);
  const redraw = useRef<() => void>(undefined);
  const memory = useRef<ChartMemory>(undefined);
  const shown = useRef<Shown>(undefined);
  /** The latest view that came from the chart itself. */
  const reported = useRef<View>(undefined);
  const { surface, region, palette, height, light, section, view } = next;

  useEffect(() => () => {
    memory.current?.free();
    memory.current = undefined;
    shown.current = undefined;
  }, []);

  function show(Pe3do1: Pe3doChart, E: Pe3doEnums) {
    const before = shown.current;
    shown.current = next;
    if (before?.surface !== surface) memory.current!.show(surface);
    const turned = before?.view !== view && reported.current !== view;
    if (turned) setView(Pe3do1, view, !before);
    if (!draw(Pe3do1, E, next, before) && (turned || before?.light !== light)) redraw.current!();
  }

  /** A slider and the mouse can both turn the surface, each follows the other. */
  function follow() {
    if (!chart.current) return;
    const { DegreeOfRotation, ViewingHeight } = chart.current.PeUserInterface.Scrollbar;
    if (DegreeOfRotation === view.rotation && ViewingHeight === view.tilt) return;
    reported.current = { rotation: DegreeOfRotation, tilt: ViewingHeight };
    onView(reported.current);
  }

  const frame = useRef(0);
  useAnimation(turning, () => {
    if (!chart.current || ++frame.current % 2 > 0) return;
    const { Scrollbar } = chart.current.PeUserInterface;
    Scrollbar.DegreeOfRotation = (Scrollbar.DegreeOfRotation + 1) % 360;
    redraw.current!();
    if (frame.current % 10 === 0) follow();
  });

  return (
    <Pe3do
      ref={chart}
      className="chart"
      deps={[surface, region, palette, height, light, section, view]}
      onInit={(Pe3do1, E, control) => {
        initialize(Pe3do1, E);
        redraw.current = () => control.redraw();
        const { X, Y, Z } = Pe3do1.PeData;
        memory.current = createChartMemory(X, Z, Y, longest);
        shown.current = undefined;
        reported.current = undefined;
        show(Pe3do1, E);
      }}
      onUpdate={show}
      onPointerMove={(event: PointerEvent) => { if (event.buttons === 1) follow(); }}
    />
  );
}

function initialize(Pe3do1: Pe3doChart, E: Pe3doEnums) {
  Pe3do1.PeFunction.Reset();
  Pe3do1.PeConfigure.RenderEngine = E.RenderEngine.Direct3D;
  Pe3do1.PePlot.PolyMode = E.PolyMode.SurfacePolygons;
  Pe3do1.PePlot.Method = E.ThreeDGraphPlottingMethod.Four;

  // Every row has the same X values and every column the same Z values. The graphics card builds the surface from the heights.
  Pe3do1.PeData.DuplicateDataX = E.DuplicateData.PointIncrement;
  Pe3do1.PeData.DuplicateDataZ = E.DuplicateData.SubsetIncrement;
  Pe3do1.PeData.ComputeShader = true;

  Pe3do1.PeString.MainTitle = '';
  Pe3do1.PeString.SubTitle = '';
  Pe3do1.PeString.XAxisLabel = '';
  Pe3do1.PeString.YAxisLabel = '';
  Pe3do1.PeString.ZAxisLabel = '';
  Pe3do1.PeColor.BitmapGradientMode = false;
  Pe3do1.PeColor.QuickStyle = E.QuickStyle.DarkNoBorder;
  Pe3do1.PeColor.Desk = BACKGROUND;
  Pe3do1.PeColor.GraphBackground = BACKGROUND;
  Pe3do1.PeColor.Text = TEXT;
  Pe3do1.PeFont.Fixed = true;
  Pe3do1.PeFont.FontSize = E.FontSize.Medium;
  Pe3do1.PeLegend.Show = false;
  Pe3do1.PeAnnotation.Show = true;
  Pe3do1.PeAnnotation.InFront = true;

  Pe3do1.PePlot.Option.DxFitControlShape = false;
  Pe3do1.PeGrid.Configure.DxPsManualCullXZ = true;

  const { Allow, Menu, Scrollbar } = Pe3do1.PeUserInterface;
  Allow.FocalRect = false;
  Scrollbar.MouseDraggingX = true;
  Scrollbar.MouseDraggingY = true;
  Scrollbar.MouseWheelZoomFactor = 4;
  Scrollbar.HorzScrollBar = false;
  Scrollbar.VertScrollBar = false;
  Menu.PlotMethod = E.MenuControl.Hide;
  Menu.DataShadow = E.MenuControl.Hide;
  Menu.ShowLegend = E.MenuControl.Hide;
  Menu.LegendLocation = E.MenuControl.Hide;
  Pe3do1.PeConfigure.PrepareImages = true;
}

/** Seen from the side the surface stands a little higher, so it is in the middle of the chart. */
function middle(tilt: number) {
  return 0.8 * Math.cos((tilt * Math.PI) / 180);
}

function setView(Pe3do1: Pe3doChart, { rotation, tilt, centered }: View, first: boolean) {
  const { Option } = Pe3do1.PePlot;
  const { Scrollbar } = Pe3do1.PeUserInterface;
  if (centered || first) {
    Option.DxZoom = -5;
    Option.DxViewportX = 0;
    Option.DxViewportY = middle(tilt);
  } else {
    Option.DxViewportY += middle(tilt) - middle(Scrollbar.ViewingHeight);
  }
  Scrollbar.ViewingHeight = tilt;
  Scrollbar.DegreeOfRotation = rotation;
}

/** Sets what is different from before, and draws. Returns false when nothing needs a new image, a turned view and the light do not. */
function draw(Pe3do1: Pe3doChart, E: Pe3doEnums, next: Shown, before?: Shown) {
  const changed = (...names: (keyof Shown)[]) => !before || names.some(name => before[name] !== next[name]);
  const { surface, height, light, palette } = next;
  const { left, right, front, back } = next.region ?? { left: 0, right: surface.columns - 1, front: 0, back: surface.rows - 1 };

  if (changed('surface')) {
    Pe3do1.PeData.Subsets = surface.rows;
    Pe3do1.PeData.Points = surface.columns;
  }
  if (changed('surface', 'region')) {
    const { Configure, Option } = Pe3do1.PeGrid;
    Configure.ManualScaleControlX = E.ManualScaleControl.MinMax;
    Configure.ManualMinX = left;
    Configure.ManualMaxX = right;
    Configure.ManualScaleControlZ = E.ManualScaleControl.MinMax;
    Configure.ManualMinZ = front;
    Configure.ManualMaxZ = back;
    const longest = Math.max(right - left, back - front);
    Option.GridAspectX = (SIZE * (right - left)) / longest;
    Option.GridAspectZ = (SIZE * (back - front)) / longest;
  }
  if (changed('height')) Pe3do1.PeGrid.Option.GridAspectY = 0.02 + (height / 100) * 1.3;
  if (changed('palette')) {
    const colors = chartColors(palette);
    Pe3do1.PeColor.ContourColors.clear();
    colors.forEach((color, i) => { Pe3do1.PeColor.ContourColors[i] = color; });
    Pe3do1.PeColor.ContourColorBlends = Math.min(Math.floor(90 / colors.length), 20);
    Pe3do1.PeColor.ContourColorSet = E.ContourColorSet.ContourColors;
  }
  if (changed('surface', 'region', 'palette')) Pe3do1.PeFunction.Force3dxNewColors = true;
  if (changed('light')) {
    const angle = (light * Math.PI) / 180;
    Pe3do1.PeFunction.SetLight(0, Math.sin(angle) * 8, -7, Math.cos(angle) * 8);
  }
  const turnedAround = before && isInFront(before.view) !== isInFront(next.view);
  if (changed('surface', 'region', 'section') || turnedAround) drawSection(Pe3do1, E, next, { left, right, front, back });

  if (changed('surface', 'region', 'height')) Pe3do1.PeFunction.Force3dxVerticeRebuild = true;
  if (changed('surface', 'region', 'height', 'section') || turnedAround) Pe3do1.PeFunction.Force3dxAnnotVerticeRebuild = true;
  if (!changed('surface', 'region', 'height', 'palette', 'section') && !turnedAround) return false;
  Pe3do1.PeFunction.ReinitializeResetImage();
  // The first image after new data prepares the graphics card, the second one shows it.
  if (changed('surface')) Pe3do1.PeFunction.ReinitializeResetImage();
  return true;
}

/** Whether the first rows are nearer to the viewer than the last ones. */
function isInFront({ rotation }: View) {
  return Math.cos((rotation * Math.PI) / 180) < 0;
}

/** A plane of glass, and the line where it cuts the surface. */
function drawSection(Pe3do1: Pe3doChart, E: Pe3doEnums, { surface, section, view }: Shown, { left, right, front, back }: Region) {
  const { columns, rows, heights, lowest, highest } = surface;
  const row = Math.round(section * (rows - 1));
  const { Graph } = Pe3do1.PeAnnotation;
  const Type = E.GraphAnnotationType;
  for (const list of [Graph.Type, Graph.Color, Graph.X, Graph.Y, Graph.Z]) list.clear();
  Graph.Show = row >= front && row <= back;
  if (!Graph.Show) return;

  let index = 0;
  const add = (type: number, color: number, x: number, y: number) => {
    Graph.Type[index] = type;
    Graph.Color[index] = color;
    Graph.X[index] = x;
    Graph.Y[index] = y;
    Graph.Z[index] = row;
    index++;
  };
  const top = highest + (highest - lowest) * 0.25;
  const corners = [[left, lowest], [right, lowest], [right, top], [left, top]];
  // The light falls on one side of the plane only. The order of the corners turns that side to the viewer.
  if (isInFront(view)) corners.reverse();
  const types = [Type.StartPoly, Type.AddPolyPoint, Type.AddPolyPoint, Type.EndPolygon];
  corners.forEach(([x, y], i) => add(types[i], PLANE, x, y));

  const first = Math.ceil(left);
  const last = Math.floor(right);
  const step = Math.max(1, Math.floor((last - first) / 500));
  const gap = (highest - lowest) * 0.01;
  for (let column = first; column <= last; column += step) {
    add(column === first ? Type.MediumSolidLine : Type.LineContinue, MARKER, column, heights[row * columns + column] + gap);
  }
}
