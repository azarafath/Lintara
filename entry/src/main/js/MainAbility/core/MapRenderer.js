// Minimal ES5-compatible Canvas 2D renderer for Lintara Phase 1.
// Uses only basic verified Canvas primitives:
// beginPath, moveTo, lineTo, stroke, fill, closePath, fillRect.
// Zero per-render closures, zero external dependencies, zero animations.

export var TOKENS = {
  BG: '#000000',
  MINOR_ROAD: '#34383D',
  MAJOR_ROAD: '#515963',
  ACTIVE_ROUTE: '#2196FF',
  COMPLETED_ROUTE: '#164A78',
  POSITION: '#FFFFFF',
  NORTH_TEXT: '#FFFFFF',
  NORTH_ACCENT: '#FF5252',
  PRIMARY_TEXT: '#FFFFFF',
  SECONDARY_TEXT: '#A8AFB8',
  SUCCESS: '#42E6A4',
  WARNING: '#FFB547',
  DANGER: '#FF5252'
};

function drawSegmentsBatched(ctx, segments, scaleX, scaleY, color, width) {
  var i;
  var len = segments.length;
  if (len < 4) {
    return 0;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (i = 0; i < len; i += 4) {
    ctx.moveTo(Math.round(segments[i] * scaleX), Math.round(segments[i + 1] * scaleY));
    ctx.lineTo(Math.round(segments[i + 2] * scaleX), Math.round(segments[i + 3] * scaleY));
  }
  ctx.stroke();
  return Math.floor(len / 4);
}

function drawPolyline(ctx, points, scaleX, scaleY, color, width) {
  var i;
  var len = points.length;
  if (len < 4) {
    return 0;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0] * scaleX), Math.round(points[1] * scaleY));
  for (i = 2; i < len; i += 2) {
    ctx.lineTo(Math.round(points[i] * scaleX), Math.round(points[i + 1] * scaleY));
  }
  ctx.stroke();
  return Math.floor(len / 2);
}

function drawPositionMarker(ctx, px, py, scale) {
  var x = Math.round(px);
  var y = Math.round(py);
  var topY = Math.round(y - 16 * scale);
  var sideX = Math.round(11 * scale);
  var baseY = Math.round(y + 11 * scale);
  var notchY = Math.round(y + 5 * scale);

  // Subtle black outer cutout using fill before white arrow for crisp contrast on blue route
  ctx.fillStyle = TOKENS.BG;
  ctx.beginPath();
  ctx.moveTo(x, topY - 4);
  ctx.lineTo(x + sideX + 4, baseY + 4);
  ctx.lineTo(x, notchY + 3);
  ctx.lineTo(x - sideX - 4, baseY + 4);
  ctx.closePath();
  ctx.fill();

  // Crisp upward white directional triangle
  ctx.fillStyle = TOKENS.POSITION;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x + sideX, baseY);
  ctx.lineTo(x, notchY);
  ctx.lineTo(x - sideX, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawNorthPointer(ctx, px, py, scale) {
  var x = Math.round(px);
  var y = Math.round(py);
  var h = Math.round(10 * scale);
  var w = Math.round(6 * scale);

  ctx.fillStyle = TOKENS.NORTH_ACCENT;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w, y + 2);
  ctx.lineTo(x - w, y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawLeftTurnArrow(ctx, cx, cy, scale) {
  var x = Math.round(cx);
  var y = Math.round(cy);

  // Vertical shaft turning left (stroke)
  ctx.strokeStyle = TOKENS.PRIMARY_TEXT;
  ctx.lineWidth = Math.max(4, Math.round(7 * scale));
  ctx.beginPath();
  ctx.moveTo(Math.round(x + 12 * scale), Math.round(y + 20 * scale));
  ctx.lineTo(Math.round(x + 12 * scale), Math.round(y - 6 * scale));
  ctx.lineTo(Math.round(x - 10 * scale), Math.round(y - 6 * scale));
  ctx.stroke();

  // Left-pointing triangular arrowhead (fill)
  ctx.fillStyle = TOKENS.PRIMARY_TEXT;
  ctx.beginPath();
  ctx.moveTo(Math.round(x - 22 * scale), Math.round(y - 6 * scale));
  ctx.lineTo(Math.round(x - 5 * scale), Math.round(y - 19 * scale));
  ctx.lineTo(Math.round(x - 5 * scale), Math.round(y + 7 * scale));
  ctx.closePath();
  ctx.fill();
}

export function renderStaticMap(ctx, width, height, mapData) {
  var startMs = Date.now();
  var stats = {
    ok: false,
    renderMs: 0,
    segmentCount: 0,
    routePointCount: 0,
    error: ''
  };

  if (!ctx) {
    stats.error = 'missing-context';
    return stats;
  }

  try {
    var scaleX = width / mapData.refWidth;
    var scaleY = height / mapData.refHeight;
    var scale = scaleX < scaleY ? scaleX : scaleY;

    // Layer 0: True AMOLED black background
    ctx.fillStyle = TOKENS.BG;
    ctx.fillRect(0, 0, width, height);

    // Layer 1: Base street network (single stroke per style, batched)
    stats.segmentCount += drawSegmentsBatched(
      ctx,
      mapData.minorRoads,
      scaleX,
      scaleY,
      TOKENS.MINOR_ROAD,
      2
    );
    stats.segmentCount += drawSegmentsBatched(
      ctx,
      mapData.majorRoads,
      scaleX,
      scaleY,
      TOKENS.MAJOR_ROAD,
      3.5
    );

    // Layer 2: Completed route (muted blue) then active route (bright blue)
    stats.routePointCount += drawPolyline(
      ctx,
      mapData.completedRoute,
      scaleX,
      scaleY,
      TOKENS.COMPLETED_ROUTE,
      8
    );
    stats.routePointCount += drawPolyline(
      ctx,
      mapData.activeRoute,
      scaleX,
      scaleY,
      TOKENS.ACTIVE_ROUTE,
      8
    );

    // Layer 3: Current position marker (white triangle centered on route)
    drawPositionMarker(
      ctx,
      mapData.position.x * scaleX,
      mapData.position.y * scaleY,
      scale
    );

    // Layer 4: Static top backing strip for crisp turn header readability
    ctx.fillStyle = TOKENS.BG;
    ctx.fillRect(0, 0, width, Math.round(92 * scaleY));

    // Layer 5: Prominent left-turn vector arrow (no emoji / Unicode glyph dependency)
    drawLeftTurnArrow(
      ctx,
      mapData.turnIcon.x * scaleX,
      mapData.turnIcon.y * scaleY,
      scale
    );

    // Layer 6: Static red north pointer (paired with HML "N" label)
    drawNorthPointer(
      ctx,
      mapData.north.x * scaleX,
      mapData.north.y * scaleY,
      scale
    );

    // Layer 7: Subtle bottom black backing strip for remaining distance readability
    ctx.fillStyle = TOKENS.BG;
    ctx.fillRect(0, Math.round(414 * scaleY), width, Math.round(66 * scaleY));

    stats.ok = true;
  } catch (err) {
    stats.error = err && err.message ? err.message : 'render-exception';
  }

  stats.renderMs = Date.now() - startMs;
  return stats;
}

