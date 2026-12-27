/*
 * stl.js — binary STL export for a flat triangle array.
 * Browser: window.STLExport.trianglesToSTL(triangles, name) -> Blob
 * Node:    module.exports.trianglesToBytes(triangles) -> Uint8Array
 */
(function (global) {
  'use strict';

  function trianglesToBytes(triangles) {
    var count = triangles.length / 9;
    var buffer = new ArrayBuffer(84 + count * 50);
    var view = new DataView(buffer);
    // 80-byte header left as zeros; triangle count at byte 84 - 4.
    view.setUint32(80, count, true);
    var offset = 84;
    for (var i = 0; i < triangles.length; i += 9) {
      var ax = triangles[i], ay = triangles[i + 1], az = triangles[i + 2];
      var bx = triangles[i + 3], by = triangles[i + 4], bz = triangles[i + 5];
      var cx = triangles[i + 6], cy = triangles[i + 7], cz = triangles[i + 8];
      var ux = bx - ax, uy = by - ay, uz = bz - az;
      var vx = cx - ax, vy = cy - ay, vz = cz - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len > 0) { nx /= len; ny /= len; nz /= len; }
      view.setFloat32(offset, nx, true);
      view.setFloat32(offset + 4, ny, true);
      view.setFloat32(offset + 8, nz, true);
      var verts = [ax, ay, az, bx, by, bz, cx, cy, cz];
      for (var k = 0; k < 9; k++) {
        view.setFloat32(offset + 12 + k * 4, verts[k], true);
      }
      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
    return new Uint8Array(buffer);
  }

  function trianglesToSTL(triangles) {
    var bytes = trianglesToBytes(triangles);
    return new Blob([bytes], { type: 'model/stl' });
  }

  // ------------------------------------------------------------------
  // Multi-part 3MF export (uncompressed ZIP / STORE method 0, zero deps)
  // Loads in Bambu Studio / PrusaSlicer / OrcaSlicer as a single
  // multi-part object with assignable filament colors per part.
  // ------------------------------------------------------------------
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function strBytes(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
    return out;
  }

  function zipStore(entries) {
    // entries: [{ name: string, data: Uint8Array }]
    var parts = [], central = [], offset = 0;
    for (var i = 0; i < entries.length; i++) {
      var nb = strBytes(entries[i].name), db = entries[i].data, crc = crc32(db);
      var lh = new ArrayBuffer(30 + nb.length), lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);           // version needed
      lv.setUint16(6, 0, true);            // flags
      lv.setUint16(8, 0, true);            // method 0 = STORE
      lv.setUint16(10, 0, true);           // mod time
      lv.setUint16(12, 0x5421, true);      // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, db.length, true);
      lv.setUint32(22, db.length, true);
      lv.setUint16(26, nb.length, true);
      lv.setUint16(28, 0, true);
      new Uint8Array(lh, 30).set(nb);
      parts.push(new Uint8Array(lh), db);

      var ch = new ArrayBuffer(46 + nb.length), cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, db.length, true);
      cv.setUint32(24, db.length, true);
      cv.setUint16(28, nb.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(ch, 46).set(nb);
      central.push(new Uint8Array(ch));
      offset += 30 + nb.length + db.length;
    }
    var cdSize = 0;
    for (var j = 0; j < central.length; j++) cdSize += central[j].length;
    var eocd = new ArrayBuffer(22), ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    var total = offset + cdSize + 22, out = new Uint8Array(total), pos = 0;
    for (var p = 0; p < parts.length; p++) { out.set(parts[p], pos); pos += parts[p].length; }
    for (var q = 0; q < central.length; q++) { out.set(central[q], pos); pos += central[q].length; }
    out.set(new Uint8Array(eocd), pos);
    return out;
  }

  function escXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function meshXml(triangles) {
    var vMap = new Map(), verts = [], tris = [];
    function vid(x, y, z) {
      var k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
      var idx = vMap.get(k);
      if (idx === undefined) {
        idx = verts.length;
        vMap.set(k, idx);
        verts.push('<vertex x="' + x.toFixed(4) + '" y="' + y.toFixed(4) + '" z="' + z.toFixed(4) + '"/>');
      }
      return idx;
    }
    for (var i = 0; i < triangles.length; i += 9) {
      var a = vid(triangles[i], triangles[i + 1], triangles[i + 2]);
      var b = vid(triangles[i + 3], triangles[i + 4], triangles[i + 5]);
      var c = vid(triangles[i + 6], triangles[i + 7], triangles[i + 8]);
      if (a !== b && b !== c && c !== a) tris.push('<triangle v1="' + a + '" v2="' + b + '" v3="' + c + '"/>');
    }
    return '<mesh><vertices>' + verts.join('') + '</vertices><triangles>' + tris.join('') + '</triangles></mesh>';
  }

  function partsTo3MFBytes(parts, assemblyName) {
    var matId = 1, objs = [], mats = [], comps = [];
    for (var i = 0; i < parts.length; i++) {
      var pt = parts[i], id = i + 2;
      mats.push('<base name="' + escXml(pt.name) + '" displaycolor="' + escXml(pt.color || '#B57C4CFF') + '"/>');
      objs.push('<object id="' + id + '" type="model" name="' + escXml(pt.name) + '" pid="' + matId + '" pindex="' + i + '">' + meshXml(pt.triangles) + '</object>');
      comps.push('<component objectid="' + id + '"/>');
    }
    var asmId = parts.length + 2;
    objs.push('<object id="' + asmId + '" type="model" name="' + escXml(assemblyName || 'Guitar Body') + '"><components>' + comps.join('') + '</components></object>');
    var modelXml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n' +
      '  <resources>\n' +
      '    <basematerials id="' + matId + '">' + mats.join('') + '</basematerials>\n' +
      '    ' + objs.join('\n    ') + '\n' +
      '  </resources>\n' +
      '  <build><item objectid="' + asmId + '"/></build>\n' +
      '</model>\n';
    var contentTypes = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n' +
      '  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n' +
      '  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n' +
      '</Types>\n';
    var rels = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n' +
      '  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n' +
      '</Relationships>\n';
    return zipStore([
      { name: '[Content_Types].xml', data: strBytes(contentTypes) },
      { name: '_rels/.rels', data: strBytes(rels) },
      { name: '3D/3dmodel.model', data: strBytes(modelXml) }
    ]);
  }

  function partsTo3MF(parts, assemblyName) {
    var bytes = partsTo3MFBytes(parts, assemblyName);
    return new Blob([bytes], { type: 'model/3mf' });
  }

  var api = {
    trianglesToBytes: trianglesToBytes, trianglesToSTL: trianglesToSTL,
    partsTo3MFBytes: partsTo3MFBytes, partsTo3MF: partsTo3MF
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.STLExport = api;
  }
})(typeof window !== 'undefined' ? window : this);
