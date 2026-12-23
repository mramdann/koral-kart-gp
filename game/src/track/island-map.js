// The hand-placed plan of Pulau Karang: the racing line's control points, the coast, the green
// interior, and where pads, crates and landmarks stand. x runs east, y runs north, in metres.

/** The circuit, driven in this order (anticlockwise round the island). */
export const CIRCUIT_POINTS = [
  [-20, -92], [30, -92], [78, -88], [118, -70], [141, -36], [146, 6], [139, 48], [125, 74],
  [107, 80], [95, 66], [96, 42], [94, 14], [82, -10], [56, -19], [35, -6], [20, 13],
  [-1, 13], [-13, 28], [-13, 48], [-31, 66], [-62, 73], [-98, 70], [-129, 53], [-146, 22],
  [-134, -9], [-145, -38], [-129, -67], [-103, -85], [-66, -92],
];

/** Where land meets sea. The bite in the north is the lagoon Driftwood Bridge crosses. */
export const COAST_POINTS = [
  [-70, -116], [-10, -118], [50, -117], [92, -111], [132, -91], [160, -48], [168, 4], [162, 54],
  [146, 92], [118, 106], [88, 101], [66, 84], [34, 80], [8, 88], [-16, 92], [-32, 84], [-38, 60],
  [-46, 42], [-64, 34], [-82, 42], [-90, 60], [-98, 88], [-118, 90], [-148, 72], [-168, 24],
  [-168, -26], [-154, -66], [-124, -100],
];

/** The meadow inside the circuit; everything else on land is beach. */
export const MEADOW_POINTS = [
  [-104, -66], [-60, -79], [10, -80], [60, -78], [100, -62], [124, -32], [130, 6], [122, 42],
  [112, 58], [104, 40], [80, 30], [62, 60], [30, 68], [10, 60], [-12, 24], [-40, 22], [-64, 18],
  [-92, 28], [-108, 48], [-122, 38], [-130, 12], [-127, -22], [-118, -48],
];

/** Coral Cut: the narrow sand trail through the reef rocks that skips Lighthouse Hairpin. */
export const SHORTCUT_POINTS = [[143, 14], [133, 21], [124, 18], [115, 14], [106, 18], [98, 25]];

/** Named stretches, by how far round the lap each one starts (0 to 1). */
export const ZONES = [
  { from: 0, name: 'Promenade Straight' },
  { from: 0.11, name: 'Reef Bend' },
  { from: 0.29, name: 'Lighthouse Hairpin' },
  { from: 0.385, name: 'Coconut Esses' },
  { from: 0.6, name: 'Driftwood Bridge' },
  { from: 0.705, name: 'West Dunes' },
  { from: 0.93, name: 'Promenade Straight' },
];

/** Boost pads: how far round the lap, and how far right of the centre line. */
export const PAD_PLACES = [
  { at: 0.058, side: -3.4 }, { at: 0.246, side: 3.6 }, { at: 0.402, side: 2.6 }, { at: 0.655, side: 0 },
  { at: 0.79, side: -3.2 }, { at: 0.955, side: 2.8 },
];

/** Rows of item crates across the road. */
export const CRATE_ROWS = [
  { at: 0.1, sides: [-4.4, -1.5, 1.5, 4.4] },
  { at: 0.215, sides: [-4.2, -1.4, 1.4, 4.2] },
  { at: 0.342, sides: [-4.6, -2, 0.6, 3.2] },
  { at: 0.44, sides: [-4, -1.4, 1.4, 4] },
  { at: 0.636, sides: [-3.2, 0, 3.2] },
  { at: 0.835, sides: [-4.2, -1.4, 1.4, 4.2] },
];
