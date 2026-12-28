import type { Surface } from './surface';

interface Block {
  set: (values: ArrayLike<number>) => unknown;
  free: () => void;
}

/** A list of values in a chart. */
interface List {
  allocate: (count: number) => Block;
  useDataAtLocation: (block?: never, count?: number) => number;
}

export interface ChartMemory {
  show: (surface: Surface) => void;
  free: () => void;
}

/**
 * Keeps the values of a chart in the memory of the engine, where the chart reads them without a copy of its own.
 * The place is large enough for every surface, so another one only has to be written there.
 */
export function createChartMemory(across: List, deep: List, heights: List, longest: number): ChartMemory {
  const positions = Float32Array.from({ length: longest }, (_, i) => i);
  const lists = [
    { list: across, block: across.allocate(longest) },
    { list: deep, block: deep.allocate(longest) },
    { list: heights, block: heights.allocate(longest * longest) },
  ];
  lists[0].block.set(positions);
  lists[1].block.set(positions);

  return {
    show({ rows, columns, heights: values }) {
      lists[2].block.set(values);
      [columns, rows, rows * columns].forEach((count, i) => lists[i].list.useDataAtLocation(lists[i].block as never, count));
    },
    free() {
      for (const { list, block } of lists) {
        list.useDataAtLocation();
        block.free();
      }
    },
  };
}
