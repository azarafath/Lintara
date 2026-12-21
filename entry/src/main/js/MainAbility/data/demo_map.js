// Synthetic local street map for Lintara Phase 1 (408 x 480 reference canvas).
// Geographically neutral demo data — NOT real GPS coordinates, NOT Jakarta/transit data.
// Flat segment format: [x1, y1, x2, y2, ...]

export var DEMO_REF_WIDTH = 408;
export var DEMO_REF_HEIGHT = 480;

// 18 minor local street segments with realistic urban block proportions and slight angles
export var DEMO_MINOR_ROADS = [
  // Western neighborhood cross streets
  28, 128, 118, 134,
  118, 134, 196, 130,
  36, 224, 124, 218,
  124, 218, 201, 216,
  26, 276, 120, 272,
  120, 272, 203, 270,
  40, 316, 124, 314,
  124, 314, 204, 318,

  // Western vertical/angled connectors
  118, 102, 124, 218,
  124, 218, 120, 272,
  120, 272, 128, 396,
  74, 172, 68, 274,

  // Eastern neighborhood streets
  201, 216, 294, 210,
  294, 210, 382, 202,
  203, 270, 288, 266,
  288, 266, 378, 272,
  294, 104, 288, 266,
  288, 266, 298, 394
];

// 8 major road segments (main corridor, arterial cross, angled bypass)
export var DEMO_MAJOR_ROADS = [
  // Main corridor (bottom center -> up through current pos -> upper intersection -> north)
  209, 412, 204, 300,
  204, 300, 198, 168,
  198, 168, 194, 98,

  // Upper arterial crossing (east-west, route turns left here)
  30, 174, 198, 168,
  198, 168, 384, 158,

  // Southern cross arterial
  30, 356, 206, 348,
  206, 348, 380, 340,

  // Angled eastern bypass
  294, 104, 378, 206
];

// Completed route segment behind current position: [x, y, x, y, ...]
export var DEMO_COMPLETED_ROUTE = [
  209, 408,
  204, 300
];

// Active route ahead of current position (follows major road geometry exactly):
// Starts at current pos (204, 300) -> north to (198, 168) -> turns left to (46, 173)
export var DEMO_ACTIVE_ROUTE = [
  204, 300,
  198, 168,
  46, 173
];

// Static current position marker (~50% X, ~62.5% Y)
export var DEMO_POSITION = {
  x: 204,
  y: 300
};

// Static north indicator anchor (upper-right map area, inside safe margins)
export var DEMO_NORTH = {
  x: 364,
  y: 118
};

// Static left-turn icon anchor (top-left of instruction header)
export var DEMO_TURN_ICON = {
  x: 126,
  y: 56
};
