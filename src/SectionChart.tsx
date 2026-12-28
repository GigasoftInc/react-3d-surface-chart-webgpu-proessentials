import { Pesgo, type PesgoChart, type PesgoEnums } from 'proessentials-react';
import { BACKGROUND, BLUE, GRID, TEXT } from './colors';
import type { Region } from './settings';
import type { Surface } from './surface';

interface Props {
  surface: Surface;
  region?: Region;
  section: number;
}

/** The heights along the section. */
export function SectionChart({ surface, region, section }: Props) {
  function show(Pesgo1: PesgoChart) {
    const { rows, columns, heights, lowest, highest, unit } = surface;
    const row = Math.round(section * (rows - 1));
    Pesgo1.PeString.YAxisLabel = unit ? `Height in ${unit}` : 'Height';
    Pesgo1.PeData.Points = columns;
    Pesgo1.PeData.X.CopyFrom(Float32Array.from({ length: columns }, (_, column) => column), 1, columns);
    Pesgo1.PeData.Y.CopyFrom(heights.subarray(row * columns, (row + 1) * columns), 1, columns);
    Pesgo1.PeGrid.Configure.ManualMinX = region?.left ?? 0;
    Pesgo1.PeGrid.Configure.ManualMaxX = region?.right ?? columns - 1;
    const margin = highest > lowest ? 0 : 1;
    Pesgo1.PeGrid.Configure.ManualMinY = lowest - margin;
    Pesgo1.PeGrid.Configure.ManualMaxY = highest + margin;
    Pesgo1.PeFunction.ReinitializeResetImage();
  }

  return (
    <Pesgo
      className="chart"
      deps={[surface, region, section]}
      onInit={(Pesgo1, E) => {
        initialize(Pesgo1, E);
        show(Pesgo1);
      }}
      onUpdate={show}
    />
  );
}

function initialize(Pesgo1: PesgoChart, E: PesgoEnums) {
  Pesgo1.PeData.Subsets = 1;
  Pesgo1.PePlot.Method = E.SGraphPlottingMethod.Area;
  // The heights can be negative, the area starts at the bottom.
  Pesgo1.PePlot.Option.NegativeFromXAxis = false;
  Pesgo1.PePlot.DataShadows = E.DataShadows.None;

  Pesgo1.PeString.MainTitle = '';
  Pesgo1.PeString.SubTitle = '';
  Pesgo1.PeString.XAxisLabel = '';
  Pesgo1.PeColor.BitmapGradientMode = false;
  Pesgo1.PeColor.QuickStyle = E.QuickStyle.DarkNoBorder;
  Pesgo1.PeColor.Desk = BACKGROUND;
  Pesgo1.PeColor.GraphBackground = BACKGROUND;
  Pesgo1.PeColor.GraphForeground = GRID;
  Pesgo1.PeColor.Text = TEXT;
  Pesgo1.PeColor.SubsetColors[0] = BLUE;
  Pesgo1.PeFont.Fixed = true;
  Pesgo1.PeFont.FontSize = E.FontSize.Medium;
  Pesgo1.PeGrid.Style = E.GridStyle.Dot;
  Pesgo1.PeGrid.Configure.ManualScaleControlX = E.ManualScaleControl.MinMax;
  Pesgo1.PeGrid.Configure.ManualScaleControlY = E.ManualScaleControl.MinMax;

  const { Allow, Cursor, Menu } = Pesgo1.PeUserInterface;
  Allow.FocalRect = false;
  Cursor.PromptTracking = true;
  Cursor.PromptStyle = E.CursorPromptStyle.XYValues;
  Cursor.PromptLocation = E.CursorPromptLocation.ToolTip;
  Menu.PlotMethod = E.MenuControl.Hide;
  Menu.DataShadow = E.MenuControl.Hide;
  Menu.ShowLegend = E.MenuControl.Hide;
  Pesgo1.PeConfigure.ImageAdjustTop = 50;
  Pesgo1.PeConfigure.PrepareImages = true;
  Pesgo1.PeConfigure.CacheBmp = true;
}
