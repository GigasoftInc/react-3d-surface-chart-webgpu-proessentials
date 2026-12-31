# React 3D Surface Chart: 1.8 Million Points on WebGPU, or Your Own Picture

A React 3D chart of the Grand Canyon with 1,345 x 1,345 heights, linked to a map and a section. Drop a picture on the page, and it becomes a 3D surface:
bright is high, dark is low. TypeScript, drawn on WebGPU by the C++ engine of ProEssentials in WebAssembly.

**See this repo live now in your browser:**
**[Live React 3D surface chart demo with your own picture](https://gigasoft.com/react-3d-surface-chart-live-demo/)**. Nothing to install. The 3D surface needs WebGPU, the other two charts do without.

![React 3D surface chart of the Grand Canyon with a cutting plane, beside it a heatmap with a popup and an area chart of the section](docs/React-3D-Surface-Chart-WebGPU-Grand-Canyon-ProEssentials.jpg)

- [React chart library](https://gigasoft.com/react-chart-library), what the library does
- [proessentials-react on npm](https://www.npmjs.com/package/proessentials-react)
- [React 3D animation of DNA repair](https://github.com/GigasoftInc/react-3d-animation-molecular-modeling-visualization-dna-repair-proessentials), a molecular model with four enzymes at work
- [React real-time 3D surface](https://github.com/GigasoftInc/react-realtime-3d-surface-spectrogram-webgpu-proessentials), a ripple tank and a 3D spectrogram, all points new in every picture
- [28 React chart examples](https://github.com/GigasoftInc/react-chart-examples-typescript-proessentials), one file each: line, bar, pie, contour, real-time, 3D
- [React 3D surface, heatmap and candlestick examples](https://github.com/GigasoftInc/proessentials-js-react-charts), a smaller start with four charts
- [React real-time heatmap](https://github.com/GigasoftInc/react-realtime-heatmap-spectrogram-proessentials), live audio spectrogram with microphone
- [React candlestick chart with trading signals](https://github.com/GigasoftInc/react-candlestick-chart-trading-signals-proessentials)
- [React high performance chart](https://github.com/GigasoftInc/react-fastest-high-performance-chart-webgpu-proessentials), 100 million points, all new in every frame
- [React CT and MRI viewer](https://github.com/GigasoftInc/react-ct-mri-dicom-nifti-viewer-proessentials), opens DICOM and NIfTI, with 3D, slices, profile and histogram
- [React LiDAR viewer](https://github.com/GigasoftInc/react-lidar-point-cloud-viewer-las-laz-proessentials), opens LAS and LAZ, with map and cross section
- [React 3D weather radar](https://github.com/GigasoftInc/react-nexrad-3d-weather-radar-viewer-proessentials), live NEXRAD scans, storms in 3D
- [3D surfaces in JavaScript without React](https://github.com/GigasoftInc/proessentials-js-gigaprime3d)
- 3D surfaces in C#: [WPF](https://github.com/GigasoftInc/wpf-chart-3d-surface-proessentials),
  [WinForms](https://github.com/GigasoftInc/winforms-chart-3d-surface-proessentials),
  [WinUI](https://github.com/GigasoftInc/winui-chart-3d-surface-proessentials)

---

## Run it

```
git clone https://github.com/GigasoftInc/react-3d-surface-chart-webgpu-proessentials.git
cd react-3d-surface-chart-webgpu-proessentials
npm install
npm start
```

Then open the address it prints.

---

## Sliders and mouse, both turn the surface

A slider sets the rotation, and when the mouse turns the surface, the slider follows. The rotation is React state, the chart gets it like every other value, and
reports what the mouse has done. Shortened from `src/SurfaceChart.tsx`:

```tsx
function follow() {
  const { DegreeOfRotation, ViewingHeight } = chart.current.PeUserInterface.Scrollbar;
  if (DegreeOfRotation === view.rotation && ViewingHeight === view.tilt) return;
  onView({ rotation: DegreeOfRotation, tilt: ViewingHeight });
}

<Pe3do
  ref={chart}
  deps={[surface, region, palette, height, light, section, view]}
  onInit={initialize}
  onUpdate={show}
  onPointerMove={event => { if (event.buttons === 1) follow(); }}
/>
```

A turn only draws the surface again, it is not built again.

---

## 1.8 million heights in React

React holds the surface as one object and only compares whether it is another one. The heights go into the memory of the engine, where the chart reads them
without a copy of its own. Another surface is written to the same place. Shortened from `src/chartMemory.ts`:

```ts
const block = Pe3do1.PeData.Y.allocate(longest * longest);

block.set(surface.heights);
Pe3do1.PeData.Y.useDataAtLocation(block, rows * columns);
```

A compute shader builds the surface from the heights on the graphics card. A picture is read in a worker, so the page does not stop meanwhile.

---

## What is in it

| file | shows |
| --- | --- |
| `src/SurfaceChart.tsx` | The 3D surface: height, colors, light, view and the cutting plane |
| `src/MapChart.tsx` | The same surface as a heatmap: popup, a click for the section, a box that zooms all three charts |
| `src/SectionChart.tsx` | The heights along the section as an area chart |
| `src/Viewer.tsx` | The three charts with the state they share |
| `src/chartMemory.ts` | The values in the memory of the engine, with cleanup |
| `src/useSurface.ts` | A hook that loads a terrain or makes a surface from a picture |
| `src/picture.worker.ts`, `src/picture.ts` | From a picture to heights, with smoothing |
| `src/usePicture.ts` | A hook for pictures that are dropped or pasted |
| `src/terrain.ts` | Unpacks the two terrain files, 16 bits per height |
| `src/useWebGpu.ts` | Waits for the graphics card, and tells when there is none |
| `src/settings.ts`, `src/Controls.tsx` | The state in one reducer, and plain React inputs for it |

It works with Strict Mode, which starts everything twice in development.

---

## Controls

| Input | Action |
| --- | --- |
| Grand Canyon, Material scan, Leaf, Your picture | The surface. A picture can also be dropped on the page or pasted, up to 40 MB |
| Drag in the surface | Turns and tilts it, on a touch screen with one finger |
| Mouse wheel in the surface | Zoom |
| Shift and drag in the surface | Moves it |
| Mouse over the map | Popup with position and height |
| Click in the map | Moves the section |
| Drag in the map | Zooms all three charts to the box, Whole surface goes back |
| From above, From the side, Turn | Views |
| Section, Height, Rotation, Tilt, Light | Sliders |
| Smoothing, Dark is high | For pictures. A photo gets calmer with more smoothing |
| Right click | Menu with export, colors, fonts and styles |

---

## Your own heights

A surface is a `Float32Array`, row by row from the front to the back. `createSurface(rows, columns, heights)` in `src/surface.ts` makes one, use it in place of
`useSurface` in `src/Viewer.tsx`. No side may have more points than `pointsPerSide` allows there.

---

## Pictures and data

Your picture stays in the browser, it is not sent anywhere. A large one is reduced to 1,400 points on its longest side, on a phone to 700.

The height map of the Grand Canyon and the picture of the leaf are in the public domain. The heights of the canyon in feet are an estimate.
The material scan was donated by a customer of Gigasoft, its heights have no unit.

---

## License

ProEssentials is a commercial product, free for commercial use under USD 250,000 annual revenue. See [PEJS-LICENSE.md](PEJS-LICENSE.md) and
[gigasoft.com/license](https://gigasoft.com/license). The React component `proessentials-react` is MIT licensed.
