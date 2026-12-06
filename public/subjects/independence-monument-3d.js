/* ============================================================================
   CREATIVE MINDS CAMBODIA — KHMER TIME ARCHIVE
   CANONICAL 3D INDEPENDENCE MONUMENT (VIMEAN EKAREACH — វិមានឯករាជ្យ)
   ---------------------------------------------------------------------------
   Lightweight, offline global UMD module compatible with vendored Three.js r128.
   Single source of truth shared by:
     - public/subjects/independence-monument-3d.html (standalone 37m showcase)
     - public/subjects/phnom-penh-3d.html (Chaktomuk city roundabout)
     - public/subjects/khmer-time-archive.html (Era 05 Modern Cambodia diorama)

   Performance design:
     - Crisp un-beveled redented cruciform ExtrudeGeometry (~10x fewer tris)
     - InstancedMesh batching for 100 7-headed Nagas, 128 flaring lotus petals,
       12 crown petals, 8 stair Nagas, and 32 arch corbels (~10x fewer draw calls)
     - Only major massing volumes cast shadows (10 casters vs. 127)
     - Fast 256x256 deterministic procedural sandstone albedo + bump textures
     - 3-level THREE.LOD (close / medium / distant)
============================================================================ */
(function (root) {
  'use strict';

  var DEFAULT_NORM_SCALE = 0.375; // 36.05m -> ~13.52 units (~1.35 at 0.10 scale in Phnom Penh 3D)
  var PLINTH_BASE_Y = 1.1;

  var HOTSPOTS = [
    {
      id: 'design',
      title: 'Lotus-Stupa Form',
      position: [0.0, 8.6, 1.55],
      text: 'Designed in 1958 by Vann Molyvann in the silhouette of a blossoming five-tiered Angkorian lotus bud crowned by a tapering stupa spire, echoing 10th-century Banteay Srei.'
    },
    {
      id: 'architect',
      title: 'New Khmer Architecture',
      position: [1.75, 5.1, 1.75],
      text: 'Completed in November 1962, the 37-meter monument translates classical redented cruciform geometry into reinforced concrete clad in warm reddish-brown sandstone tones.'
    },
    {
      id: 'independence',
      title: '1953 Independence',
      position: [-1.85, 2.1, 2.1],
      text: 'Commemorates Cambodia’s peaceful independence from the French Protectorate on November 9, 1953, and serves as a national memorial honoring fallen patriots.'
    },
    {
      id: 'ornament',
      title: '100 Guardian Nagas',
      position: [0.0, 6.9, 1.85],
      text: 'Five ascending cornices carry twenty sculpted seven-headed Naga hoods each—exactly 100 sacred guardians alongside 128 flaring lotus petals.'
    },
    {
      id: 'ceremonies',
      title: 'Sacred Victory Flame',
      position: [0.0, 2.35, 1.75],
      text: 'Four cardinal corbelled archways frame the inner sanctuary altar where the royal Victory Flame is lit on Independence Day and major state commemorations.'
    }
  ];

  // Deterministic Mulberry32 PRNG
  function makeRng(seed) {
    var s = (seed >>> 0) || 19581109;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var cachedTextures = null;
  var cachedSharedGeos = null;

  function createSandstoneTextures() {
    var THREE = root.THREE;
    if (!THREE || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return { map: null, bumpMap: null };
    }
    if (cachedTextures) return cachedTextures;

    var size = 256;
    var albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    var ctx = albedoCanvas.getContext && albedoCanvas.getContext('2d');

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    var bCtx = bumpCanvas.getContext && bumpCanvas.getContext('2d');

    if (!ctx || !bCtx) {
      return { map: null, bumpMap: null };
    }

    var rand = makeRng(19581109);

    ctx.fillStyle = '#7E3532';
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Staggered ashlar masonry courses (fast 256x256 texture)
    var rows = 12;
    var rowH = size / rows;
    for (var r = 0; r < rows; r++) {
      var cols = 6;
      var colW = size / cols;
      var offset = (r % 2) * (colW * 0.5);

      for (var c = -1; c <= cols; c++) {
        var x = c * colW + offset;
        var y = r * rowH;
        var shade = (rand() - 0.5) * 18;
        var rCol = Math.min(255, Math.max(0, 126 + shade));
        var gCol = Math.min(255, Math.max(0, 54 + shade * 0.5));
        var bCol = Math.min(255, Math.max(0, 50 + shade * 0.45));

        ctx.fillStyle = 'rgb(' + (rCol | 0) + ',' + (gCol | 0) + ',' + (bCol | 0) + ')';
        ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

        var bShade = 128 + (rand() - 0.5) * 26;
        bCtx.fillStyle = 'rgb(' + (bShade | 0) + ',' + (bShade | 0) + ',' + (bShade | 0) + ')';
        bCtx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
      }

      ctx.fillStyle = 'rgba(42, 16, 16, 0.4)';
      ctx.fillRect(0, r * rowH, size, 1.5);
      bCtx.fillStyle = '#484848';
      bCtx.fillRect(0, r * rowH, size, 1.5);
    }

    // Subtle mineral laterite speckle (lightweight count for <10ms boot)
    for (var i = 0; i < 1200; i++) {
      var gx = rand() * size;
      var gy = rand() * size;
      var alpha = (rand() * 0.09).toFixed(3);
      ctx.fillStyle = rand() > 0.5
        ? 'rgba(245, 200, 155, ' + alpha + ')'
        : 'rgba(30, 10, 12, ' + alpha + ')';
      ctx.fillRect(gx, gy, 2, 2);

      var bVal = rand() > 0.5 ? 168 : 92;
      bCtx.fillStyle = 'rgba(' + bVal + ',' + bVal + ',' + bVal + ',0.2)';
      bCtx.fillRect(gx, gy, 2, 2);
    }

    var map = new THREE.CanvasTexture(albedoCanvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 4);
    if (typeof THREE.sRGBEncoding !== 'undefined') {
      map.encoding = THREE.sRGBEncoding;
    }

    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 4);

    cachedTextures = { map: map, bumpMap: bumpMap };
    return cachedTextures;
  }

  function createGlowSpriteTexture(innerHex, outerRGBA) {
    var THREE = root.THREE;
    if (!THREE || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }
    var canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx || typeof ctx.createRadialGradient !== 'function') return null;

    var grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.32, outerRGBA);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }

  /* ==========================================================================
     LOW-POLY ARCHITECTURAL GEOMETRY HELPERS (CRISP KHMER SILHOUETTE)
  ========================================================================== */

  function createRedentedShape(THREE, halfWidth, indent, steps) {
    var shape = new THREE.Shape();
    var pts = [];
    var innerW = halfWidth - indent;

    pts.push(new THREE.Vector2(0, halfWidth));
    pts.push(new THREE.Vector2(innerW, halfWidth));
    for (var s = 1; s <= steps; s++) {
      var t = s / steps;
      var xPrev = innerW + ((s - 1) / steps) * indent * 0.75;
      var yCurr = halfWidth - t * indent * 0.75;
      var xCurr = innerW + t * indent * 0.75;
      pts.push(new THREE.Vector2(xPrev, yCurr));
      pts.push(new THREE.Vector2(xCurr, yCurr));
    }
    pts.push(new THREE.Vector2(halfWidth, innerW));
    pts.push(new THREE.Vector2(halfWidth, 0));

    var allPts = pts.slice();
    var i;
    for (i = pts.length - 2; i >= 0; i--) {
      allPts.push(new THREE.Vector2(pts[i].x, -pts[i].y));
    }
    for (i = 1; i < pts.length; i++) {
      allPts.push(new THREE.Vector2(-pts[i].x, -pts[i].y));
    }
    for (i = pts.length - 2; i >= 1; i--) {
      allPts.push(new THREE.Vector2(-pts[i].x, pts[i].y));
    }

    shape.moveTo(allPts[0].x, allPts[0].y);
    for (i = 1; i < allPts.length; i++) {
      shape.lineTo(allPts[i].x, allPts[i].y);
    }
    shape.closePath();
    return shape;
  }

  function extrudeRedentedMesh(THREE, halfW, indent, height, mat, castShadow, receiveShadow) {
    var shape = createRedentedShape(THREE, halfW, indent, 2);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1
    });
    geo.rotateX(-Math.PI / 2);
    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !!castShadow;
    mesh.receiveShadow = !!receiveShadow;
    return mesh;
  }

  function createLotusPetalGeometry(THREE, width, height, depthCurve) {
    var shape = new THREE.Shape();
    shape.moveTo(-width * 0.5, 0);
    shape.quadraticCurveTo(-width * 0.56, height * 0.55, 0, height);
    shape.quadraticCurveTo(width * 0.56, height * 0.55, width * 0.5, 0);
    shape.closePath();

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: false,
      curveSegments: 3
    });

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var normY = Math.max(0, y / height);
      pos.setZ(i, z + Math.pow(normY, 2.1) * depthCurve);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createNagaGeometry(THREE) {
    var shape = new THREE.Shape();
    // Stylized 7-lobed Khmer Naga hood silhouette (~36 tris instead of 512)
    shape.moveTo(-0.14, 0);
    shape.lineTo(-0.12, 0.45);
    shape.lineTo(-0.38, 0.84);
    shape.lineTo(-0.35, 1.12);
    shape.lineTo(-0.16, 1.32);
    shape.lineTo(0, 1.54);
    shape.lineTo(0.16, 1.32);
    shape.lineTo(0.35, 1.12);
    shape.lineTo(0.38, 0.84);
    shape.lineTo(0.12, 0.45);
    shape.lineTo(0.14, 0);
    shape.closePath();

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: false,
      curveSegments: 1
    });
    geo.translate(0, 0, -0.07);

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i);
      var z = pos.getZ(i);
      pos.setZ(i, z + Math.sin((y / 1.54) * Math.PI * 0.7) * 0.22);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function getSharedGeos(THREE) {
    if (cachedSharedGeos) return cachedSharedGeos;
    var pedGeo = new THREE.ConeGeometry(1.35, 2.35, 4);
    pedGeo.rotateY(Math.PI / 4);
    pedGeo.scale(1.15, 1, 0.38);

    cachedSharedGeos = {
      petal: createLotusPetalGeometry(THREE, 0.68, 1.55, 0.42),
      naga: createNagaGeometry(THREE),
      pediment: pedGeo,
      corbel: new THREE.BoxGeometry(0.65, 0.44, 1.55),
      unitBox: new THREE.BoxGeometry(1, 1, 1)
    };
    return cachedSharedGeos;
  }

  var TIER_CONFIGS = [
    { y: 12.9,  halfW: 4.15, h: 2.95, petalScale: 1.18, petalsPerSide: 7 },
    { y: 15.95, halfW: 3.48, h: 2.75, petalScale: 1.04, petalsPerSide: 6 },
    { y: 18.8,  halfW: 2.84, h: 2.55, petalScale: 0.90, petalsPerSide: 5 },
    { y: 21.45, halfW: 2.24, h: 2.35, petalScale: 0.78, petalsPerSide: 5 },
    { y: 23.9,  halfW: 1.68, h: 2.15, petalScale: 0.65, petalsPerSide: 4 }
  ];

  var SPIRE_PROFILE = [
    [0.0, 0.0],
    [1.52, 0.0],
    [1.38, 0.55],
    [1.12, 1.25],
    [1.26, 2.05],
    [1.02, 3.15],
    [0.72, 4.45],
    [0.58, 5.65],
    [0.42, 7.10],
    [0.26, 8.65],
    [0.14, 9.95],
    [0.22, 10.25],
    [0.02, 10.95],
    [0.0, 11.0]
  ];

  /* ==========================================================================
     DETAIL-LEVEL BUILDERS ('close', 'medium', 'distant')
  ========================================================================== */

  function buildDetailLevel(THREE, detail, mats, opts, sharedGeos) {
    var g = new THREE.Group();
    g.name = 'IndependenceMonument_' + detail;
    var shadows = !!opts.shadows;
    var includeTerrace = !!opts.includeTerrace;
    var yShift = includeTerrace ? 0 : -PLINTH_BASE_Y;
    var flameRefs = null;
    var stats = { nagas: 0, petals: 0 };
    var dummy = new THREE.Object3D();

    // --- 5A. Raised Circular Promenade & Stepped Plinth ---
    if (includeTerrace) {
      var segs = detail === 'close' ? 40 : detail === 'medium' ? 24 : 14;
      var baseTerrace = new THREE.Mesh(
        new THREE.CylinderGeometry(13.2, 13.8, 0.65, segs),
        mats.plazaGranite
      );
      baseTerrace.position.y = 0.325;
      baseTerrace.receiveShadow = shadows;
      g.add(baseTerrace);

      var innerTerrace = new THREE.Mesh(
        new THREE.CylinderGeometry(10.2, 10.6, 0.5, Math.max(14, segs - 8)),
        mats.plazaStepLight
      );
      innerTerrace.position.y = 0.85;
      innerTerrace.receiveShadow = shadows;
      g.add(innerTerrace);
    }

    var plinthLevels = [
      { w: 7.4, ind: 1.1,  h: 0.65, y: 1.1 },
      { w: 6.5, ind: 1.0,  h: 0.70, y: 1.75 },
      { w: 5.7, ind: 0.9,  h: 0.85, y: 2.45 },
      { w: 5.1, ind: 0.85, h: 0.55, y: 3.30 }
    ];

    if (detail === 'distant') {
      var lowPlinth = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, 14.2), mats.plazaStepLight);
      lowPlinth.position.y = 1.775 + yShift;
      g.add(lowPlinth);

      var hiPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.4, 10.8), mats.trim);
      hiPlinth.position.y = 3.15 + yShift;
      g.add(hiPlinth);
    } else {
      plinthLevels.forEach(function (lvl, idx) {
        var mat = idx < 2 ? mats.plazaStepLight : mats.trim;
        var mesh = extrudeRedentedMesh(THREE, lvl.w, lvl.ind, lvl.h, mat, false, shadows);
        mesh.position.y = lvl.y + yShift;
        g.add(mesh);
      });
    }

    // 4 Cardinal Ceremonial Staircases (batched via InstancedMesh!)
    if (detail !== 'distant') {
      var numSteps = detail === 'close' ? 9 : 4;
      var lightStepsCount = 4 * Math.ceil(numSteps / 2);
      var trimStepsCount = 4 * Math.floor(numSteps / 2);
      var lightStepsInst = new THREE.InstancedMesh(sharedGeos.unitBox, mats.plazaStepLight, lightStepsCount);
      var trimStepsInst = new THREE.InstancedMesh(sharedGeos.unitBox, mats.trim, trimStepsCount);
      lightStepsInst.receiveShadow = shadows;
      trimStepsInst.receiveShadow = shadows;

      var railInst = detail === 'close' ? new THREE.InstancedMesh(sharedGeos.unitBox, mats.trim, 8) : null;
      var stairNagaInst = detail === 'close' ? new THREE.InstancedMesh(sharedGeos.naga, mats.stone, 8) : null;
      var lIdx = 0, tIdx = 0, rIdx = 0, snIdx = 0;

      for (var dir = 0; dir < 4; dir++) {
        var dirRot = (dir * Math.PI) / 2;
        var sinD = Math.sin(dirRot);
        var cosD = Math.cos(dirRot);

        for (var s = 0; s < numSteps; s++) {
          var frac = numSteps === 9 ? s : s * 2.25;
          var stepW = 3.2 - frac * 0.06;
          var stepD = numSteps === 9 ? 0.38 : 0.78;
          var stepH = numSteps === 9 ? 0.28 : 0.62;
          var lz = 7.6 - frac * 0.34;
          var ly = 1.1 + yShift + frac * 0.28 + (numSteps === 9 ? 0 : 0.16);

          dummy.position.set(sinD * lz, ly, cosD * lz);
          dummy.rotation.set(0, dirRot, 0);
          dummy.scale.set(stepW, stepH, stepD);
          dummy.updateMatrix();
          if (s % 2 === 0) lightStepsInst.setMatrixAt(lIdx++, dummy.matrix);
          else trimStepsInst.setMatrixAt(tIdx++, dummy.matrix);
        }

        if (detail === 'close') {
          var sides = [-1.72, 1.72];
          for (var si = 0; si < 2; si++) {
            var xSide = sides[si];
            var rz = 6.25;
            dummy.position.set(cosD * xSide + sinD * rz, 2.35 + yShift, -sinD * xSide + cosD * rz);
            dummy.rotation.set(0, dirRot, 0);
            dummy.rotateX(-0.58);
            dummy.scale.set(0.28, 0.62, 3.3);
            dummy.updateMatrix();
            railInst.setMatrixAt(rIdx++, dummy.matrix);

            var nz = 7.75;
            dummy.position.set(cosD * xSide + sinD * nz, 1.35 + yShift, -sinD * xSide + cosD * nz);
            dummy.rotation.set(0, dirRot, 0);
            dummy.scale.setScalar(0.85);
            dummy.updateMatrix();
            stairNagaInst.setMatrixAt(snIdx++, dummy.matrix);
          }
        }
      }
      lightStepsInst.instanceMatrix.needsUpdate = true;
      trimStepsInst.instanceMatrix.needsUpdate = true;
      g.add(lightStepsInst, trimStepsInst);
      if (railInst) { railInst.instanceMatrix.needsUpdate = true; g.add(railInst); }
      if (stairNagaInst) { stairNagaInst.instanceMatrix.needsUpdate = true; g.add(stairNagaInst); }
    }

    // --- 5B. Main Sanctuary Chamber (Open 4-Way Cardinal Archways) ---
    var chamberFloorY = 3.85 + yShift;
    var chamberHeight = 7.8;

    var mainPierInst = new THREE.InstancedMesh(sharedGeos.unitBox, mats.stone, 4);
    mainPierInst.castShadow = shadows; // Major massing caster
    mainPierInst.receiveShadow = shadows;
    var trimPierInst = detail === 'close' ? new THREE.InstancedMesh(sharedGeos.unitBox, mats.trim, 16) : null;
    var tpIdx = 0;

    for (var c = 0; c < 4; c++) {
      var angle = (c * Math.PI) / 2 + Math.PI / 4;
      var px = Math.cos(angle) * 3.15;
      var pz = Math.sin(angle) * 3.15;

      dummy.position.set(px, chamberFloorY + chamberHeight * 0.5, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.15, chamberHeight, 2.15);
      dummy.updateMatrix();
      mainPierInst.setMatrixAt(c, dummy.matrix);

      if (trimPierInst) {
        dummy.position.set(px, chamberFloorY + chamberHeight * 0.48, pz);
        dummy.scale.set(2.45, chamberHeight * 0.96, 1.45);
        dummy.updateMatrix();
        trimPierInst.setMatrixAt(tpIdx++, dummy.matrix);

        dummy.scale.set(1.45, chamberHeight * 0.96, 2.45);
        dummy.updateMatrix();
        trimPierInst.setMatrixAt(tpIdx++, dummy.matrix);

        dummy.position.set(px, chamberFloorY + 0.275, pz);
        dummy.scale.set(2.6, 0.55, 2.6);
        dummy.updateMatrix();
        trimPierInst.setMatrixAt(tpIdx++, dummy.matrix);

        dummy.position.set(px, chamberFloorY + chamberHeight - 0.3, pz);
        dummy.scale.set(2.65, 0.6, 2.65);
        dummy.updateMatrix();
        trimPierInst.setMatrixAt(tpIdx++, dummy.matrix);
      }
    }
    mainPierInst.instanceMatrix.needsUpdate = true;
    g.add(mainPierInst);
    if (trimPierInst) { trimPierInst.instanceMatrix.needsUpdate = true; g.add(trimPierInst); }

    // Corbelled Khmer Arch Pediments (Frontons) batched via InstancedMesh
    if (detail !== 'distant') {
      var pedInst = new THREE.InstancedMesh(sharedGeos.pediment, mats.stone, 4);
      var corbelInst = detail === 'close' ? new THREE.InstancedMesh(sharedGeos.corbel, mats.stone, 32) : null;
      var apexInst = detail === 'close' ? new THREE.InstancedMesh(sharedGeos.unitBox, mats.trim, 4) : null;
      var cbIdx = 0;

      for (var pDir = 0; pDir < 4; pDir++) {
        var pRot = (pDir * Math.PI) / 2;
        var sinP = Math.sin(pRot);
        var cosP = Math.cos(pRot);

        dummy.position.set(sinP * 3.65, chamberFloorY + chamberHeight + 0.95, cosP * 3.65);
        dummy.rotation.set(0, pRot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pedInst.setMatrixAt(pDir, dummy.matrix);

        if (detail === 'close') {
          for (var a = 0; a < 4; a++) {
            var gapW = 2.1 - a * 0.42;
            var lintelY = chamberFloorY + chamberHeight - 2.1 + a * 0.42;
            var cx = gapW * 0.5 + 0.25;
            for (var sd = -1; sd <= 1; sd += 2) {
              var lx = sd * cx;
              dummy.position.set(cosP * lx + sinP * 3.25, lintelY, -sinP * lx + cosP * 3.25);
              dummy.rotation.set(0, pRot, 0);
              dummy.scale.set(1, 1, 1);
              dummy.updateMatrix();
              corbelInst.setMatrixAt(cbIdx++, dummy.matrix);
            }
          }
          var apexY = chamberFloorY + chamberHeight - 2.1 + 4 * 0.42 + 0.1;
          dummy.position.set(sinP * 3.25, apexY, cosP * 3.25);
          dummy.rotation.set(0, pRot, 0);
          dummy.scale.set(2.8, 0.65, 1.7);
          dummy.updateMatrix();
          apexInst.setMatrixAt(pDir, dummy.matrix);
        }
      }
      pedInst.instanceMatrix.needsUpdate = true;
      g.add(pedInst);
      if (corbelInst) { corbelInst.instanceMatrix.needsUpdate = true; g.add(corbelInst); }
      if (apexInst) { apexInst.instanceMatrix.needsUpdate = true; g.add(apexInst); }
    }

    // Upper Entablature uniting the 4 piers before the 5 Lotus Tiers
    if (detail === 'distant') {
      var entBox = new THREE.Mesh(new THREE.BoxGeometry(8.9, 1.25, 8.9), mats.trim);
      entBox.position.y = chamberFloorY + chamberHeight + 0.625;
      g.add(entBox);
    } else {
      var entablature = extrudeRedentedMesh(THREE, 4.55, 0.85, 1.25, mats.trim, shadows, shadows);
      entablature.position.y = chamberFloorY + chamberHeight;
      g.add(entablature);
    }

    // --- 5C. Ceremonial Pedestal & Sacred Victory Flame Inside Sanctuary ---
    if (detail !== 'distant') {
      var pedestalGroup = new THREE.Group();
      pedestalGroup.name = 'VictoryFlameSanctuary';
      pedestalGroup.position.y = chamberFloorY;

      var altarBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 0.85, 8), mats.plazaGranite);
      altarBase.position.y = 0.42;
      pedestalGroup.add(altarBase);

      var altarStem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.95, 10), mats.gold);
      altarStem.position.y = 1.25;
      pedestalGroup.add(altarStem);

      var brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.42, 0.45, 12), mats.bronze);
      brazierBowl.position.y = 1.85;
      pedestalGroup.add(brazierBowl);

      var flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 8), mats.flameCore);
      flameMesh.position.y = 2.42;
      flameMesh.name = 'VictoryFlameCore';
      pedestalGroup.add(flameMesh);

      var flameSprite = null;
      if (detail === 'close' && mats.flameSpriteMat) {
        flameSprite = new THREE.Sprite(mats.flameSpriteMat);
        flameSprite.scale.set(3.4, 3.4, 1);
        flameSprite.position.y = 2.55;
        pedestalGroup.add(flameSprite);
      }

      var sanctuaryFlameLight = null;
      if (detail === 'close' && opts.flameLight) {
        sanctuaryFlameLight = new THREE.PointLight(0xFF9A2E, 2.4, 16, 1.8);
        sanctuaryFlameLight.position.set(0, 2.7, 0);
        pedestalGroup.add(sanctuaryFlameLight);
      }

      g.add(pedestalGroup);
      if (detail === 'close') {
        flameRefs = { mesh: flameMesh, sprite: flameSprite, light: sanctuaryFlameLight };
      }
    }

    // --- 5D. Five Ascending Lotus & 100-Naga Tiers ---
    var petalInstanced = null;
    var nagaInstanced = null;
    var petalIdx = 0;
    var nagaIdx = 0;

    if (detail === 'close') {
      var totalPetals = 0;
      var totalNagas = 0;
      TIER_CONFIGS.forEach(function (t) {
        totalPetals += t.petalsPerSide * 4 + 4; // 128 flaring petals
        totalNagas += 20;                        // 100 7-headed Nagas
      });
      // Non-shadow-casting instanced ornament cuts shadow-pass cost by ~60x!
      petalInstanced = new THREE.InstancedMesh(sharedGeos.petal, mats.stone, totalPetals);
      petalInstanced.name = 'LotusPetals128';
      petalInstanced.receiveShadow = shadows;

      nagaInstanced = new THREE.InstancedMesh(sharedGeos.naga, mats.gold, totalNagas);
      nagaInstanced.name = 'GuardianNagas100';

      stats.petals = totalPetals;
      stats.nagas = totalNagas;
    }

    TIER_CONFIGS.forEach(function (tier) {
      var ty = tier.y + yShift;
      if (detail === 'distant') {
        var boxCore = new THREE.Mesh(
          new THREE.BoxGeometry(tier.halfW * 2, tier.h, tier.halfW * 2),
          mats.stone
        );
        boxCore.position.y = ty + tier.h * 0.5;
        g.add(boxCore);

        var boxCornice = new THREE.Mesh(
          new THREE.BoxGeometry(tier.halfW * 2.18, 0.36, tier.halfW * 2.18),
          mats.gold
        );
        boxCornice.position.y = ty + tier.h * 0.58;
        g.add(boxCornice);
        return;
      }

      // Major structural core drum casts shadow
      var core = extrudeRedentedMesh(THREE, tier.halfW, tier.halfW * 0.22, tier.h, mats.stone, shadows, shadows);
      core.position.y = ty;
      g.add(core);

      // Subtle necking collar & crown cornice
      var collar = extrudeRedentedMesh(THREE, tier.halfW * 0.9, tier.halfW * 0.18, 0.38, mats.trim, false, false);
      collar.position.y = ty + tier.h - 0.15;
      g.add(collar);

      var cornice = extrudeRedentedMesh(THREE, tier.halfW * 1.04, tier.halfW * 0.21, 0.32, detail === 'medium' ? mats.gold : mats.trim, false, false);
      cornice.position.y = ty + tier.h * 0.52;
      g.add(cornice);

      if (detail === 'close') {
        var nagaOffsets = [-0.78, -0.42, 0, 0.42, 0.78];
        for (var side = 0; side < 4; side++) {
          var rotY = (side * Math.PI) / 2;
          var span = tier.halfW * 1.52;

          for (var p = 0; p < tier.petalsPerSide; p++) {
            var u = tier.petalsPerSide === 1 ? 0 : (p / (tier.petalsPerSide - 1)) - 0.5;
            dummy.position.set(0, 0, 0);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.setScalar(tier.petalScale);
            dummy.translateX(u * span);
            dummy.translateY(ty + tier.h * 0.38);
            dummy.translateZ(tier.halfW * 0.97);
            dummy.updateMatrix();
            petalInstanced.setMatrixAt(petalIdx++, dummy.matrix);
          }

          var cornerAngle = rotY + Math.PI / 4;
          var cornerDist = tier.halfW * 1.12;
          dummy.position.set(
            Math.sin(cornerAngle) * cornerDist,
            ty + tier.h * 0.36,
            Math.cos(cornerAngle) * cornerDist
          );
          dummy.rotation.set(0, cornerAngle, 0);
          dummy.scale.setScalar(tier.petalScale * 1.08);
          dummy.updateMatrix();
          petalInstanced.setMatrixAt(petalIdx++, dummy.matrix);

          for (var nLocalIdx = 0; nLocalIdx < nagaOffsets.length; nLocalIdx++) {
            var nOff = nagaOffsets[nLocalIdx];
            var zPush = Math.abs(nOff) > 0.6 ? tier.halfW * 0.92 : tier.halfW * 1.05;
            dummy.position.set(0, 0, 0);
            dummy.rotation.set(0, rotY + nOff * 0.35, 0);
            dummy.scale.setScalar(tier.petalScale * (nLocalIdx === 2 ? 0.95 : 0.82));
            dummy.translateX(nOff * tier.halfW * 0.92);
            dummy.translateY(ty + tier.h * 0.58);
            dummy.translateZ(zPush);
            dummy.updateMatrix();
            nagaInstanced.setMatrixAt(nagaIdx++, dummy.matrix);
          }
        }
      }
    });

    if (petalInstanced) {
      petalInstanced.instanceMatrix.needsUpdate = true;
      g.add(petalInstanced);
    }
    if (nagaInstanced) {
      nagaInstanced.instanceMatrix.needsUpdate = true;
      g.add(nagaInstanced);
    }

    // --- 5E. Crowning Stupa Lotus Bud & Spire Finial (Reaching ~37.15m) ---
    var spireBaseY = 26.15 + yShift;
    var spirePoints = SPIRE_PROFILE.map(function (pt) { return new THREE.Vector2(pt[0], pt[1]); });
    var latheSegs = detail === 'close' ? 16 : detail === 'medium' ? 12 : 8;
    var spireLathe = new THREE.Mesh(new THREE.LatheGeometry(spirePoints, latheSegs), mats.stone);
    spireLathe.name = 'LotusSpireFinial';
    spireLathe.position.y = spireBaseY;
    spireLathe.castShadow = shadows;
    g.add(spireLathe);

    if (detail !== 'distant') {
      [1.6, 3.4, 5.1, 6.7, 8.2, 10.2].forEach(function (ry, idx) {
        var rRadius = Math.max(0.16, 1.18 - idx * 0.185);
        var ring = new THREE.Mesh(
          new THREE.TorusGeometry(rRadius, 0.065, 6, detail === 'close' ? 16 : 12),
          mats.gold
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = spireBaseY + ry;
        g.add(ring);
      });
    }

    if (detail === 'close') {
      var crownInst = new THREE.InstancedMesh(sharedGeos.petal, mats.trim, 12);
      for (var cp = 0; cp < 12; cp++) {
        var ang = (cp / 12) * Math.PI * 2;
        dummy.position.set(Math.sin(ang) * 1.25, spireBaseY + 0.35, Math.cos(ang) * 1.25);
        dummy.rotation.set(0, ang, 0);
        dummy.scale.setScalar(0.62);
        dummy.updateMatrix();
        crownInst.setMatrixAt(cp, dummy.matrix);
      }
      crownInst.instanceMatrix.needsUpdate = true;
      g.add(crownInst);
    }

    return { group: g, flame: flameRefs, stats: stats };
  }

  /* ==========================================================================
     HOVER OUTLINE & EDUCATIONAL 3D HOTSPOT MARKERS
  ========================================================================== */

  function buildHoverOutline(THREE, cyanMat, yShift) {
    var outlineGroup = new THREE.Group();
    outlineGroup.name = 'IndependenceMonumentHoverOutline';
    outlineGroup.visible = false;

    var envelopes = [
      { w: 15.2, h: 2.75, y: 2.475 + yShift },
      { w: 9.6,  h: 9.05, y: 8.375 + yShift }
    ];
    TIER_CONFIGS.forEach(function (t) {
      envelopes.push({ w: t.halfW * 2.16, h: t.h * 0.96, y: t.y + t.h * 0.5 + yShift });
    });
    envelopes.forEach(function (env) {
      var boxGeo = new THREE.BoxGeometry(env.w, env.h, env.w);
      var edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), cyanMat);
      edges.position.y = env.y;
      boxGeo.dispose();
      outlineGroup.add(edges);
    });

    var spireCone = new THREE.ConeGeometry(1.65, 11.1, 8);
    var spireEdges = new THREE.LineSegments(new THREE.EdgesGeometry(spireCone), cyanMat);
    spireEdges.position.y = 26.15 + 5.55 + yShift;
    spireCone.dispose();
    outlineGroup.add(spireEdges);

    return outlineGroup;
  }

  function buildHotspotMarkers(THREE, rawMeters) {
    var group = new THREE.Group();
    group.name = 'IndependenceMonumentHotspots';
    var meshes = [];
    var scaleRatio = rawMeters ? (1 / DEFAULT_NORM_SCALE) : 1;
    var sharedMarkerGeo = new THREE.SphereGeometry(0.42 * scaleRatio, 8, 8);
    var sharedMarkerMat = new THREE.MeshBasicMaterial({
      color: 0xF2C166,
      transparent: true,
      opacity: 0.92
    });

    HOTSPOTS.forEach(function (spot) {
      var m = new THREE.Mesh(sharedMarkerGeo, sharedMarkerMat);
      m.position.set(
        spot.position[0] * scaleRatio,
        spot.position[1] * scaleRatio,
        spot.position[2] * scaleRatio
      );
      m.visible = false;
      m.name = 'hotspot_' + spot.id;
      m.userData = {
        id: spot.id,
        title: spot.title,
        text: spot.text,
        isMonumentHotspot: true
      };
      group.add(m);
      meshes.push(m);
    });

    return { group: group, meshes: meshes };
  }

  /* ==========================================================================
     PUBLIC FACTORY & INTERACTION HELPERS
  ========================================================================== */

  function createIndependenceMonument(options) {
    var THREE = root.THREE;
    if (!THREE) return null;

    var opts = options || {};
    var isNight = !!opts.night;
    var rawMeters = !!opts.rawMeters;
    var includeTerrace = typeof opts.includeTerrace === 'boolean' ? opts.includeTerrace : rawMeters;
    var internalScale = rawMeters ? 1.0 : DEFAULT_NORM_SCALE;
    var yShift = includeTerrace ? 0 : -PLINTH_BASE_Y;
    var mediumDist = typeof opts.mediumDistance === 'number' ? opts.mediumDistance : 14;
    var distantDist = typeof opts.distantDistance === 'number' ? opts.distantDistance : 32;

    var tex = createSandstoneTextures();
    var warmGlowTex = createGlowSpriteTexture('rgba(255, 228, 165, 1)', 'rgba(235, 130, 45, 0.32)');

    var stoneMat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 0.06,
      color: 0xB85D52,
      roughness: 0.72,
      metalness: 0.06
    });

    var trimMat = new THREE.MeshStandardMaterial({
      map: tex.map,
      color: 0x9E463F,
      roughness: 0.64,
      metalness: 0.12
    });

    var goldMat = new THREE.MeshStandardMaterial({
      color: 0xC89646,
      roughness: 0.38,
      metalness: 0.58
    });

    var plazaGraniteMat = new THREE.MeshStandardMaterial({
      color: 0x38343A,
      roughness: 0.72,
      metalness: 0.08
    });

    var plazaStepLightMat = new THREE.MeshStandardMaterial({
      color: 0x5E5456,
      roughness: 0.68,
      metalness: 0.06
    });

    var bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x4A3828,
      roughness: 0.4,
      metalness: 0.7
    });

    var flameCoreMat = new THREE.MeshBasicMaterial({
      color: 0xFFE29A
    });

    var flameSpriteMat = warmGlowTex
      ? new THREE.SpriteMaterial({
          map: warmGlowTex,
          color: 0xFFAE42,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      : null;

    var cyanMat = new THREE.LineBasicMaterial({
      color: 0x38D9F5,
      transparent: true,
      opacity: 0.0
    });

    var mats = {
      stone: stoneMat,
      trim: trimMat,
      gold: goldMat,
      plazaGranite: plazaGraniteMat,
      plazaStepLight: plazaStepLightMat,
      bronze: bronzeMat,
      flameCore: flameCoreMat,
      flameSpriteMat: flameSpriteMat,
      cyan: cyanMat
    };

    var sharedGeos = getSharedGeos(THREE);

    var monumentRoot = new THREE.Group();
    monumentRoot.name = opts.name || 'IndependenceMonument';

    var scaledBody = new THREE.Group();
    scaledBody.name = 'IndependenceMonumentBody';
    scaledBody.scale.setScalar(internalScale);

    var lod = new THREE.LOD();
    lod.name = 'IndependenceMonumentLOD';

    var closeBuilt = buildDetailLevel(THREE, 'close', mats, {
      shadows: opts.shadows,
      includeTerrace: includeTerrace,
      flameLight: opts.flameLight
    }, sharedGeos);

    lod.addLevel(closeBuilt.group, 0);

    if (!opts.singleLevel) {
      var medBuilt = buildDetailLevel(THREE, 'medium', mats, {
        shadows: opts.shadows,
        includeTerrace: includeTerrace,
        flameLight: false
      }, sharedGeos);
      var distBuilt = buildDetailLevel(THREE, 'distant', mats, {
        shadows: false,
        includeTerrace: includeTerrace,
        flameLight: false
      }, sharedGeos);
      lod.addLevel(medBuilt.group, mediumDist);
      lod.addLevel(distBuilt.group, distantDist);
    }

    scaledBody.add(lod);

    var outlineGroup = buildHoverOutline(THREE, cyanMat, yShift);
    scaledBody.add(outlineGroup);
    monumentRoot.add(scaledBody);

    var hotspotMeshes = [];
    var hotspotGroup = null;
    if (opts.hotspots !== false) {
      var hs = buildHotspotMarkers(THREE, rawMeters);
      hotspotGroup = hs.group;
      hotspotMeshes = hs.meshes;
      monumentRoot.add(hotspotGroup);
    }

    monumentRoot.userData = {
      id: 'independence-monument',
      independenceMonument: true,
      designVersion: 'vimean-ekareach-v3',
      rawMeters: rawMeters,
      includeTerrace: includeTerrace,
      internalScale: internalScale,
      lod: lod,
      baseLodDistances: [0, mediumDist, distantDist],
      materials: mats,
      outlineGroup: outlineGroup,
      hotspotGroup: hotspotGroup,
      hotspotMeshes: hotspotMeshes,
      flame: closeBuilt.flame,
      nagaCount: closeBuilt.stats.nagas,
      petalCount: closeBuilt.stats.petals,
      hoverActive: false,
      archiveNight: isNight
    };

    if (!opts.skipArchiveColorMode) {
      setIndependenceMonumentArchiveMode(monumentRoot, isNight);
    }
    return monumentRoot;
  }

  function updateIndependenceMonumentFlame(monument, elapsedSeconds) {
    if (!monument || !monument.userData || !monument.userData.flame) return;
    var flame = monument.userData.flame;
    var t = typeof elapsedSeconds === 'number' ? elapsedSeconds : 0;
    var flicker = 1.0 + Math.sin(t * 9.5) * 0.07 + Math.cos(t * 16.3) * 0.04;
    if (flame.mesh) flame.mesh.scale.set(1.0, flicker, 1.0);
    if (flame.sprite) flame.sprite.scale.set(3.3 * flicker, 3.3 * flicker, 1);
    if (flame.light) flame.light.intensity = 2.3 * flicker;
  }

  function setIndependenceMonumentHover(monument, hovered) {
    if (!monument || !monument.userData || !monument.userData.materials) return;
    var ud = monument.userData;
    var on = !!hovered;
    ud.hoverActive = on;
    if (ud.outlineGroup) ud.outlineGroup.visible = on;
    if (ud.materials.cyan) {
      ud.materials.cyan.opacity = on ? (ud.archiveNight ? 0.9 : 0.78) : 0.0;
    }
    if (ud.materials.gold) {
      ud.materials.gold.emissive.setHex(on ? 0xD4AF37 : (ud.archiveNight ? 0x5C3A14 : 0x000000));
      ud.materials.gold.emissiveIntensity = on ? 0.42 : (ud.archiveNight ? 0.28 : 0.0);
    }
  }

  function setIndependenceMonumentArchiveMode(monument, isNight) {
    if (!monument || !monument.userData || !monument.userData.materials) return;
    var ud = monument.userData;
    var mats = ud.materials;
    var night = !!isNight;
    ud.archiveNight = night;

    if (night) {
      mats.stone.color.setHex(0x8C433B);
      mats.stone.emissive.setHex(0x4A1D12);
      mats.stone.emissiveIntensity = 0.26;
      mats.trim.color.setHex(0x74332E);
      mats.trim.emissive.setHex(0x3B150E);
      mats.trim.emissiveIntensity = 0.22;
      mats.gold.color.setHex(0xD4A24C);
    } else {
      mats.stone.color.setHex(0xB85D52);
      mats.stone.emissive.setHex(0x000000);
      mats.stone.emissiveIntensity = 0.0;
      mats.trim.color.setHex(0x9E463F);
      mats.trim.emissive.setHex(0x000000);
      mats.trim.emissiveIntensity = 0.0;
      mats.gold.color.setHex(0xC89646);
    }

    setIndependenceMonumentHover(monument, ud.hoverActive);
  }

  function setIndependenceMonumentHotspotsVisible(monument, visible) {
    if (!monument || !monument.userData) return;
    var show = !!visible;
    var list = monument.userData.hotspotMeshes;
    if (Array.isArray(list)) {
      list.forEach(function (m) { m.visible = show; });
    }
  }

  function getIndependenceMonumentCameraTarget(monument) {
    var THREE = root.THREE;
    if (!THREE || !monument) return null;
    var scale = monument.scale ? Math.max(0.01, (monument.scale.x + monument.scale.y + monument.scale.z) / 3) : 1;
    var baseH = (monument.userData && monument.userData.rawMeters) ? 16.5 : 5.6;
    var radius = (monument.userData && monument.userData.rawMeters) ? 66 : 15.5;
    var worldPos = new THREE.Vector3();
    monument.getWorldPosition(worldPos);
    var target = new THREE.Vector3(worldPos.x, worldPos.y + baseH * scale, worldPos.z);
    var position = new THREE.Vector3(
      target.x + radius * 0.65 * scale,
      target.y + radius * 0.34 * scale,
      target.z + radius * 0.72 * scale
    );
    return { target: target, position: position };
  }

  function setIndependenceMonumentLODDistances(monument, scale) {
    if (!monument || !monument.userData || !monument.userData.lod) return;
    var lod = monument.userData.lod;
    var s = Math.max(0.01, Number(scale) || 1);
    if (lod.levels.length >= 2) lod.levels[1].distance = 30.0 * s;
    if (lod.levels.length >= 3) lod.levels[2].distance = 70.0 * s;
  }

  function replaceIndependenceMonument(scene, options) {
    var opts = options || {};
    if (!scene) return null;
    var name = opts.placeholderName || 'IndependenceMonument';
    var existing = scene.getObjectByName(name);
    var parent = (existing && existing.parent) || scene;
    var prevPos = existing ? existing.position.clone() : null;
    var prevRot = existing ? existing.rotation.clone() : null;
    var prevScale = existing ? existing.scale.clone() : null;
    var prevData = existing && existing.userData ? Object.assign({}, existing.userData) : {};

    if (existing) parent.remove(existing);

    var monument = createIndependenceMonument(opts);
    if (!monument) return null;

    if (prevPos) monument.position.copy(prevPos);
    if (prevRot) monument.rotation.copy(prevRot);
    if (prevScale) monument.scale.copy(prevScale);

    monument.userData = Object.assign({}, prevData, monument.userData);
    parent.add(monument);

    if (prevScale && typeof opts.mediumDistance !== 'number') {
      var averageScale = (prevScale.x + prevScale.y + prevScale.z) / 3;
      setIndependenceMonumentLODDistances(monument, averageScale);
    }
    return monument;
  }

  var api = {
    HOTSPOTS: HOTSPOTS,
    createSandstoneTextures: createSandstoneTextures,
    createGlowSpriteTexture: createGlowSpriteTexture,
    createIndependenceMonument: createIndependenceMonument,
    updateIndependenceMonumentFlame: updateIndependenceMonumentFlame,
    replaceIndependenceMonument: replaceIndependenceMonument,
    setIndependenceMonumentHover: setIndependenceMonumentHover,
    setIndependenceMonumentArchiveMode: setIndependenceMonumentArchiveMode,
    setIndependenceMonumentHotspotsVisible: setIndependenceMonumentHotspotsVisible,
    getIndependenceMonumentCameraTarget: getIndependenceMonumentCameraTarget,
    setIndependenceMonumentLODDistances: setIndependenceMonumentLODDistances
  };

  root.INDEPENDENCE_MONUMENT_HOTSPOTS = HOTSPOTS;
  root.CMCIndependenceMonument = api;
  root.createIndependenceMonument = createIndependenceMonument;
  root.updateIndependenceMonumentFlame = updateIndependenceMonumentFlame;
  root.replaceIndependenceMonument = replaceIndependenceMonument;
  root.setIndependenceMonumentHover = setIndependenceMonumentHover;
  root.setIndependenceMonumentArchiveMode = setIndependenceMonumentArchiveMode;
  root.setIndependenceMonumentHotspotsVisible = setIndependenceMonumentHotspotsVisible;
  root.getIndependenceMonumentCameraTarget = getIndependenceMonumentCameraTarget;
  root.setIndependenceMonumentLODDistances = setIndependenceMonumentLODDistances;
})(typeof window !== 'undefined' ? window : globalThis);
