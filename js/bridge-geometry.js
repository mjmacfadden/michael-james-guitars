/*
 * bridge-geometry.js — Parametric 3D-printable Cigar Box Guitar Saddle / Bridge generator.
 * Modeled after CBG_Bridge_V2.0.stl (tapered A-frame banjo/CBG floating bridge).
 * Produces a flat Float32Array of watertight, outward-oriented triangles (9 floats per tri, mm)
 * compatible with fretboard-builder/engine/preview.js and stl.js.
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    height: 13.65,         // mm (CBG_Bridge_V2.0.stl = 13.655 mm)
    supportStyle: '3foot', // '3foot' (center support) | '2foot' (open arch) | 'solid' (no arch)
    centerSupport: true,   // kept for backward compatibility
    length: 65.0,          // mm (bottom length)
    baseWidth: 7.0,        // mm (bottom thickness)
    crestWidth: 0.8,       // mm (top saddle ridge width; 0.2 = knife-edge, 0.8 = crisp 2-wall print)
    cornerRadius: 2.5,     // mm (rounded top corners for palm comfort; 0 = sharp)
    stringSlots: 'none',   // 'none' | '3' | '4'
    stringSpread: 30.0     // mm outer-to-outer string spread when stringSlots != 'none'
  };

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function normalizeParams(raw) {
    var p = Object.assign({}, DEFAULTS, raw || {});
    p.height = clamp(Number(p.height) || DEFAULTS.height, 6, 25);
    p.length = clamp(Number(p.length) || DEFAULTS.length, 45, 90);
    p.baseWidth = clamp(Number(p.baseWidth) || DEFAULTS.baseWidth, 5, 14);
    p.crestWidth = clamp(Number(p.crestWidth) || DEFAULTS.crestWidth, 0.2, Math.min(3.0, p.baseWidth - 1.0));
    var rawR = (raw && raw.cornerRadius !== undefined) ? Number(raw.cornerRadius) : DEFAULTS.cornerRadius;
    p.cornerRadius = clamp(isNaN(rawR) ? DEFAULTS.cornerRadius : rawR, 0, Math.min(5.0, p.height * 0.45));
    if (raw && (raw.supportStyle === '3foot' || raw.supportStyle === '2foot' || raw.supportStyle === 'solid')) {
      p.supportStyle = raw.supportStyle;
    } else if (raw && typeof raw.centerSupport === 'boolean') {
      p.supportStyle = raw.centerSupport ? '3foot' : '2foot';
    } else if (p.supportStyle !== '3foot' && p.supportStyle !== '2foot' && p.supportStyle !== 'solid') {
      p.supportStyle = '3foot';
    }
    p.centerSupport = p.supportStyle === '3foot';
    p.stringSlots = (p.stringSlots === '3' || p.stringSlots === '4') ? p.stringSlots : 'none';
    p.stringSpread = clamp(Number(p.stringSpread) || DEFAULTS.stringSpread, 18, Math.min(44, p.length * 0.65));
    return p;
  }

  /**
   * Build the 2D Counter-Clockwise (X, Z) front silhouette polygon of the bridge.
   * Bottom sits at Z = 0, centered on X = 0.
   */
  function buildFrontProfile(p) {
    var L = p.length;
    var H = p.height;
    var halfL = L / 2;

    // Angled end taper matches CBG_Bridge_V2.0.stl (~57.7 deg slope; 8.64mm at H=13.655mm)
    var endTaper = Math.min(L * 0.17, H * 0.633);
    var topHalf = halfL - endTaper;

    // Minimum solid top beam above arches so the bridge stays stiff under string tension
    var minBeam = Math.max(3.2, H * 0.36);
    var archPeakZ = p.supportStyle === 'solid' ? 0 : Math.max(0, Math.min(H - minBeam, H * 0.58));

    var pts = [];
    function addPt(x, z) {
      if (pts.length > 0) {
        var prev = pts[pts.length - 1];
        if (Math.hypot(x - prev[0], z - prev[1]) < 1e-4) return;
      }
      pts.push([x, z]);
    }

    // Start at bottom-left outer corner
    addPt(-halfL, 0);

    if (p.supportStyle !== 'solid' && archPeakZ >= 2.0) {
      if (p.supportStyle === '3foot') {
        // 3-Foot Bridge (matches CBG_Bridge_V2.0.stl): two symmetric horseshoe/circular arches
        var archCenterX = L * 0.177; // ~11.5 mm on 65 mm bridge
        var maxRByLength = L * 0.082;
        var R = Math.min(maxRByLength, archPeakZ * 0.64);
        var cz = Math.max(0, archPeakZ - R);
        // Ensure a healthy center foot (>= 8 mm) and outer feet (>= 10 mm)
        var dx0 = Math.sqrt(Math.max(0.25, R * R - cz * cz));
        var centerFootHalf = archCenterX - dx0;
        if (centerFootHalf < 4.5) {
          R = Math.max(2.0, R - (4.5 - centerFootHalf));
          cz = Math.max(0, archPeakZ - R);
          dx0 = Math.sqrt(Math.max(0.25, R * R - cz * cz));
        }

        // Angle where circle intersects Z = 0
        var startAngle = Math.PI + Math.asin(clamp(cz / R, 0, 0.92)); // left bottom
        var endAngle = -Math.asin(clamp(cz / R, 0, 0.92));            // right bottom
        var segs = 40;

        // Left arch (centered at -archCenterX)
        for (var i = 0; i <= segs; i++) {
          var a = startAngle + (endAngle - startAngle) * (i / segs);
          var ax = -archCenterX + R * Math.cos(a);
          var az = Math.max(0, cz + R * Math.sin(a));
          addPt(ax, az);
        }

        // Right arch (centered at +archCenterX) — flat center foot connects them at Z = 0
        for (var j = 0; j <= segs; j++) {
          var b = startAngle + (endAngle - startAngle) * (j / segs);
          var bx = archCenterX + R * Math.cos(b);
          var bz = Math.max(0, cz + R * Math.sin(b));
          addPt(bx, bz);
        }
      } else {
        // 2-Foot Bridge (No Center Support): one continuous, kink-free elliptical arch
        var footWidth = Math.max(11.0, L * 0.22); // ~14.3 mm each foot on 65 mm bridge
        var spanHalf = Math.max(6.0, halfL - footWidth);
        var archSegs = 64;
        for (var k2 = 0; k2 <= archSegs; k2++) {
          var theta = Math.PI * (k2 / archSegs); // 0 (left foot) -> PI (right foot)
          var ex = -spanHalf * Math.cos(theta);
          var ez = archPeakZ * Math.pow(Math.sin(theta), 0.82);
          addPt(ex, ez);
        }
      }
    }

    // Bottom-right corner -> Top-right crest corner (with optional rounded top corners)
    addPt(halfL, 0);

    // Helper: add a tangent circular fillet at corner V between incoming prevPt and outgoing nextPt
    function addFilletCorner(prevX, prevZ, vx, vz, nextX, nextZ, r) {
      if (r <= 0.05) {
        addPt(vx, vz);
        return;
      }
      var dx1 = prevX - vx, dz1 = prevZ - vz;
      var len1 = Math.hypot(dx1, dz1);
      var dx2 = nextX - vx, dz2 = nextZ - vz;
      var len2 = Math.hypot(dx2, dz2);
      if (len1 < 1e-4 || len2 < 1e-4) {
        addPt(vx, vz);
        return;
      }
      var ux1 = dx1 / len1, uz1 = dz1 / len1;
      var ux2 = dx2 / len2, uz2 = dz2 / len2;
      var dot = clamp(ux1 * ux2 + uz1 * uz2, -0.999, 0.999);
      var halfAng = Math.acos(dot) / 2;
      var tanHalf = Math.tan(halfAng);
      if (tanHalf < 1e-4) {
        addPt(vx, vz);
        return;
      }
      var maxD = Math.min(len1 * 0.45, len2 * 0.45);
      var d = Math.min(r / tanHalf, maxD);
      var effR = d * tanHalf;
      if (effR <= 0.05) {
        addPt(vx, vz);
        return;
      }
      var t1x = vx + ux1 * d, t1z = vz + uz1 * d;
      var t2x = vx + ux2 * d, t2z = vz + uz2 * d;
      // Bisector points inward toward circle center
      var bx = ux1 + ux2, bz = uz1 + uz2;
      var blen = Math.hypot(bx, bz) || 1;
      var cDist = effR / Math.sin(halfAng);
      var cx = vx + (bx / blen) * cDist;
      var cz = vz + (bz / blen) * cDist;
      var a1 = Math.atan2(t1z - cz, t1x - cx);
      var a2 = Math.atan2(t2z - cz, t2x - cx);
      // Shortest CCW/CW arc between a1 and a2
      var diff = a2 - a1;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      var steps = 10;
      for (var s = 0; s <= steps; s++) {
        var ang = a1 + diff * (s / steps);
        addPt(cx + effR * Math.cos(ang), cz + effR * Math.sin(ang));
      }
    }

    // Clamp corner radius so fillets never collide with string slots
    var maxTopR = p.cornerRadius;
    var slotEdgeX = topHalf;
    if (p.stringSlots === '3' || p.stringSlots === '4') {
      var spreadPreview = Math.min(p.stringSpread, (topHalf - 3.0) * 2);
      slotEdgeX = spreadPreview / 2 + 1.2;
      var room = Math.max(0, topHalf - slotEdgeX);
      maxTopR = Math.min(maxTopR, room * 1.4);
    }

    // Top-right rounded corner
    addFilletCorner(halfL, 0, topHalf, H, -topHalf, H, maxTopR);

    // Optional string starter V-notches along top crest (going right -> left)
    if (p.stringSlots === '3' || p.stringSlots === '4') {
      var nStr = parseInt(p.stringSlots, 10);
      var spread = Math.min(p.stringSpread, (topHalf - 3.0) * 2);
      var slotHalfW = 0.75;
      var slotDepth = Math.min(0.95, H * 0.1);
      // Add from rightmost string to leftmost string so polygon stays CCW
      for (var k = nStr - 1; k >= 0; k--) {
        var sx = -spread / 2 + (spread * k) / (nStr - 1);
        addPt(sx + slotHalfW, H);
        addPt(sx, H - slotDepth);
        addPt(sx - slotHalfW, H);
      }
    }

    // Top-left rounded corner (closes back to bottom-left)
    addFilletCorner(topHalf, H, -topHalf, H, -halfL, 0, maxTopR);

    return {
      pts: pts,
      meta: {
        length: L,
        topLength: topHalf * 2,
        baseWidth: p.baseWidth,
        crestWidth: p.crestWidth,
        height: H,
        archPeakZ: archPeakZ,
        beamThickness: H - archPeakZ,
        supportStyle: p.supportStyle,
        centerSupport: p.centerSupport,
        stringSlots: p.stringSlots,
        stringSpread: p.stringSpread
      }
    };
  }

  function generateBridge(rawParams) {
    var p = normalizeParams(rawParams);
    var earcutFn = global.earcut || (typeof require === 'function' ? require('../fretboard-builder/engine/vendor/earcut.min.js') : null);
    if (!earcutFn) {
      throw new Error('earcut triangulation library is required');
    }

    var built = buildFrontProfile(p);
    var pts = built.pts;
    var n = pts.length;
    var H = p.height;
    var halfBase = p.baseWidth / 2;
    var halfCrest = p.crestWidth / 2;

    function halfW(z) {
      var t = clamp(z / H, 0, 1);
      return halfBase * (1 - t) + halfCrest * t;
    }

    // Flatten for earcut
    var flat = new Array(n * 2);
    for (var i = 0; i < n; i++) {
      flat[i * 2] = pts[i][0];
      flat[i * 2 + 1] = pts[i][1];
    }
    var indices = earcutFn(flat, null, 2);

    // Total triangles = front face + back face + 2 per perimeter edge
    var numFaceTris = indices.length / 3;
    var totalTris = numFaceTris * 2 + n * 2;
    var out = new Float32Array(totalTris * 9);
    var ptr = 0;

    function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz) {
      out[ptr++] = ax; out[ptr++] = ay; out[ptr++] = az;
      out[ptr++] = bx; out[ptr++] = by; out[ptr++] = bz;
      out[ptr++] = cx; out[ptr++] = cy; out[ptr++] = cz;
    }

    // 1. Front face (y = -halfW(z), CCW in XZ -> outward -Y)
    for (var t = 0; t < indices.length; t += 3) {
      var a = pts[indices[t]];
      var b = pts[indices[t + 1]];
      var c = pts[indices[t + 2]];
      pushTri(
        a[0], -halfW(a[1]), a[1],
        b[0], -halfW(b[1]), b[1],
        c[0], -halfW(c[1]), c[1]
      );
    }

    // 2. Back face (y = +halfW(z), CW in XZ -> outward +Y)
    for (var t2 = 0; t2 < indices.length; t2 += 3) {
      var a2 = pts[indices[t2]];
      var b2 = pts[indices[t2 + 1]];
      var c2 = pts[indices[t2 + 2]];
      pushTri(
        a2[0], halfW(a2[1]), a2[1],
        c2[0], halfW(c2[1]), c2[1],
        b2[0], halfW(b2[1]), b2[1]
      );
    }

    // 3. Side walls bridging front (-halfW) to back (+halfW) around the perimeter
    for (var e = 0; e < n; e++) {
      var p0 = pts[e];
      var p1 = pts[(e + 1) % n];
      var w0 = halfW(p0[1]);
      var w1 = halfW(p1[1]);
      // Outward-facing quad: (F0, B0, F1) and (F1, B0, B1)
      pushTri(
        p0[0], -w0, p0[1],
        p0[0],  w0, p0[1],
        p1[0], -w1, p1[1]
      );
      pushTri(
        p1[0], -w1, p1[1],
        p0[0],  w0, p0[1],
        p1[0],  w1, p1[1]
      );
    }

    return {
      triangles: out,
      params: p,
      meta: built.meta
    };
  }

  var api = {
    DEFAULTS: DEFAULTS,
    normalizeParams: normalizeParams,
    generateBridge: generateBridge
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.BridgeGeometry = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
