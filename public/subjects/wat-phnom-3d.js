/* ============================================================================
 * CANONICAL WAT PHNOM — THE BIRTH OF PHNOM PENH 3D MODEL (wat-phnom-v1)
 * Lightweight, InstancedMesh-batched Three.js r128 UMD module (zero CDNs).
 * Shared across:
 *   - public/subjects/wat-phnom-3d.html (standalone interactive exhibit)
 *   - public/subjects/phnom-penh-3d.html (Chaktomuk 3D city explorer)
 *   - public/subjects/khmer-time-archive.html (Era 04 Middle Period diorama)
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    var api = factory();
    root.CMCWatPhnom = api;
    root.WAT_PHNOM_HOTSPOTS = api.HOTSPOTS;
    root.createWatPhnomMonument = api.createWatPhnomMonument;
    root.updateWatPhnomAnimation = api.updateWatPhnomAnimation;
    root.setWatPhnomHover = api.setWatPhnomHover;
    root.setWatPhnomArchiveMode = api.setWatPhnomArchiveMode;
    root.setWatPhnomHotspotsVisible = api.setWatPhnomHotspotsVisible;
    root.getWatPhnomCameraTarget = api.getWatPhnomCameraTarget;
  }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var DESIGN_VERSION = 'wat-phnom-v1';
  var HILL_SUMMIT_Y = 14.0;
  var HILL_BASE_RADIUS = 34.5;
  var DEFAULT_NORM_SCALE = 0.032; // At scale 1.0 -> base radius ~1.10 (fits Phnom Penh city map!)

  var HOTSPOTS = [
    {
      id: 'the-hill',
      title: 'The Sacred Hill',
      pos: [13.2, 9.6, 15.8],
      text: 'Rising ~27 meters above the Chaktomuk river plain, this wooded mound is encircled by laterite retaining terraces and dense tropical canopy.'
    },
    {
      id: 'stairway',
      title: 'Grand Naga Stairway',
      pos: [2.4, 6.6, 24.0],
      text: 'Facing east toward the rising sun, stone flights flanked by Khmer Singha lions and seven-headed Naga balustrades lead pilgrims upward.'
    },
    {
      id: 'lady-penh',
      title: 'Daun Penh (1372 CE)',
      pos: [-5.8, 16.6, 4.8],
      text: 'Royal chronicles recount that Lady Penh rescued four bronze Buddha statues inside a hollow koki tree and raised this sanctuary hill to enshrine them.'
    },
    {
      id: 'temple',
      title: 'Preah Vihear (1926)',
      pos: [3.6, 20.2, 5.0],
      text: 'Crowning the eastern summit, the Preah Vihear (rebuilt 1926) features a three-tiered concave Khmer gable roof, gilded chofah finials, and central ridge spire.'
    },
    {
      id: 'phnom-penh',
      title: 'Ponhea Yat Stupa',
      pos: [-2.6, 21.0, -7.8],
      text: 'In the 15th century King Ponhea Yat moved the capital to Chaktomuk; his great bell-shaped chedei stupa stands behind the Vihear, giving Phnom Penh its name.'
    }
  ];

  // Deterministic PRNG for consistent procedural textures & foliage placement
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Exact elevation of Wat Phnom's hill at raw model coordinates (x, z).
   * Oval summit plateau centered at (0, -2.0) holds both the Vihear (+1.8) and Stupa (-7.8).
   */
  function getHillHeight(x, z) {
    var dz = (z + 2.0) / 1.14;
    var d = Math.hypot(x, dz);
    if (d <= 10.6) return HILL_SUMMIT_Y;
    if (d >= HILL_BASE_RADIUS) return 0.0;

    var t = (d - 10.6) / (HILL_BASE_RADIUS - 10.6);
    var h = HILL_SUMMIT_Y * Math.pow(Math.cos(t * Math.PI * 0.5), 1.38);

    var inStairCut = Math.abs(x) < 4.4 && z > 8.2;
    if (!inStairCut) {
      var angle = Math.atan2(z, x);
      h += Math.sin(angle * 5 + d * 0.25) * 0.20 * Math.sin(t * Math.PI);
    } else {
      h *= 0.90;
    }
    return Math.max(0, h);
  }

  // ---- Lightweight Cached Procedural Textures (256x256 stone/tiles, 64x64 glow) ----
  var cachedTextures = null;
  var cachedGlowMap = {};

  function getThree() {
    var g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
    return g.THREE || null;
  }

  function makeCanvas(w, h) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    var c = document.createElement('canvas');
    if (!c || typeof c.getContext !== 'function') return null;
    c.width = w;
    c.height = h;
    return c;
  }

  function createGlowSpriteTexture(innerRGBA, midRGBA) {
    var THREE = getThree();
    if (!THREE) return null;
    var key = (innerRGBA || '') + '|' + (midRGBA || '');
    if (cachedGlowMap[key]) return cachedGlowMap[key];
    var canvas = makeCanvas(64, 64);
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, innerRGBA || 'rgba(255, 236, 180, 1)');
    grad.addColorStop(0.4, midRGBA || 'rgba(235, 150, 55, 0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(canvas);
    cachedGlowMap[key] = tex;
    return tex;
  }

  function buildStoneTex(THREE, baseHex, contrast, seed, repeat) {
    var canvas = makeCanvas(256, 256);
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var rng = makeRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    var rows = 10;
    var rH = 256 / rows;
    var cols = 5;
    var cW = 256 / cols;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (cW * 0.5);
      for (var c = -1; c <= cols; c++) {
        var delta = (rng() - 0.5) * contrast;
        ctx.fillStyle = delta > 0
          ? 'rgba(255, 240, 215, ' + (Math.abs(delta) / 255).toFixed(3) + ')'
          : 'rgba(20, 16, 14, ' + (Math.abs(delta) / 200).toFixed(3) + ')';
        ctx.fillRect(c * cW + off + 1, r * rH + 1, cW - 2, rH - 2);
      }
      ctx.fillStyle = 'rgba(18, 14, 12, 0.26)';
      ctx.fillRect(0, r * rH, 256, 1.5);
    }

    // Compact moss & weathering grain (700 fills instead of 2,400)
    for (var i = 0; i < 700; i++) {
      ctx.fillStyle = rng() > 0.65 ? 'rgba(42, 68, 40, 0.09)' : 'rgba(25, 18, 14, 0.08)';
      ctx.fillRect(rng() * 256, rng() * 256, 2.5, 2.5);
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat || 3, repeat || 3);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildRoofTileTex(THREE) {
    var canvas = makeCanvas(256, 256);
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#7D1E22';
    ctx.fillRect(0, 0, 256, 256);
    var rows = 12;
    var cols = 12;
    var w = 256 / cols;
    var h = 256 / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * w + (r % 2) * (w * 0.5);
        var y = r * h;
        ctx.fillStyle = (r + c) % 4 === 0 ? '#9C2D2E' : '#721A1E';
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = 'rgba(232, 180, 82, 0.22)';
        ctx.fillRect(x, y + h - 2, w, 1.5);
      }
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 3);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildGroundTex(THREE) {
    var canvas = makeCanvas(256, 256);
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var rng = makeRng(137201);
    ctx.fillStyle = '#1D3522';
    ctx.fillRect(0, 0, 256, 256);
    // 900 crisp fills instead of 9,000 arc() calls on 512x512!
    for (var i = 0; i < 900; i++) {
      var pick = rng();
      ctx.fillStyle = pick < 0.45
        ? 'rgba(42, 78, 44, 0.28)'
        : (pick < 0.8 ? 'rgba(18, 38, 22, 0.30)' : 'rgba(78, 60, 38, 0.18)');
      var sz = 3 + rng() * 6;
      ctx.fillRect(rng() * 256, rng() * 256, sz, sz);
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function getSharedTextures(THREE) {
    if (cachedTextures) return cachedTextures;
    var stone = buildStoneTex(THREE, '#655D54', 24, 137211, 3);
    var laterite = buildStoneTex(THREE, '#743B31', 28, 137222, 3);
    var cream = buildStoneTex(THREE, '#E4D8C4', 14, 137233, 2);
    var roof = buildRoofTileTex(THREE);
    var ground = buildGroundTex(THREE);
    var glow = createGlowSpriteTexture('rgba(255, 236, 180, 1)', 'rgba(235, 150, 55, 0.36)');
    cachedTextures = { stone: stone, laterite: laterite, cream: cream, roof: roof, ground: ground, glow: glow };
    return cachedTextures;
  }

  // ---- Polar Circular Hill Mesh (clean round footprint, ~792 tris!) ----
  function createPolarHillGeometry(THREE, radialSegs, ringSegs) {
    var verts = [];
    var uvs = [];
    var indices = [];

    // Center vertex at oval summit center (0, -2.0)
    verts.push(0, getHillHeight(0, -2.0), -2.0);
    uvs.push(0.5, 0.5);

    for (var r = 1; r <= ringSegs; r++) {
      var frac = r / ringSegs;
      var rad = frac * HILL_BASE_RADIUS;
      for (var s = 0; s < radialSegs; s++) {
        var ang = (s / radialSegs) * Math.PI * 2;
        var x = Math.sin(ang) * rad;
        var z = Math.cos(ang) * rad;
        var y = r === ringSegs ? 0.0 : getHillHeight(x, z);
        verts.push(x, y, z);
        uvs.push(x / (HILL_BASE_RADIUS * 2) + 0.5, z / (HILL_BASE_RADIUS * 2) + 0.5);
      }
    }

    // Center fan
    for (var s0 = 0; s0 < radialSegs; s0++) {
      var next0 = (s0 + 1) % radialSegs;
      indices.push(0, 1 + s0, 1 + next0);
    }
    // Concentric rings
    for (var r1 = 1; r1 < ringSegs; r1++) {
      var rowA = 1 + (r1 - 1) * radialSegs;
      var rowB = 1 + r1 * radialSegs;
      for (var s1 = 0; s1 < radialSegs; s1++) {
        var n1 = (s1 + 1) % radialSegs;
        indices.push(rowA + s1, rowB + s1, rowB + n1);
        indices.push(rowA + s1, rowB + n1, rowA + n1);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createNagaHoodGeo(THREE) {
    var shape = new THREE.Shape();
    shape.moveTo(-0.22, 0);
    shape.lineTo(-0.18, 0.65);
    shape.quadraticCurveTo(-0.68, 1.05, -0.58, 1.62);
    shape.quadraticCurveTo(-0.42, 2.02, -0.22, 2.12);
    shape.quadraticCurveTo(0, 2.48, 0.22, 2.12);
    shape.quadraticCurveTo(0.42, 2.02, 0.58, 1.62);
    shape.quadraticCurveTo(0.68, 1.05, 0.18, 0.65);
    shape.lineTo(0.22, 0);
    shape.closePath();

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.26,
      bevelEnabled: false,
      curveSegments: 5
    });
    geo.translate(0, 0, -0.13);
    return geo;
  }

  /**
   * Builds a sweeping concave Cambodian gable roof tier with gilded bargeboards,
   * crimson pediment tympanums, eave Naga curls, and upturned Chofah finials.
   */
  function buildKhmerRoofTier(THREE, mats, width, length, height, curveDip, castShadow) {
    var group = new THREE.Group();
    var hw = width * 0.5;

    var roofShape = new THREE.Shape();
    roofShape.moveTo(-hw, 0);
    roofShape.quadraticCurveTo(-hw * 0.48, height * (0.42 - curveDip * 0.3), 0, height);
    roofShape.quadraticCurveTo(hw * 0.48, height * (0.42 - curveDip * 0.3), hw, 0);
    roofShape.lineTo(hw * 0.88, -0.14);
    roofShape.lineTo(-hw * 0.88, -0.14);
    roofShape.closePath();

    var rGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: length,
      bevelEnabled: false,
      curveSegments: 6
    });
    rGeo.translate(0, 0, -length * 0.5);

    // Subtle upward saddle curve at ridge ends
    var pos = rGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var z = pos.getZ(i);
      var y = pos.getY(i);
      var zNorm = Math.abs(z) / (length * 0.5);
      pos.setY(i, y + Math.pow(zNorm, 2.4) * 0.26);
    }
    rGeo.computeVertexNormals();

    var roofMesh = new THREE.Mesh(rGeo, mats.roofTile);
    roofMesh.castShadow = !!castShadow;
    roofMesh.receiveShadow = !!castShadow;
    group.add(roofMesh);

    var ridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, length + 0.25), mats.khmerGold);
    ridge.position.y = height + 0.08;
    group.add(ridge);

    var dummy = new THREE.Object3D();
    var tympGeo = new THREE.ConeGeometry(hw * 0.66, height * 0.80, 3);
    tympGeo.scale(1, 1, 0.12);
    var tympInst = new THREE.InstancedMesh(tympGeo, mats.khmerRedWood, 2);

    var boardLen = Math.hypot(hw, height);
    var boardInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, boardLen + 0.2, 0.22), mats.khmerGold, 4);
    var eaveInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.60, 5), mats.khmerGold, 4);
    var chofahInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 1.32, 5), mats.khmerGold, 2);

    var bi = 0;
    [-1, 1].forEach(function (zDir, zi) {
      var zFace = zDir * (length * 0.5);
      dummy.position.set(0, height * 0.44, zFace - zDir * 0.08);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tympInst.setMatrixAt(zi, dummy.matrix);

      dummy.position.set(0, height + 0.72, zFace + zDir * 0.18);
      dummy.rotation.set(zDir * 0.26, 0, 0);
      dummy.updateMatrix();
      chofahInst.setMatrixAt(zi, dummy.matrix);

      [-1, 1].forEach(function (xSide) {
        dummy.position.set(xSide * hw * 0.48, height * 0.52, zFace + zDir * 0.04);
        dummy.rotation.set(0, 0, xSide * Math.atan2(hw, height));
        dummy.updateMatrix();
        boardInst.setMatrixAt(bi, dummy.matrix);

        dummy.position.set(xSide * (hw + 0.08), 0.24, zFace + zDir * 0.05);
        dummy.rotation.set(0, 0, -xSide * 0.45);
        dummy.updateMatrix();
        eaveInst.setMatrixAt(bi, dummy.matrix);
        bi++;
      });
    });

    tympInst.instanceMatrix.needsUpdate = true;
    boardInst.instanceMatrix.needsUpdate = true;
    eaveInst.instanceMatrix.needsUpdate = true;
    chofahInst.instanceMatrix.needsUpdate = true;
    group.add(tympInst, boardInst, eaveInst, chofahInst);
    return group;
  }

  function createMaterials(THREE, tex, opts) {
    return {
      hillTerrain: new THREE.MeshStandardMaterial({
        map: tex.ground || null,
        color: 0xffffff,
        roughness: 0.94,
        metalness: 0.0
      }),
      stoneGrey: new THREE.MeshStandardMaterial({
        map: tex.stone || null,
        color: 0x92877C,
        roughness: 0.78,
        metalness: 0.05
      }),
      stoneDark: new THREE.MeshStandardMaterial({
        map: tex.stone || null,
        color: 0x5A524B,
        roughness: 0.82,
        metalness: 0.06
      }),
      laterite: new THREE.MeshStandardMaterial({
        map: tex.laterite || null,
        color: 0x94483C,
        roughness: 0.80,
        metalness: 0.05
      }),
      vihearWall: new THREE.MeshStandardMaterial({
        map: tex.cream || null,
        color: 0xEDE1CE,
        roughness: 0.66,
        metalness: 0.04
      }),
      stupaStone: new THREE.MeshStandardMaterial({
        map: tex.cream || null,
        color: 0xD2C5B1,
        roughness: 0.72,
        metalness: 0.06
      }),
      khmerRedWood: new THREE.MeshStandardMaterial({
        color: 0x841E24,
        roughness: 0.52,
        metalness: 0.12
      }),
      roofTile: new THREE.MeshStandardMaterial({
        map: tex.roof || null,
        color: 0xffffff,
        roughness: 0.46,
        metalness: 0.16
      }),
      khmerGold: new THREE.MeshStandardMaterial({
        color: 0xDCB046,
        roughness: 0.34,
        metalness: 0.68
      }),
      nagaStone: new THREE.MeshStandardMaterial({
        map: tex.stone || null,
        color: 0xB2A591,
        roughness: 0.66,
        metalness: 0.10
      }),
      trunkBark: new THREE.MeshStandardMaterial({
        color: 0x3E2F24,
        roughness: 0.92
      }),
      canopyDeep: new THREE.MeshStandardMaterial({
        color: 0x1F3E27,
        roughness: 0.88
      }),
      canopyWarm: new THREE.MeshStandardMaterial({
        color: 0x2F5430,
        roughness: 0.86
      }),
      windowGlow: new THREE.MeshBasicMaterial({ color: 0xFFB85C }),
      lanternHalo: new THREE.SpriteMaterial({
        map: tex.glow || null,
        color: 0xFFAE42,
        transparent: true,
        opacity: opts.night ? 0.86 : 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }),
      shrineGlow: new THREE.SpriteMaterial({
        map: tex.glow || null,
        color: 0xFFAE42,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }),
      cyan: new THREE.LineBasicMaterial({
        color: 0x38D5D8,
        transparent: true,
        opacity: 0.0
      })
    };
  }

  function buildCloseDetail(THREE, mats, opts) {
    var root = new THREE.Group();
    root.name = 'WatPhnomClose';
    var shadows = !!opts.shadows;
    var dummy = new THREE.Object3D();

    // 1. Sacred Hill (polar circular mesh, 36x11 = 792 tris!)
    var hillMesh = new THREE.Mesh(createPolarHillGeometry(THREE, 36, 11), mats.hillTerrain);
    hillMesh.name = 'SacredHillTerrain';
    hillMesh.receiveShadow = shadows;
    hillMesh.castShadow = shadows;
    root.add(hillMesh);

    if (opts.includePromenade) {
      var promenade = new THREE.Mesh(new THREE.CylinderGeometry(39.2, 39.6, 0.36, 40), mats.stoneDark);
      promenade.position.y = 0.18;
      promenade.receiveShadow = shadows;
      root.add(promenade);
    }

    var baseCurb = new THREE.Mesh(new THREE.CylinderGeometry(34.6, 35.1, 0.85, 36), mats.laterite);
    baseCurb.position.y = 0.42;
    baseCurb.receiveShadow = shadows;
    root.add(baseCurb);

    // 2. Mid-slope laterite retaining terrace rings (1 InstancedMesh)
    var retainBlocks = [];
    [
      { rX: 24.8, rZ: 28.0, h: 0.95, segs: 40 },
      { rX: 17.4, rZ: 20.2, h: 1.05, segs: 34 }
    ].forEach(function (ring) {
      for (var s = 0; s < ring.segs; s++) {
        var a = (s / ring.segs) * Math.PI * 2;
        var px = Math.sin(a) * ring.rX;
        var pz = Math.cos(a) * ring.rZ - 2.0;
        if (pz > 6 && Math.abs(px) < 4.5) continue;
        retainBlocks.push({ x: px, y: getHillHeight(px, pz) - 0.15, z: pz, a: a, h: ring.h });
      }
    });
    var retainInst = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1.0, 0.9), mats.laterite, retainBlocks.length);
    retainBlocks.forEach(function (b, idx) {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.a, 0);
      dummy.scale.set(1, b.h, 1);
      dummy.updateMatrix();
      retainInst.setMatrixAt(idx, dummy.matrix);
    });
    retainInst.instanceMatrix.needsUpdate = true;
    root.add(retainInst);

    // 3. Summit oval paved terrace & batched balustrade posts/rails
    var summitShape = new THREE.Shape();
    var sPts = 28;
    for (var si = 0; si <= sPts; si++) {
      var sa = (si / sPts) * Math.PI * 2;
      var sx = Math.cos(sa) * 10.7;
      var sz = Math.sin(sa) * 12.2 - 2.0;
      if (si === 0) summitShape.moveTo(sx, sz);
      else summitShape.lineTo(sx, sz);
    }
    var summitGeo = new THREE.ExtrudeGeometry(summitShape, { depth: 0.48, bevelEnabled: false });
    summitGeo.rotateX(Math.PI / 2);
    var summitTerrace = new THREE.Mesh(summitGeo, mats.stoneGrey);
    summitTerrace.position.y = HILL_SUMMIT_Y + 0.38;
    summitTerrace.receiveShadow = shadows;
    root.add(summitTerrace);

    var postList = [];
    for (var pi = 0; pi < 36; pi++) {
      var pa = (pi / 36) * Math.PI * 2;
      var bx = Math.sin(pa) * 10.3;
      var bz = Math.cos(pa) * 11.8 - 2.0;
      if (bz > 8.2 && Math.abs(bx) < 2.8) continue;
      postList.push({ x: bx, z: bz, a: pa });
    }
    var postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), mats.stoneGrey, postList.length);
    var railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.18, 0.22), mats.nagaStone, postList.length);
    postList.forEach(function (p, idx) {
      dummy.position.set(p.x, HILL_SUMMIT_Y + 0.85, p.z);
      dummy.rotation.set(0, p.a, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, HILL_SUMMIT_Y + 1.22, p.z);
      dummy.rotation.set(0, p.a + Math.PI / 2, 0);
      dummy.updateMatrix();
      railInst.setMatrixAt(idx, dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    railInst.instanceMatrix.needsUpdate = true;
    root.add(postInst, railInst);

    // 4. Grand Eastern Naga Stairway (+Z ceremonial approach)
    var stairGroup = new THREE.Group();
    stairGroup.name = 'GrandNagaStairway';
    root.add(stairGroup);

    var apron = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.38, 6.2), mats.stoneGrey);
    apron.position.set(0, 0.19, 35.8);
    apron.receiveShadow = shadows;
    stairGroup.add(apron);

    var totalSteps = 32;
    var zStart = 34.2;
    var zEnd = 10.2;
    var greySteps = [];
    var latSteps = [];
    var cheeks = [];
    for (var st = 0; st < totalSteps; st++) {
      var u = st / (totalSteps - 1);
      var stz = zStart + (zEnd - zStart) * u;
      var sty = 0.35 + u * (HILL_SUMMIT_Y - 0.05) + Math.sin(u * Math.PI * 2) * 0.12;
      var stW = 5.4 + (4.2 - 5.4) * u;
      (st % 6 === 0 ? latSteps : greySteps).push({ y: sty, z: stz, w: stW });
      if (st % 2 === 0) {
        [-1, 1].forEach(function (side) {
          var xWall = side * (stW * 0.5 + 0.34);
          var wallH = Math.max(1.2, sty - getHillHeight(xWall, stz) + 1.15);
          cheeks.push({ x: xWall, y: sty - wallH * 0.5 + 0.85, z: stz, h: wallH });
        });
      }
    }
    var greyStepInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.46, 0.92), mats.stoneGrey, greySteps.length);
    greySteps.forEach(function (s, idx) {
      dummy.position.set(0, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s.w, 1, 1);
      dummy.updateMatrix();
      greyStepInst.setMatrixAt(idx, dummy.matrix);
    });
    greyStepInst.instanceMatrix.needsUpdate = true;

    var latStepInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.46, 0.92), mats.laterite, latSteps.length);
    latSteps.forEach(function (s, idx) {
      dummy.position.set(0, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s.w, 1, 1);
      dummy.updateMatrix();
      latStepInst.setMatrixAt(idx, dummy.matrix);
    });
    latStepInst.instanceMatrix.needsUpdate = true;

    var cheekInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 1, 1.55), mats.stoneDark, cheeks.length);
    cheeks.forEach(function (c, idx) {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, c.h, 1);
      dummy.updateMatrix();
      cheekInst.setMatrixAt(idx, dummy.matrix);
    });
    cheekInst.instanceMatrix.needsUpdate = true;
    stairGroup.add(greyStepInst, latStepInst, cheekInst);

    // Sweeping undulating Naga balustrades & 4 sculpted 7-headed hoods
    var nagaHoodInst = new THREE.InstancedMesh(createNagaHoodGeo(THREE), mats.nagaStone, 4);
    nagaHoodInst.name = 'GuardianNagasStairway';
    var nhi = 0;

    var singhaPedInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.65, 1.25), mats.laterite, 2);
    var singhaBodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.85, 0.82), mats.nagaStone, 2);
    var singhaHeadInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.38, 0), mats.nagaStone, 2);
    var singhaCrownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.38, 5), mats.khmerGold, 2);

    [-1, 1].forEach(function (side, sIdx) {
      var curvePts = [];
      for (var k = 0; k <= 12; k++) {
        var ku = k / 12;
        var cz = (zStart + 0.4) + ((zEnd - 0.2) - (zStart + 0.4)) * ku;
        var cx = side * (3.05 + (2.45 - 3.05) * ku);
        var cy = 1.15 + ku * (HILL_SUMMIT_Y - 0.05) + Math.sin(ku * Math.PI * 6) * 0.08;
        curvePts.push(new THREE.Vector3(cx, cy, cz));
      }
      var bodyTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 24, 0.24, 6, false),
        mats.nagaStone
      );
      stairGroup.add(bodyTube);

      var spinePts = curvePts.map(function (p) { return new THREE.Vector3(p.x, p.y + 0.22, p.z); });
      var spineTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 20, 0.06, 5, false),
        mats.khmerGold
      );
      stairGroup.add(spineTube);

      // Lower 7-headed hood
      dummy.position.set(side * 3.08, 0.85, zStart + 0.72);
      dummy.rotation.set(0, side * 0.14, 0);
      dummy.scale.setScalar(1.28);
      dummy.updateMatrix();
      nagaHoodInst.setMatrixAt(nhi++, dummy.matrix);

      // Upper 7-headed hood at summit gateway
      dummy.position.set(side * 2.45, HILL_SUMMIT_Y + 0.75, zEnd - 0.1);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.88);
      dummy.updateMatrix();
      nagaHoodInst.setMatrixAt(nhi++, dummy.matrix);

      // Guardian Singha Lion
      var sx = side * 4.35;
      var sz = zStart + 1.8;
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, -side * 0.12, 0);
      dummy.position.set(sx, 0.68, sz); dummy.updateMatrix(); singhaPedInst.setMatrixAt(sIdx, dummy.matrix);
      dummy.position.set(sx, 1.38, sz - 0.05); dummy.rotation.x = -0.2; dummy.updateMatrix(); singhaBodyInst.setMatrixAt(sIdx, dummy.matrix);
      dummy.position.set(sx, 2.02, sz + 0.2); dummy.rotation.x = 0; dummy.updateMatrix(); singhaHeadInst.setMatrixAt(sIdx, dummy.matrix);
      dummy.position.set(sx, 2.38, sz + 0.18); dummy.updateMatrix(); singhaCrownInst.setMatrixAt(sIdx, dummy.matrix);
    });
    nagaHoodInst.instanceMatrix.needsUpdate = true;
    singhaPedInst.instanceMatrix.needsUpdate = true;
    singhaBodyInst.instanceMatrix.needsUpdate = true;
    singhaHeadInst.instanceMatrix.needsUpdate = true;
    singhaCrownInst.instanceMatrix.needsUpdate = true;
    stairGroup.add(nagaHoodInst, singhaPedInst, singhaBodyInst, singhaHeadInst, singhaCrownInst);

    // 5. Summit Temple Complex (Preah Vihear + Ponhea Yat Stupa + Daun Penh Shrine)
    var templeComplex = new THREE.Group();
    templeComplex.position.y = HILL_SUMMIT_Y + 0.38;
    root.add(templeComplex);

    // --- 5A. Preah Vihear (rebuilt 1926) ---
    var vihearGroup = new THREE.Group();
    vihearGroup.name = 'PreahVihearSanctuary';
    vihearGroup.position.set(0, 0, 1.8);
    templeComplex.add(vihearGroup);

    var vBase1 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.75, 13.6), mats.laterite);
    vBase1.position.y = 0.375;
    vBase1.castShadow = shadows;
    vBase1.receiveShadow = shadows;
    vihearGroup.add(vBase1);

    var vBase2 = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.65, 12.8), mats.stoneGrey);
    vBase2.position.y = 1.05;
    vBase2.receiveShadow = shadows;
    vihearGroup.add(vBase2);

    var sanctumH = 4.55;
    var sanctumWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, sanctumH, 9.8), mats.vihearWall);
    sanctumWall.position.y = 1.38 + sanctumH * 0.5;
    sanctumWall.castShadow = shadows;
    sanctumWall.receiveShadow = shadows;
    vihearGroup.add(sanctumWall);

    // Peristyle Colonnade (batched)
    var colPositions = [];
    for (var zc = -5.6; zc <= 5.61; zc += 2.24) {
      colPositions.push([-3.45, zc], [3.45, zc]);
    }
    colPositions.push([-1.25, 5.6], [1.25, 5.6], [-1.25, -5.6], [1.25, -5.6]);
    var colInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, sanctumH + 0.15, 0.36), mats.vihearWall, colPositions.length);
    var capInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.28, 0.52), mats.khmerGold, colPositions.length);
    colPositions.forEach(function (cp, idx) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(cp[0], 1.38 + sanctumH * 0.5, cp[1]);
      dummy.updateMatrix();
      colInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(cp[0], 1.38 + sanctumH, cp[1]);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);
    });
    colInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    vihearGroup.add(colInst, capInst);

    // Ornate East & West Portals + Flank Windows (batched)
    var portalFrameInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.85, 3.35, 0.24), mats.khmerRedWood, 2);
    var portalGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 2.75, 0.08), mats.windowGlow, 2);
    var portalCrownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 1.05, 4), mats.khmerGold, 2);
    [-1, 1].forEach(function (zSide, idx) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(0, 3.05, zSide * 4.92); dummy.updateMatrix(); portalFrameInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(0, 2.98, zSide * 5.04); dummy.updateMatrix(); portalGlowInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(0, 5.15, zSide * 4.98);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.scale.set(1.1, 1, 0.24);
      dummy.updateMatrix();
      portalCrownInst.setMatrixAt(idx, dummy.matrix);
    });
    portalFrameInst.instanceMatrix.needsUpdate = true;
    portalGlowInst.instanceMatrix.needsUpdate = true;
    portalCrownInst.instanceMatrix.needsUpdate = true;
    vihearGroup.add(portalFrameInst, portalGlowInst, portalCrownInst);

    var winFrameInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 2.25, 1.05), mats.khmerRedWood, 8);
    var winTrimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.35, 1.22), mats.khmerGold, 8);
    var wi = 0;
    [-3.2, -1.1, 1.1, 3.2].forEach(function (wz) {
      [-1, 1].forEach(function (xSide) {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(xSide * 2.76, 3.4, wz); dummy.updateMatrix(); winFrameInst.setMatrixAt(wi, dummy.matrix);
        dummy.position.set(xSide * 2.77, 4.65, wz); dummy.updateMatrix(); winTrimInst.setMatrixAt(wi, dummy.matrix);
        wi++;
      });
    });
    winFrameInst.instanceMatrix.needsUpdate = true;
    winTrimInst.instanceMatrix.needsUpdate = true;
    vihearGroup.add(winFrameInst, winTrimInst);

    // Three Cascading Khmer Roof Tiers
    var roofTier1 = buildKhmerRoofTier(THREE, mats, 8.6, 13.4, 2.25, 0.35, shadows);
    roofTier1.position.y = 5.95;
    vihearGroup.add(roofTier1);

    var roofTier2 = buildKhmerRoofTier(THREE, mats, 6.6, 10.8, 2.15, 0.32, shadows);
    roofTier2.position.y = 7.35;
    vihearGroup.add(roofTier2);

    var roofTier3 = buildKhmerRoofTier(THREE, mats, 4.8, 8.4, 2.05, 0.28, false);
    roofTier3.position.y = 8.75;
    vihearGroup.add(roofTier3);

    // Central Golden Roof-Ridge Spire
    var ridgePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.58, 0),
      new THREE.Vector2(0.42, 0.7),
      new THREE.Vector2(0.28, 1.5),
      new THREE.Vector2(0.14, 2.4),
      new THREE.Vector2(0.03, 3.35),
      new THREE.Vector2(0, 3.4)
    ];
    var centralSpire = new THREE.Mesh(new THREE.LatheGeometry(ridgePts, 10), mats.khmerGold);
    centralSpire.name = 'VihearRidgeSpire';
    centralSpire.position.y = 10.65;
    vihearGroup.add(centralSpire);

    // --- 5B. Great Western Stupa (Chedei of King Ponhea Yat) ---
    var stupaGroup = new THREE.Group();
    stupaGroup.name = 'PonheaYatStupa';
    stupaGroup.position.set(0, 0, -7.8);
    templeComplex.add(stupaGroup);

    var sb1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.75, 5.8), mats.laterite);
    sb1.position.y = 0.375;
    sb1.receiveShadow = shadows;
    var sb2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.75, 4.8), mats.stupaStone);
    sb2.position.y = 1.125;
    var sb3 = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.65, 3.9), mats.stupaStone);
    sb3.position.y = 1.825;
    stupaGroup.add(sb1, sb2, sb3);

    var chedeiPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.88, 0.0),
      new THREE.Vector2(1.75, 0.45),
      new THREE.Vector2(1.52, 0.95),
      new THREE.Vector2(1.68, 1.65),
      new THREE.Vector2(1.48, 2.55),
      new THREE.Vector2(1.05, 3.45),
      new THREE.Vector2(0.68, 4.05),
      new THREE.Vector2(0.82, 4.45),
      new THREE.Vector2(0.58, 4.95),
      new THREE.Vector2(0.45, 6.20),
      new THREE.Vector2(0.28, 7.65),
      new THREE.Vector2(0.14, 9.05),
      new THREE.Vector2(0.03, 10.25),
      new THREE.Vector2(0.0, 10.30)
    ];
    var chedeiLathe = new THREE.Mesh(new THREE.LatheGeometry(chedeiPts, 16), mats.stupaStone);
    chedeiLathe.position.y = 2.15;
    chedeiLathe.castShadow = shadows;
    chedeiLathe.receiveShadow = shadows;
    stupaGroup.add(chedeiLathe);

    var stupaTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 8), mats.khmerGold);
    stupaTip.position.y = 12.1;
    stupaTip.castShadow = shadows;
    stupaGroup.add(stupaTip);

    // --- 5C. Shrine of Daun Penh (Lady Penh Pavilion) ---
    var shrineGroup = new THREE.Group();
    shrineGroup.name = 'DaunPenhShrine';
    shrineGroup.position.set(-5.8, 0, 4.6);
    shrineGroup.rotation.y = 0.35;
    templeComplex.add(shrineGroup);

    var shrineBase = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.55, 3.1), mats.laterite);
    shrineBase.position.y = 0.275;
    shrineBase.castShadow = shadows;
    shrineGroup.add(shrineBase);

    var sPostInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 2.35, 6), mats.khmerRedWood, 4);
    [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(function (pp, idx) {
      dummy.position.set(pp[0], 1.72, pp[1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sPostInst.setMatrixAt(idx, dummy.matrix);
    });
    sPostInst.instanceMatrix.needsUpdate = true;
    shrineGroup.add(sPostInst);

    var shrineRoof1 = buildKhmerRoofTier(THREE, mats, 3.4, 3.5, 1.15, 0.28, false);
    shrineRoof1.position.y = 2.85;
    var shrineRoof2 = buildKhmerRoofTier(THREE, mats, 2.3, 2.5, 0.95, 0.25, false);
    shrineRoof2.position.y = 3.65;
    shrineGroup.add(shrineRoof1, shrineRoof2);

    var shrineAltar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.9), mats.stoneDark);
    shrineAltar.position.y = 0.95;
    var penhStatue = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 6), mats.khmerGold);
    penhStatue.position.y = 1.82;
    shrineGroup.add(shrineAltar, penhStatue);

    var shrineGlowSprite = new THREE.Sprite(mats.shrineGlow);
    shrineGlowSprite.scale.set(2.8, 2.8, 1);
    shrineGlowSprite.position.set(0, 1.75, 0.35);
    shrineGroup.add(shrineGlowSprite);

    var shrineLight = null;
    if (opts.shrineLight) {
      shrineLight = new THREE.PointLight(0xFF9F38, 1.9, 14, 1.6);
      shrineLight.position.set(0, 1.95, 0.55);
      shrineGroup.add(shrineLight);
    }

    // 6. Batched Tropical Forest Canopy (3 InstancedMeshes instead of 480 meshes!)
    var treeSpots = [
      [6.2, 32.0, 1.24], [-6.4, 31.4, 1.20],
      [5.5, 25.0, 1.16], [-5.6, 24.4, 1.14],
      [6.8, 18.4, 1.12], [-6.5, 17.8, 1.15],
      [9.5, 28.0, 1.30], [-9.8, 27.2, 1.26]
    ].map(function (t) { return { x: t[0], z: t[1], scale: t[2] }; });

    for (var ringIdx = 0; ringIdx < 3; ringIdx++) {
      var rCount = ringIdx === 0 ? 12 : (ringIdx === 1 ? 16 : 20);
      var rBase = ringIdx === 0 ? 15.8 : (ringIdx === 1 ? 23.2 : 31.2);
      for (var ti = 0; ti < rCount; ti++) {
        var tang = (ti / rCount) * Math.PI * 2 + ringIdx * 0.39;
        var trad = rBase + Math.sin(ti * 3.1) * 1.9;
        var tx = Math.sin(tang) * trad;
        var tz = Math.cos(tang) * trad - 1.2;
        if (tz > 7.5 && Math.abs(tx) < 6.2) continue;
        if (Math.hypot(tx, (tz + 2.0) / 1.14) < 12.0) continue;
        if (Math.hypot(tx, tz) > 33.4) continue;
        treeSpots.push({ x: tx, z: tz, scale: 0.86 + ((ti * 7 + ringIdx) % 4) * 0.12 });
      }
    }

    var trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.34, 4.6, 5), mats.trunkBark, treeSpots.length);
    trunkInst.name = 'ForestTrunksInstanced';
    var puffGeo = new THREE.DodecahedronGeometry(1.55, 0);
    var deepPuffs = [];
    var warmPuffs = [];

    treeSpots.forEach(function (tp, idx) {
      var gy = getHillHeight(tp.x, tp.z);
      dummy.position.set(tp.x, gy - 0.15 + 2.2 * tp.scale, tp.z);
      dummy.rotation.set(0, idx * 0.6, Math.sin(idx) * 0.05);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      var bucket = idx % 2 === 0 ? deepPuffs : warmPuffs;
      [
        [0, 0.85, 0, 1.32],
        [-1.05, 0.28, 0.52, 1.04],
        [1.02, 0.30, -0.48, 1.06]
      ].forEach(function (c) {
        bucket.push({
          x: tp.x + c[0] * tp.scale,
          y: gy - 0.15 + (4.3 + c[1]) * tp.scale,
          z: tp.z + c[2] * tp.scale,
          r: c[3] * tp.scale,
          ry: idx * 0.5
        });
      });
    });
    trunkInst.instanceMatrix.needsUpdate = true;

    var deepCanopyInst = new THREE.InstancedMesh(puffGeo, mats.canopyDeep, deepPuffs.length);
    deepCanopyInst.name = 'ForestCanopyDeep';
    deepPuffs.forEach(function (p, i) {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.scale.set(p.r, p.r * 0.74, p.r);
      dummy.updateMatrix();
      deepCanopyInst.setMatrixAt(i, dummy.matrix);
    });
    deepCanopyInst.instanceMatrix.needsUpdate = true;

    var warmCanopyInst = new THREE.InstancedMesh(puffGeo, mats.canopyWarm, warmPuffs.length);
    warmCanopyInst.name = 'ForestCanopyWarm';
    warmPuffs.forEach(function (p, i) {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.scale.set(p.r, p.r * 0.74, p.r);
      dummy.updateMatrix();
      warmCanopyInst.setMatrixAt(i, dummy.matrix);
    });
    warmCanopyInst.instanceMatrix.needsUpdate = true;
    root.add(trunkInst, deepCanopyInst, warmCanopyInst);

    // Understory shrubs (1 InstancedMesh)
    var shrubSpots = [];
    for (var sh = 0; sh < 95 && shrubSpots.length < 56; sh++) {
      var shAng = sh * 2.39996;
      var shR = 12.2 + (sh % 18) * 1.1;
      var shx = Math.sin(shAng) * shR;
      var shz = Math.cos(shAng) * shR - 1.2;
      if (shz > 8.5 && Math.abs(shx) < 3.6) continue;
      if (Math.hypot(shx, shz) > 33.2) continue;
      shrubSpots.push({ x: shx, y: getHillHeight(shx, shz) + 0.22, z: shz, a: shAng, s: 0.72 + (sh % 4) * 0.22 });
    }
    var shrubInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.75, 0), mats.canopyDeep, shrubSpots.length);
    shrubSpots.forEach(function (s, i) {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.a, 0);
      dummy.scale.set(s.s * 1.2, s.s * 0.68, s.s * 1.2);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(i, dummy.matrix);
    });
    shrubInst.instanceMatrix.needsUpdate = true;
    root.add(shrubInst);

    // 7. 10 Khmer Stone Lanterns along stairway & summit courtyard (batched)
    var lanternCoords = [
      [-4.2, 33.8], [4.2, 33.8],
      [-3.4, 24.5], [3.4, 24.5],
      [-3.0, 16.0], [3.0, 16.0],
      [-4.6, 8.2], [4.6, 8.2],
      [-6.8, -1.5], [6.8, -1.5]
    ];
    var lShaftInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 1.55, 0.28), mats.stoneGrey, lanternCoords.length);
    var lCapInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.36, 0.42, 4), mats.khmerRedWood, lanternCoords.length);
    var lCoreInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), mats.windowGlow, lanternCoords.length);
    var lanternSprites = [];
    lanternCoords.forEach(function (lc, idx) {
      var lx = lc[0];
      var lz = lc[1];
      var ly = Math.hypot(lx, (lz + 2.0) / 1.14) <= 10.6 ? HILL_SUMMIT_Y + 0.38 : getHillHeight(lx, lz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(lx, ly + 0.775, lz); dummy.updateMatrix(); lShaftInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(lx, ly + 1.65, lz); dummy.updateMatrix(); lCoreInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(lx, ly + 1.95, lz); dummy.rotation.y = Math.PI / 4; dummy.updateMatrix(); lCapInst.setMatrixAt(idx, dummy.matrix);

      if (opts.lanternSprites !== false) {
        var sp = new THREE.Sprite(mats.lanternHalo);
        sp.scale.set(2.4, 2.4, 1);
        sp.position.set(lx, ly + 1.65, lz);
        root.add(sp);
        lanternSprites.push(sp);
      }
    });
    lShaftInst.instanceMatrix.needsUpdate = true;
    lCapInst.instanceMatrix.needsUpdate = true;
    lCoreInst.instanceMatrix.needsUpdate = true;
    root.add(lShaftInst, lCapInst, lCoreInst);

    return {
      group: root,
      shrineGlow: shrineGlowSprite,
      shrineLight: shrineLight,
      lanternSprites: lanternSprites,
      treeCount: treeSpots.length
    };
  }

  function buildMediumDetail(THREE, mats, shadows) {
    var g = new THREE.Group();
    g.name = 'WatPhnomMedium';
    var h1 = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 34.5, 7.2, 16), mats.hillTerrain);
    h1.position.y = 3.6; h1.castShadow = shadows; h1.receiveShadow = shadows;
    var h2 = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 19.0, 7.0, 16), mats.hillTerrain);
    h2.position.y = 10.6; h2.castShadow = shadows; h2.receiveShadow = shadows;
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.4, 0.8, 16), mats.stoneGrey);
    cap.position.set(0, 14.3, -1.5);
    var stair = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.4, 26.5), mats.stoneGrey);
    stair.position.set(0, 7.2, 22.0); stair.rotation.x = 0.52;
    var vWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 5.2, 10.6), mats.vihearWall);
    vWall.position.set(0, 17.6, 1.8); vWall.castShadow = shadows;
    var vRoof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.6, 4), mats.roofTile);
    vRoof1.position.set(0, 21.8, 1.8); vRoof1.rotation.y = Math.PI / 4; vRoof1.scale.set(0.95, 1, 1.45);
    var vRoof2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.2, 4), mats.roofTile);
    vRoof2.position.set(0, 23.6, 1.8); vRoof2.rotation.y = Math.PI / 4; vRoof2.scale.set(0.9, 1, 1.35);
    var vSpire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.6, 6), mats.khmerGold);
    vSpire.position.set(0, 26.8, 1.8);
    var stupaBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 5.6), mats.stupaStone);
    stupaBase.position.set(0, 15.6, -7.8);
    var stupa = new THREE.Mesh(new THREE.ConeGeometry(2.0, 11.2, 10), mats.stupaStone);
    stupa.position.set(0, 22.0, -7.8); stupa.castShadow = shadows;
    var sTip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.8, 6), mats.khmerGold);
    sTip.position.set(0, 27.6, -7.8);
    var shrine = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.6, 3.0), mats.khmerRedWood);
    shrine.position.set(-5.8, 15.8, 4.6);
    var shRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.0, 4), mats.roofTile);
    shRoof.position.set(-5.8, 18.0, 4.6); shRoof.rotation.y = Math.PI / 4;
    g.add(h1, h2, cap, stair, vWall, vRoof1, vRoof2, vSpire, stupaBase, stupa, sTip, shrine, shRoof);

    // Compact ring of 14 canopy puffs
    var ringInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(3.8, 0), mats.canopyDeep, 14);
    var dummy = new THREE.Object3D();
    for (var i = 0; i < 14; i++) {
      var a = (i / 14) * Math.PI * 2;
      var rx = Math.sin(a) * 20.5;
      var rz = Math.cos(a) * 20.5;
      if (rz > 10 && Math.abs(rx) < 6) { rx += (rx >= 0 ? 5 : -5); }
      dummy.position.set(rx, 8.8 + (i % 3) * 1.4, rz);
      dummy.scale.set(1.1, 0.78, 1.1);
      dummy.updateMatrix();
      ringInst.setMatrixAt(i, dummy.matrix);
    }
    ringInst.instanceMatrix.needsUpdate = true;
    g.add(ringInst);
    return g;
  }

  function buildDistantDetail(THREE, mats) {
    var g = new THREE.Group();
    g.name = 'WatPhnomDistant';
    var hill = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 34.5, 14.2, 10), mats.hillTerrain);
    hill.position.y = 7.1;
    var vihear = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.5, 11.2), mats.vihearWall);
    vihear.position.set(0, 17.0, 1.8);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 5.4, 4), mats.roofTile);
    roof.position.set(0, 22.4, 1.8); roof.rotation.y = Math.PI / 4; roof.scale.set(0.95, 1, 1.4);
    var stupa = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12.5, 6), mats.stupaStone);
    stupa.position.set(0, 21.0, -7.8);
    var stair = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 26.0), mats.stoneGrey);
    stair.position.set(0, 7.2, 22.0); stair.rotation.x = 0.52;
    g.add(hill, vihear, roof, stupa, stair);
    return g;
  }

  function buildOutlineGroup(THREE, mats) {
    var g = new THREE.Group();
    g.visible = false;
    var boxEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.8, 10.6, 13.6)), mats.cyan);
    boxEdges.position.set(0, HILL_SUMMIT_Y + 5.7, 1.8);
    var stupaEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.4, 2.5, 13.0, 8)), mats.cyan);
    stupaEdges.position.set(0, HILL_SUMMIT_Y + 7.0, -7.8);
    var hillRing = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(11.2, 34.8, 14.2, 12)), mats.cyan);
    hillRing.position.y = 7.1;
    g.add(boxEdges, stupaEdges, hillRing);
    return g;
  }

  function setWatPhnomArchiveMode(monument, isNight) {
    if (!monument || !monument.userData || !monument.userData.materials) return;
    var m = monument.userData.materials;
    monument.userData.archiveNight = !!isNight;
    if (isNight) {
      m.vihearWall.color.setHex(0xD8C8AE);
      m.vihearWall.emissive.setHex(0x523112);
      m.vihearWall.emissiveIntensity = 0.24;
      m.stupaStone.color.setHex(0xC2B49D);
      m.stupaStone.emissive.setHex(0x3D2610);
      m.stupaStone.emissiveIntensity = 0.18;
      m.lanternHalo.opacity = 0.88;
      m.shrineGlow.opacity = 0.96;
    } else {
      m.vihearWall.color.setHex(0xEDE1CE);
      m.vihearWall.emissive.setHex(0x000000);
      m.vihearWall.emissiveIntensity = 0.0;
      m.stupaStone.color.setHex(0xD2C5B1);
      m.stupaStone.emissive.setHex(0x000000);
      m.stupaStone.emissiveIntensity = 0.0;
      m.lanternHalo.opacity = 0.28;
      m.shrineGlow.opacity = 0.78;
    }
  }

  function setWatPhnomHover(monument, active) {
    if (!monument || !monument.userData) return;
    if (monument.userData.outlineGroup) {
      monument.userData.outlineGroup.visible = !!active;
    }
    if (monument.userData.materials && monument.userData.materials.cyan) {
      monument.userData.materials.cyan.opacity = active ? 0.82 : 0.0;
    }
  }

  function setWatPhnomHotspotsVisible(monument, visible) {
    if (!monument || !monument.userData || !Array.isArray(monument.userData.hotspotMeshes)) return;
    monument.userData.hotspotMeshes.forEach(function (m) { m.visible = !!visible; });
  }

  function updateWatPhnomAnimation(monument, elapsedSec) {
    if (!monument || !monument.userData || !monument.userData.shrine) return;
    var t = Number(elapsedSec) || 0;
    var s = monument.userData.shrine;
    var flick = 1 + Math.sin(t * 7.2) * 0.06 + Math.cos(t * 11.4) * 0.04;
    if (s.glow) {
      var base = 2.75 * flick;
      s.glow.scale.set(base, base, 1);
    }
    if (s.light) {
      s.light.intensity = 1.85 + Math.sin(t * 7.2) * 0.22 + Math.cos(t * 12.1) * 0.12;
    }
  }

  function getWatPhnomCameraTarget(monument) {
    var THREE = getThree();
    if (!THREE) return null;
    var isRaw = Boolean(monument && monument.userData && monument.userData.rawMeters);
    var pos = monument ? monument.position : new THREE.Vector3();
    if (isRaw) {
      return {
        target: new THREE.Vector3(pos.x, pos.y + 15.8, pos.z - 0.5),
        position: new THREE.Vector3(pos.x + 34, pos.y + 34, pos.z + 48)
      };
    }
    return {
      target: new THREE.Vector3(pos.x, pos.y + 0.65, pos.z),
      position: new THREE.Vector3(pos.x + 2.6, pos.y + 2.4, pos.z + 2.9)
    };
  }

  function createWatPhnomMonument(options) {
    var THREE = getThree();
    if (!THREE) return null;
    var opts = options || {};
    var rawMeters = !!opts.rawMeters;
    var normScale = rawMeters ? 1.0 : (typeof opts.normScale === 'number' ? opts.normScale : DEFAULT_NORM_SCALE);
    var tex = getSharedTextures(THREE);
    var mats = createMaterials(THREE, tex, opts);

    var container = new THREE.Group();
    container.name = opts.name || 'WatPhnom';

    var inner = new THREE.Group();
    inner.scale.setScalar(normScale);
    container.add(inner);

    var closeData = buildCloseDetail(THREE, mats, opts);
    var lod = new THREE.LOD();
    lod.addLevel(closeData.group, 0);

    if (!opts.singleLevel) {
      var medDist = typeof opts.mediumDistance === 'number' ? opts.mediumDistance : 8.5;
      var distDist = typeof opts.distantDistance === 'number' ? opts.distantDistance : 18.5;
      lod.addLevel(buildMediumDetail(THREE, mats, !!opts.shadows), medDist);
      lod.addLevel(buildDistantDetail(THREE, mats), distDist);
    }
    inner.add(lod);

    var outlineGroup = buildOutlineGroup(THREE, mats);
    inner.add(outlineGroup);

    var hotspotMeshes = [];
    if (opts.hotspots) {
      var hsGeo = new THREE.SphereGeometry(1.45, 8, 6);
      var hsMat = new THREE.MeshBasicMaterial({ color: 0xF2C166 });
      HOTSPOTS.forEach(function (hs) {
        var marker = new THREE.Mesh(hsGeo, hsMat);
        marker.position.set(hs.pos[0], hs.pos[1], hs.pos[2]);
        marker.visible = false;
        marker.userData = { id: hs.id, title: hs.title, text: hs.text, monument: 'wat-phnom' };
        inner.add(marker);
        hotspotMeshes.push(marker);
      });
    }

    container.userData = {
      watPhnom: true,
      designVersion: DESIGN_VERSION,
      rawMeters: rawMeters,
      foundedYear: 1372,
      vihearRebuiltYear: 1926,
      roofTierCount: 3,
      treeCount: closeData.treeCount,
      lod: lod,
      materials: mats,
      outlineGroup: outlineGroup,
      hotspotMeshes: hotspotMeshes,
      shrine: { glow: closeData.shrineGlow, light: closeData.shrineLight },
      lanternSprites: closeData.lanternSprites,
      archiveNight: !!opts.night
    };

    if (!opts.skipArchiveColorMode) {
      setWatPhnomArchiveMode(container, !!opts.night);
    }
    return container;
  }

  return {
    DESIGN_VERSION: DESIGN_VERSION,
    HILL_SUMMIT_Y: HILL_SUMMIT_Y,
    HILL_BASE_RADIUS: HILL_BASE_RADIUS,
    DEFAULT_NORM_SCALE: DEFAULT_NORM_SCALE,
    HOTSPOTS: HOTSPOTS,
    getHillHeight: getHillHeight,
    createGlowSpriteTexture: createGlowSpriteTexture,
    createWatPhnomMonument: createWatPhnomMonument,
    updateWatPhnomAnimation: updateWatPhnomAnimation,
    setWatPhnomHover: setWatPhnomHover,
    setWatPhnomArchiveMode: setWatPhnomArchiveMode,
    setWatPhnomHotspotsVisible: setWatPhnomHotspotsVisible,
    getWatPhnomCameraTarget: getWatPhnomCameraTarget
  };
}));
