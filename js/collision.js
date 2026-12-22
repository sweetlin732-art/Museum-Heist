(function () {
  window.MuseumHeist = window.MuseumHeist || {};

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function circleIntersectsRect(cx, cy, r, rect) {
    const nearestX = clamp(cx, rect.x, rect.x + rect.w);
    const nearestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < r * r;
  }

  function resolveCircleRect(entity, rect) {
    const nearestX = clamp(entity.x, rect.x, rect.x + rect.w);
    const nearestY = clamp(entity.y, rect.y, rect.y + rect.h);
    const dx = entity.x - nearestX;
    const dy = entity.y - nearestY;
    const distSq = dx * dx + dy * dy;
    const r = entity.radius;

    if (distSq >= r * r) return false;

    if (distSq > 0.0001) {
      const d = Math.sqrt(distSq);
      const overlap = r - d;
      entity.x += (dx / d) * overlap;
      entity.y += (dy / d) * overlap;
    } else {
      // Center is inside the rectangle; push out along shallowest axis
      const left = entity.x - rect.x;
      const right = rect.x + rect.w - entity.x;
      const top = entity.y - rect.y;
      const bottom = rect.y + rect.h - entity.y;
      const minPen = Math.min(left, right, top, bottom);
      if (minPen === left) entity.x = rect.x - r;
      else if (minPen === right) entity.x = rect.x + rect.w + r;
      else if (minPen === top) entity.y = rect.y - r;
      else entity.y = rect.y + rect.h + r;
    }
    return true;
  }

  function resolveCircleWalls(entity, walls) {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < walls.length; i++) {
        resolveCircleRect(entity, walls[i]);
      }
    }
  }

  function circleIntersectsSegment(cx, cy, r, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0.00001) {
      t = clamp(((cx - x1) * dx + (cy - y1) * dy) / lenSq, 0, 1);
    }
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    return dist(cx, cy, px, py) <= r;
  }

  // Liang-Barsky line segment vs AABB intersection test
  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    let t0 = 0;
    let t1 = 1;

    const checks = [
      [-dx, x1 - rect.x],
      [dx, rect.x + rect.w - x1],
      [-dy, y1 - rect.y],
      [dy, rect.y + rect.h - y1],
    ];

    for (let i = 0; i < checks.length; i++) {
      const p = checks[i][0];
      const q = checks[i][1];
      if (Math.abs(p) < 1e-8) {
        if (q < 0) return false;
      } else {
        const t = q / p;
        if (p < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2, walls) {
    for (let i = 0; i < walls.length; i++) {
      if (segmentIntersectsRect(x1, y1, x2, y2, walls[i])) {
        return false;
      }
    }
    return true;
  }

  function raycastToWalls(ox, oy, angle, maxDist, walls) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let bestT = maxDist;

    for (let i = 0; i < walls.length; i++) {
      const rect = walls[i];
      let tmin = 0;
      let tmax = bestT;

      if (Math.abs(dx) < 1e-8) {
        if (ox < rect.x || ox > rect.x + rect.w) continue;
      } else {
        const tx1 = (rect.x - ox) / dx;
        const tx2 = (rect.x + rect.w - ox) / dx;
        tmin = Math.max(tmin, Math.min(tx1, tx2));
        tmax = Math.min(tmax, Math.max(tx1, tx2));
      }

      if (Math.abs(dy) < 1e-8) {
        if (oy < rect.y || oy > rect.y + rect.h) continue;
      } else {
        const ty1 = (rect.y - oy) / dy;
        const ty2 = (rect.y + rect.h - oy) / dy;
        tmin = Math.max(tmin, Math.min(ty1, ty2));
        tmax = Math.min(tmax, Math.max(ty1, ty2));
      }

      if (tmax >= tmin && tmin >= 0 && tmin < bestT) {
        bestT = tmin;
      }
    }

    return {
      x: ox + dx * bestT,
      y: oy + dy * bestT,
      dist: bestT,
    };
  }

  function canSeeTarget(observer, target, walls) {
    const d = dist(observer.x, observer.y, target.x, target.y);
    if (d > observer.viewRange) return false;
    const angleToTarget = Math.atan2(target.y - observer.y, target.x - observer.x);
    const diff = Math.abs(normalizeAngle(angleToTarget - observer.angle));
    if (diff > observer.fov * 0.5) return false;
    return hasLineOfSight(observer.x, observer.y, target.x, target.y, walls);
  }

  window.MuseumHeist.Collision = {
    clamp,
    dist,
    normalizeAngle,
    circleIntersectsRect,
    resolveCircleRect,
    resolveCircleWalls,
    circleIntersectsSegment,
    segmentIntersectsRect,
    hasLineOfSight,
    raycastToWalls,
    canSeeTarget,
  };
})();
