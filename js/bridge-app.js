/*
 * bridge-app.js — Interactive UI, 3D preview, Imperial/Metric units, URL sharing,
 * and binary STL download (always exported in mm for slicers) for the CBG Bridge Builder.
 */
(function () {
  'use strict';

  var IN = 25.4;
  var $ = function (id) { return document.getElementById(id); };

  var unitModeSel = $('unit-mode');
  var heightRange = $('bridge-height-range');
  var heightNum = $('bridge-height');
  var heightValue = $('height-value');
  var centerSupportSel = $('center-support');
  var stringSlotsSel = $('string-slots');
  var spreadRow = $('spread-row');
  var spreadNum = $('string-spread');
  var lengthNum = $('bridge-length');
  var baseWidthNum = $('base-width');
  var crestWidthNum = $('crest-width');
  var cornerRadiusNum = $('corner-radius');
  var unitLabels = document.querySelectorAll('[data-unit-label]');

  var downloadBtn = $('download-stl');
  var filenameOut = $('filename');
  var shareBtn = $('bridge-share');
  var resetBtn = $('bridge-reset');
  var shareStatus = $('bridge-share-status');

  var sizeOut = $('size-out');
  var supportOut = $('support-out');
  var crestOut = $('crest-out');
  var beamOut = $('beam-out');

  var preview = window.Preview3D && window.Preview3D.create($('preview'), $('preview-fallback'));
  var lastResult = null;
  var firstRender = true;
  var unitMode = 'in'; // 'in' (Imperial default) | 'mm' (Metric)

  // Authoritative millimeter values so switching units never introduces rounding drift
  var mmState = Object.assign({}, window.BridgeGeometry.DEFAULTS);

  function toDisplay(mm, decimals) {
    return unitMode === 'in' ? (mm / IN).toFixed(decimals) : mm.toFixed(decimals);
  }

  function fromDisplay(val) {
    var n = parseFloat(val);
    if (isNaN(n)) return NaN;
    return unitMode === 'in' ? n * IN : n;
  }

  function configureInputsForUnit() {
    var isIn = unitMode === 'in';
    unitLabels.forEach(function (el) { el.textContent = isIn ? 'in' : 'mm'; });

    heightRange.min = isIn ? '0.24' : '6';
    heightRange.max = isIn ? '0.98' : '25';
    heightRange.step = isIn ? '0.01' : '0.25';

    heightNum.min = isIn ? '0.24' : '6';
    heightNum.max = isIn ? '0.98' : '25';
    heightNum.step = isIn ? '0.01' : '0.1';

    spreadNum.min = isIn ? '0.70' : '18';
    spreadNum.max = isIn ? '1.75' : '44';
    spreadNum.step = isIn ? '0.02' : '0.5';

    lengthNum.min = isIn ? '1.75' : '45';
    lengthNum.max = isIn ? '3.55' : '90';
    lengthNum.step = isIn ? '0.05' : '1';

    baseWidthNum.min = isIn ? '0.20' : '5';
    baseWidthNum.max = isIn ? '0.55' : '14';
    baseWidthNum.step = isIn ? '0.02' : '0.5';

    crestWidthNum.min = isIn ? '0.008' : '0.2';
    crestWidthNum.max = isIn ? '0.100' : '2.5';
    crestWidthNum.step = isIn ? '0.005' : '0.1';

    cornerRadiusNum.min = '0';
    cornerRadiusNum.max = isIn ? '0.20' : '5';
    cornerRadiusNum.step = isIn ? '0.01' : '0.5';

    syncInputsFromMmState();
  }

  function syncInputsFromMmState() {
    var isIn = unitMode === 'in';
    var hDisp = toDisplay(mmState.height, isIn ? 2 : 2);
    heightRange.value = hDisp;
    heightNum.value = hDisp;
    centerSupportSel.value = mmState.supportStyle || '3foot';
    stringSlotsSel.value = mmState.stringSlots;
    spreadNum.value = toDisplay(mmState.stringSpread, isIn ? 2 : 1);
    lengthNum.value = toDisplay(mmState.length, isIn ? 2 : 1);
    baseWidthNum.value = toDisplay(mmState.baseWidth, isIn ? 2 : 1);
    crestWidthNum.value = toDisplay(mmState.crestWidth, isIn ? 3 : 1);
    cornerRadiusNum.value = toDisplay(mmState.cornerRadius, isIn ? 2 : 1);
  }

  function readMmFromInputs() {
    var raw = {
      height: fromDisplay(heightNum.value),
      supportStyle: centerSupportSel.value,
      stringSlots: stringSlotsSel.value,
      stringSpread: fromDisplay(spreadNum.value),
      length: fromDisplay(lengthNum.value),
      baseWidth: fromDisplay(baseWidthNum.value),
      crestWidth: fromDisplay(crestWidthNum.value),
      cornerRadius: fromDisplay(cornerRadiusNum.value)
    };
    mmState = window.BridgeGeometry.normalizeParams(raw);
    return mmState;
  }

  function loadParamsFromUrl() {
    try {
      var sp = new URLSearchParams(window.location.search);
      if (!sp.toString()) return;
      if (sp.get('u') === 'mm' || sp.get('u') === 'in') {
        unitMode = sp.get('u');
        unitModeSel.value = unitMode;
      }
      var raw = {};
      if (sp.has('h')) raw.height = parseFloat(sp.get('h'));
      if (sp.has('style')) raw.supportStyle = sp.get('style');
      else if (sp.has('center')) raw.supportStyle = (sp.get('center') !== '0' && sp.get('center') !== 'false') ? '3foot' : '2foot';
      if (sp.has('slots')) raw.stringSlots = sp.get('slots');
      if (sp.has('spread')) raw.stringSpread = parseFloat(sp.get('spread'));
      if (sp.has('len')) raw.length = parseFloat(sp.get('len'));
      if (sp.has('base')) raw.baseWidth = parseFloat(sp.get('base'));
      if (sp.has('crest')) raw.crestWidth = parseFloat(sp.get('crest'));
      if (sp.has('rad')) raw.cornerRadius = parseFloat(sp.get('rad'));
      mmState = window.BridgeGeometry.normalizeParams(raw);
    } catch (e) {}
  }

  function buildShareUrl(p) {
    var u = new URL(window.location.href);
    u.search = '';
    u.searchParams.set('u', unitMode);
    u.searchParams.set('h', p.height.toFixed(2));
    u.searchParams.set('style', p.supportStyle);
    if (p.stringSlots !== 'none') {
      u.searchParams.set('slots', p.stringSlots);
      u.searchParams.set('spread', p.stringSpread.toFixed(1));
    }
    if (Math.abs(p.length - 65) > 0.05) u.searchParams.set('len', p.length.toFixed(1));
    if (Math.abs(p.baseWidth - 7) > 0.05) u.searchParams.set('base', p.baseWidth.toFixed(1));
    if (Math.abs(p.crestWidth - 0.8) > 0.02) u.searchParams.set('crest', p.crestWidth.toFixed(2));
    if (Math.abs(p.cornerRadius - 2.5) > 0.05) u.searchParams.set('rad', p.cornerRadius.toFixed(1));
    return u.toString();
  }

  function buildFilename(p) {
    var hTag = unitMode === 'in'
      ? `${(p.height / IN).toFixed(2)}in`
      : `${p.height.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}mm`;
    var foot = p.supportStyle;
    var slots = p.stringSlots !== 'none' ? `-${p.stringSlots}str` : '';
    return `cbg-bridge-${hTag}-${foot}${slots}.stl`;
  }

  function update(skipRead) {
    var p = skipRead ? mmState : readMmFromInputs();
    spreadRow.hidden = p.stringSlots === 'none';

    var hIn = (p.height / IN).toFixed(2);
    var hMm = p.height.toFixed(2).replace(/\.00$/, '');
    heightValue.textContent = unitMode === 'in'
      ? `${hIn}″ (${hMm} mm)`
      : `${hMm} mm (${hIn}″)`;

    var res = window.BridgeGeometry.generateBridge(p);
    lastResult = res;

    var m = res.meta;
    if (unitMode === 'in') {
      sizeOut.textContent = `${(m.length / IN).toFixed(2)}″ × ${(m.baseWidth / IN).toFixed(2)}″ × ${(m.height / IN).toFixed(2)}″`;
      crestOut.textContent = `${(m.topLength / IN).toFixed(2)}″ (${(m.crestWidth / IN).toFixed(3)}″ wide)`;
      beamOut.textContent = m.supportStyle === 'solid'
        ? `Solid (${(m.height / IN).toFixed(2)}″ full height)`
        : `${(m.beamThickness / IN).toFixed(2)}″ above arch`;
    } else {
      sizeOut.textContent = `${m.length.toFixed(1)} × ${m.baseWidth.toFixed(1)} × ${m.height.toFixed(2)} mm`;
      crestOut.textContent = `${m.topLength.toFixed(1)} mm (${m.crestWidth.toFixed(1)} mm wide)`;
      beamOut.textContent = m.supportStyle === 'solid'
        ? `Solid (${m.height.toFixed(2)} mm full height)`
        : `${m.beamThickness.toFixed(1)} mm above arch`;
    }
    supportOut.textContent = m.supportStyle === 'solid'
      ? 'Fully solid (no arch)'
      : (m.supportStyle === '3foot' ? '3-Foot (with center support)' : '2-Foot (open arch)');
    filenameOut.textContent = buildFilename(p);

    if (preview) {
      // Exact warm hardwood color used in Fretboard Builder & Body Builder (0-255 RGB)
      preview.setScene([{ tris: res.triangles, color: [208, 170, 112] }], !firstRender);
      firstRender = false;
    }
  }

  unitModeSel.addEventListener('change', function () {
    unitMode = unitModeSel.value === 'mm' ? 'mm' : 'in';
    configureInputsForUnit();
    update(true);
  });

  // Sync slider <-> number input
  heightRange.addEventListener('input', function () {
    heightNum.value = heightRange.value;
    update(false);
  });
  heightNum.addEventListener('input', function () {
    var v = parseFloat(heightNum.value);
    if (!isNaN(v)) {
      var lo = parseFloat(heightRange.min);
      var hi = parseFloat(heightRange.max);
      heightRange.value = String(Math.min(hi, Math.max(lo, v)));
    }
    update(false);
  });

  [centerSupportSel, stringSlotsSel, spreadNum, lengthNum, baseWidthNum, crestWidthNum, cornerRadiusNum].forEach(function (el) {
    el.addEventListener('input', function () { update(false); });
    el.addEventListener('change', function () { update(false); });
  });

  downloadBtn.addEventListener('click', function () {
    if (!lastResult) update(true);
    var blob = window.STLExport.trianglesToSTL(lastResult.triangles);
    var fname = buildFilename(lastResult.params);
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  shareBtn.addEventListener('click', async function () {
    var p = mmState;
    var shareUrl = buildShareUrl(p);
    try {
      await navigator.clipboard.writeText(shareUrl);
      shareStatus.textContent = 'Design link copied to clipboard!';
    } catch (e) {
      shareStatus.textContent = shareUrl;
    }
    setTimeout(function () { shareStatus.textContent = ''; }, 3000);
  });

  resetBtn.addEventListener('click', function () {
    mmState = Object.assign({}, window.BridgeGeometry.DEFAULTS);
    configureInputsForUnit();
    update(true);
  });

  loadParamsFromUrl();
  configureInputsForUnit();
  update(true);
})();
