/* ============================================================================
   KHMER TIME ARCHIVE — PHNOM PENH 3D & MODERN ERA DIORAMA
   INDEPENDENCE MONUMENT (VIMEAN EKAREACH) DETAIL PASS
   ---------------------------------------------------------------------------
   Offline Three.js r128-compatible global UMD module adapted from the
   IndependenceMonument.js detail pass patch.

   Global API (also exposed on window.CMCIndependenceMonument):
   - createIndependenceMonument(options)
   - replaceIndependenceMonument(scene, options)
   - setIndependenceMonumentHover(monument, hovered)
   - setIndependenceMonumentArchiveMode(monument, isNight)
   - setIndependenceMonumentHotspotsVisible(monument, visible)
   - getIndependenceMonumentCameraTarget(monument)
   - setIndependenceMonumentLODDistances(monument, scale)
   - INDEPENDENCE_MONUMENT_HOTSPOTS
============================================================================ */
(function (root) {
  'use strict';

  var HOTSPOT_CONTENT = Object.freeze([
    Object.freeze({
      id: 'design',
      title: 'DESIGN',
      position: Object.freeze([2.05, 6.8, 2.05]),
      text: 'The monument is built as a vertical tiered form, drawing on Khmer religious architectural language rather than a generic modern pillar.'
    }),
    Object.freeze({
      id: 'architect',
      title: 'ARCHITECT',
      position: Object.freeze([0, 3.3, 3.35]),
      text: 'The Independence Monument was designed by Cambodian architect Vann Molyvann.'
    }),
    Object.freeze({
      id: 'independence',
      title: 'INDEPENDENCE',
      position: Object.freeze([0, 8.8, 1.85]),
      text: 'The monument commemorates Cambodia\u2019s national independence.'
    }),
    Object.freeze({
      id: 'ornament',
      title: 'SCULPTURAL ORNAMENT',
      position: Object.freeze([2.25, 4.35, 2.25]),
      text: 'Repeated ornamental modules and naga-inspired forms emphasize the vertical rhythm of the tiers.'
    }),
    Object.freeze({
      id: 'ceremonies',
      title: 'NATIONAL CEREMONIES',
      position: Object.freeze([0, 1.15, 5.65]),
      text: 'The monument serves as a focal point for national commemorative events.'
    })
  ]);

  var sharedTextures = null;

  /* Deterministic PRNG so procedural reddish masonry stays visually stable. */
  function createSeededRandom(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ============================================================================
     TEXTURES
  ============================================================================ */

  function createStoneTextures(THREE) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { color: null, bump: null };
    }

    var size = 512;
    var rand = createSeededRandom(19581109);
    var colorCanvas = document.createElement('canvas');
    colorCanvas.width = colorCanvas.height = size;
    var c = null;
    try { c = colorCanvas.getContext('2d'); } catch (_) { c = null; }
    if (!c) return { color: null, bump: null };

    // Base reddish masonry stone
    c.fillStyle = '#8f4c34';
    c.fillRect(0, 0, size, size);

    // Mineral variation
    for (var i = 0; i < 1500; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var r = rand() * 16 + 2;
      var a = rand() * 0.075;
      var warm = rand() > 0.45;
      c.fillStyle = warm
        ? 'rgba(216,164,126,' + (a * 0.65).toFixed(4) + ')'
        : 'rgba(58,24,16,' + a.toFixed(4) + ')';
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }

    // Subtle horizontal stone courses
    c.strokeStyle = 'rgba(52,22,14,0.18)';
    for (var cy = 8; cy < size; cy += 22 + rand() * 20) {
      c.lineWidth = 1 + rand() * 2;
      c.beginPath();
      c.moveTo(0, cy);
      c.lineTo(size, cy);
      c.stroke();
    }

    // Sparse vertical joints
    c.strokeStyle = 'rgba(52,22,14,0.08)';
    for (var cx = 16; cx < size; cx += 54 + rand() * 48) {
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(cx, 0);
      c.lineTo(cx, size);
      c.stroke();
    }

    var color = new THREE.CanvasTexture(colorCanvas);
    if ('colorSpace' in color && THREE.SRGBColorSpace) {
      color.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding !== undefined) {
      color.encoding = THREE.sRGBEncoding;
    }
    color.wrapS = THREE.RepeatWrapping;
    color.wrapT = THREE.RepeatWrapping;
    color.anisotropy = 4;

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = bumpCanvas.height = size;
    var b = null;
    try { b = bumpCanvas.getContext('2d'); } catch (_) { b = null; }
    var bump = null;
    if (b) {
      b.fillStyle = '#808080';
      b.fillRect(0, 0, size, size);
      for (var j = 0; j < 9000; j++) {
        var bx = rand() * size;
        var by = rand() * size;
        var bw = rand() * 2.2 + 0.4;
        var bh = rand() * 2.2 + 0.4;
        var g = Math.floor(95 + rand() * 85);
        b.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',0.16)';
        b.fillRect(bx, by, bw, bh);
      }
      bump = new THREE.CanvasTexture(bumpCanvas);
      bump.wrapS = THREE.RepeatWrapping;
      bump.wrapT = THREE.RepeatWrapping;
    }

    return { color: color, bump: bump };
  }

  function createMaterials(THREE, isNight) {
    if (!sharedTextures) {
      sharedTextures = createStoneTextures(THREE);
    }

    var stoneParams = {
      color: isNight ? 0x6f3b2a : 0xa5654a,
      roughness: 0.94,
      metalness: 0.02
    };
    if (sharedTextures.color) stoneParams.map = sharedTextures.color;
    if (sharedTextures.bump) {
      stoneParams.bumpMap = sharedTextures.bump;
      stoneParams.bumpScale = 0.02;
    }

    var stone = new THREE.MeshStandardMaterial(stoneParams);
    var stoneDark = stone.clone();
    stoneDark.color.setHex(isNight ? 0x4d281c : 0x7c422e);

    // Subtle archive gold highlight — finial tip accent, NOT primary building masonry
    var gold = new THREE.MeshStandardMaterial({
      color: 0xC8A24A,
      emissive: 0xC8A24A,
      emissiveIntensity: isNight ? 0.65 : 0.18,
      roughness: 0.38,
      metalness: 0.30
    });

    // Dedicated hotspot marker gold so hovering/highlighting individual nodes works cleanly
    var hotspotGold = new THREE.MeshStandardMaterial({
      color: 0xDFB35C,
      emissive: 0xC8A24A,
      emissiveIntensity: isNight ? 0.85 : 0.42,
      roughness: 0.28,
      metalness: 0.35
    });

    var cyan = new THREE.LineBasicMaterial({
      color: 0x5FD6E0,
      transparent: true,
      opacity: 0.0,
      depthTest: true
    });

    return {
      stone: stone,
      stoneDark: stoneDark,
      gold: gold,
      hotspotGold: hotspotGold,
      cyan: cyan
    };
  }

  /* ============================================================================
     HELPERS
  ============================================================================ */

  function addMesh(THREE, parent, geometry, material, x, y, z, ry) {
    var mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (ry) mesh.rotation.y = ry;
    parent.add(mesh);
    return mesh;
  }

  function enableShadows(object, allowShadows) {
    var cast = allowShadows !== false;
    object.traverse(function (child) {
      if (child.isMesh) {
        child.castShadow = cast;
        child.receiveShadow = cast;
      }
    });
  }

  function disposeObject(object) {
    object.traverse(function (child) {
      if (child.geometry && typeof child.geometry.dispose === 'function') {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(function (m) {
            if (m && typeof m.dispose === 'function') m.dispose();
          });
        } else if (typeof child.material.dispose === 'function') {
          child.material.dispose();
        }
      }
    });
  }

  function findObject(rootObj, predicate) {
    var found = null;
    rootObj.traverse(function (obj) {
      if (!found && predicate(obj)) found = obj;
    });
    return found;
  }

  /* ============================================================================
     NAGA / SCULPTURAL MODULE
  ============================================================================ */

  function createNaga(THREE, materials, detail) {
    var g = new THREE.Group();
    var seg = detail === 'close' ? 10 : 6;

    addMesh(THREE, g, new THREE.CylinderGeometry(0.045, 0.08, 0.42, seg), materials.stone, 0, 0.21, 0);
    addMesh(THREE, g, new THREE.CylinderGeometry(0.065, 0.065, 0.045, seg), materials.stoneDark, 0, 0.44, 0);

    if (detail !== 'distant') {
      var neck = addMesh(THREE, g, new THREE.CylinderGeometry(0.03, 0.045, 0.2, 6), materials.stone, 0, 0.52, 0.05);
      neck.rotation.x = 0.5;
      addMesh(THREE, g, new THREE.BoxGeometry(0.085, 0.11, 0.16), materials.stone, 0, 0.61, 0.11);
      addMesh(THREE, g, new THREE.BoxGeometry(0.05, 0.045, 0.10), materials.stone, 0, 0.585, 0.20);
    }

    if (detail === 'close') {
      addMesh(THREE, g, new THREE.ConeGeometry(0.016, 0.08, 5), materials.stoneDark, 0, 0.69, 0.08);
      addMesh(THREE, g, new THREE.ConeGeometry(0.013, 0.065, 5), materials.stoneDark, -0.035, 0.675, 0.075);
      addMesh(THREE, g, new THREE.ConeGeometry(0.013, 0.065, 5), materials.stoneDark, 0.035, 0.675, 0.075);
    }

    return g;
  }

  function addNagasToTier(THREE, tierGroup, materials, width, height, detail) {
    var corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    var scale = THREE.MathUtils.clamp(width / 5.2, 0.5, 1.15);

    corners.forEach(function (pair) {
      var sx = pair[0];
      var sz = pair[1];
      var naga = createNaga(THREE, materials, detail);
      naga.scale.setScalar(scale);
      naga.position.set(
        sx * width * 0.43,
        height * 0.5 + height * 0.08,
        sz * width * 0.43
      );
      naga.rotation.y = Math.atan2(sz, sx);
      tierGroup.add(naga);
    });
  }

  /* ============================================================================
     TIER MODULE
  ============================================================================ */

  function addTierPanels(THREE, group, width, height, materials) {
    var coreW = width * 0.72;
    for (var i = 0; i < 4; i++) {
      var holder = new THREE.Group();
      holder.rotation.y = (Math.PI / 2) * i;
      addMesh(THREE, holder, new THREE.BoxGeometry(coreW * 0.46, height * 0.58, 0.05), materials.stoneDark, 0, 0, coreW * 0.5 + 0.02);
      addMesh(THREE, holder, new THREE.BoxGeometry(width * 0.12, height * 0.52, 0.05), materials.stoneDark, 0, 0, width * 0.58 + 0.02);
      group.add(holder);
    }
  }

  function addTierFins(THREE, group, width, height, materials) {
    for (var i = 0; i < 4; i++) {
      var holder = new THREE.Group();
      holder.rotation.y = (Math.PI / 2) * i;
      for (var f = -1; f <= 1; f++) {
        addMesh(THREE, holder, new THREE.BoxGeometry(width * 0.02, height * 0.5, 0.05), materials.stoneDark, f * width * 0.05, 0, width * 0.58 + 0.045);
      }
      group.add(holder);
    }
  }

  function createTier(THREE, materials, config, detail) {
    var width = config.width;
    var height = config.height;
    var g = new THREE.Group();
    var coreW = width * 0.72;

    // Central recessed core
    addMesh(THREE, g, new THREE.BoxGeometry(coreW, height, coreW), materials.stone, 0, 0, 0);

    // Cardinal projections
    var projW = width * 0.22;
    var projD = width * 0.36;
    var projH = height * 0.94;
    for (var i = 0; i < 4; i++) {
      var holder = new THREE.Group();
      holder.rotation.y = (Math.PI / 2) * i;
      addMesh(THREE, holder, new THREE.BoxGeometry(projW, projH, projD), materials.stone, 0, 0, width * 0.40);
      g.add(holder);
    }

    // Corner masses
    var cornerW = width * 0.17;
    var cornerH = height * 0.92;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pair) {
      addMesh(THREE, g, new THREE.BoxGeometry(cornerW, cornerH, cornerW), materials.stone, pair[0] * width * 0.37, 0, pair[1] * width * 0.37);
    });

    // Base band & stepped cornice overhangs
    addMesh(THREE, g, new THREE.BoxGeometry(width * 1.02, height * 0.075, width * 1.02), materials.stoneDark, 0, -height * 0.5 + height * 0.04, 0);
    addMesh(THREE, g, new THREE.BoxGeometry(width * 1.08, height * 0.09, width * 1.08), materials.stone, 0, height * 0.5 + height * 0.045, 0);
    addMesh(THREE, g, new THREE.BoxGeometry(width * 0.98, height * 0.055, width * 0.98), materials.stoneDark, 0, height * 0.5 + height * 0.09 + height * 0.028, 0);

    if (detail !== 'distant') addTierPanels(THREE, g, width, height, materials);
    if (detail === 'close') addTierFins(THREE, g, width, height, materials);

    return g;
  }

  /* ============================================================================
     BASE PLATFORM & CEREMONIAL STAIRS
  ============================================================================ */

  function buildBase(THREE, group, materials, detail, outlineData) {
    addMesh(THREE, group, new THREE.CylinderGeometry(7.1, 7.6, 0.5, 8), materials.stoneDark, 0, 0.25, 0);
    addMesh(THREE, group, new THREE.CylinderGeometry(6.1, 6.6, 0.55, 8), materials.stone, 0, 0.75, 0);
    addMesh(THREE, group, new THREE.CylinderGeometry(5.2, 5.7, 0.35, 8), materials.stoneDark, 0, 1.10, 0);

    outlineData.push({ y: 0.55, width: 14.4 }, { y: 1.05, width: 12.5 });

    for (var i = 0; i < 4; i++) {
      var stair = new THREE.Group();
      stair.rotation.y = (Math.PI / 2) * i;
      for (var s = 0; s < 3; s++) {
        addMesh(
          THREE,
          stair,
          new THREE.BoxGeometry(2.6 - s * 0.4, 0.16, 1.05 - s * 0.18),
          materials.stone,
          0,
          0.08 + s * 0.16,
          5.35 - s * 0.45
        );
      }
      group.add(stair);
    }

    if (detail !== 'distant') {
      for (var p = 0; p < 8; p++) {
        var a = p * Math.PI * 0.25 + Math.PI / 8;
        var post = addMesh(
          THREE,
          group,
          new THREE.BoxGeometry(0.22, 0.75, 0.22),
          materials.stoneDark,
          Math.cos(a) * 6.5,
          0.95,
          Math.sin(a) * 6.5
        );
        post.rotation.y = -a;
      }
    }
  }

  /* ============================================================================
     UPPER TERMINATION — LOTUS-BUD LATHE FINIAL (REPLACES CONE)
  ============================================================================ */

  function buildFinial(THREE, parent, materials, startY, detail, outlineData) {
    var y = startY;
    var rings = [
      { r: 1.30, h: 0.45 },
      { r: 1.00, h: 0.40 },
      { r: 0.76, h: 0.36 },
      { r: 0.55, h: 0.32 }
    ];

    rings.forEach(function (ring) {
      addMesh(THREE, parent, new THREE.CylinderGeometry(ring.r * 0.92, ring.r, ring.h, 8), materials.stone, 0, y + ring.h * 0.5, 0);
      addMesh(THREE, parent, new THREE.CylinderGeometry(ring.r * 1.03, ring.r * 1.03, ring.h * 0.12, 8), materials.stoneDark, 0, y + ring.h, 0);
      y += ring.h + ring.h * 0.08;
      outlineData.push({ y: y, width: ring.r * 2.1 });
    });

    var pts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.40, 0.02),
      new THREE.Vector2(0.52, 0.14),
      new THREE.Vector2(0.46, 0.36),
      new THREE.Vector2(0.32, 0.66),
      new THREE.Vector2(0.18, 0.94),
      new THREE.Vector2(0.08, 1.15),
      new THREE.Vector2(0.001, 1.30)
    ];
    addMesh(THREE, parent, new THREE.LatheGeometry(pts, detail === 'close' ? 26 : 14), materials.stone, 0, y, 0);

    [
      { h: 0.22, r: 0.52 },
      { h: 0.50, r: 0.42 },
      { h: 0.78, r: 0.28 }
    ].forEach(function (ring) {
      addMesh(THREE, parent, new THREE.CylinderGeometry(ring.r * 1.03, ring.r * 1.03, 0.045, 16), materials.stoneDark, 0, y + ring.h, 0);
    });

    // Small gold archival accent at the tip
    addMesh(THREE, parent, new THREE.SphereGeometry(0.075, 12, 12), materials.gold, 0, y + 1.34, 0);
    outlineData.push({ y: y + 0.7, width: 1.2 });
  }

  /* ============================================================================
     MONUMENT LOD LEVEL BUILDER
  ============================================================================ */

  function buildMonumentLevel(THREE, materials, detail, allowShadows) {
    var g = new THREE.Group();
    g.name = 'IndependenceMonument_' + detail;
    g.userData.outlineData = [];

    buildBase(THREE, g, materials, detail, g.userData.outlineData);

    var tiers = [
      { width: 5.0, height: 2.20 },
      { width: 4.2, height: 1.85 },
      { width: 3.4, height: 1.50 },
      { width: 2.7, height: 1.20 },
      { width: 2.0, height: 0.95 },
      { width: 1.4, height: 0.75 }
    ];

    var y = 1.15;
    var maxNagaTier = detail === 'close' ? 4 : detail === 'medium' ? 3 : 0;

    tiers.forEach(function (tierConfig, index) {
      var tier = createTier(THREE, materials, tierConfig, detail);
      tier.position.y = y + tierConfig.height * 0.5;
      g.add(tier);

      g.userData.outlineData.push({
        y: y + tierConfig.height + tierConfig.height * 0.09,
        width: tierConfig.width * 1.08
      });

      if (index < maxNagaTier) {
        addNagasToTier(THREE, tier, materials, tierConfig.width, tierConfig.height, detail);
      }

      y += tierConfig.height * 1.07;
    });

    buildFinial(THREE, g, materials, y, detail, g.userData.outlineData);
    enableShadows(g, allowShadows);
    return g;
  }

  /* ============================================================================
     HOVER OUTLINE & EDUCATIONAL HOTSPOTS
  ============================================================================ */

  function addHoverOutline(THREE, rootObj, sourceGroup, materials) {
    var outlineGroup = new THREE.Group();
    outlineGroup.name = 'IndependenceMonumentHoverOutline';
    outlineGroup.visible = false;

    var outlineData = sourceGroup.userData.outlineData || [];
    outlineData.forEach(function (item) {
      var geo = new THREE.BoxGeometry(item.width, 0.06, item.width);
      var edges = new THREE.EdgesGeometry(geo);
      geo.dispose();
      var line = new THREE.LineSegments(edges, materials.cyan);
      line.position.y = item.y;
      line.raycast = function () {};
      outlineGroup.add(line);
    });

    rootObj.add(outlineGroup);
    rootObj.userData.outlineGroup = outlineGroup;
  }

  function addHotspots(THREE, rootObj, materials) {
    var group = new THREE.Group();
    group.name = 'IndependenceMonumentHotspots';
    var markers = [];

    HOTSPOT_CONTENT.forEach(function (item) {
      var marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        materials.hotspotGold
      );
      marker.position.fromArray(item.position);
      marker.visible = false;
      marker.name = 'IndependenceHotspot_' + item.id;
      marker.userData = {
        hotspot: true,
        monumentHotspot: true,
        id: item.id,
        title: item.title,
        text: item.text
      };
      group.add(marker);
      markers.push(marker);
    });

    rootObj.add(group);
    rootObj.userData.hotspotGroup = group;
    rootObj.userData.hotspotMeshes = markers;
  }

  /* ============================================================================
     PUBLIC API
  ============================================================================ */

  function createIndependenceMonument(options) {
    var THREE = root.THREE;
    if (!THREE) return null;
    var opts = options || {};
    var isNight = !!opts.night;
    var allowShadows = opts.shadows !== false;
    var materials = createMaterials(THREE, isNight);

    var monumentRoot = new THREE.Group();
    monumentRoot.name = opts.name || 'IndependenceMonument';

    var lod = new THREE.LOD();
    lod.name = 'IndependenceMonumentLOD';

    var close = buildMonumentLevel(THREE, materials, 'close', allowShadows);
    var medium = buildMonumentLevel(THREE, materials, 'medium', allowShadows);
    var distant = buildMonumentLevel(THREE, materials, 'distant', allowShadows);

    lod.addLevel(close, 0);
    lod.addLevel(medium, typeof opts.mediumDistance === 'number' ? opts.mediumDistance : 30);
    lod.addLevel(distant, typeof opts.distantDistance === 'number' ? opts.distantDistance : 85);

    monumentRoot.add(lod);
    addHoverOutline(THREE, monumentRoot, close, materials);

    if (opts.hotspots !== false) {
      addHotspots(THREE, monumentRoot, materials);
    } else {
      monumentRoot.userData.hotspotMeshes = [];
    }

    var goldMeshes = [];
    monumentRoot.traverse(function (child) {
      if (child.isMesh && child.material === materials.gold) {
        goldMeshes.push(child);
      }
    });

    monumentRoot.userData.independenceMonument = true;
    monumentRoot.userData.lod = lod;
    monumentRoot.userData.materials = materials;
    monumentRoot.userData.goldMeshes = goldMeshes;
    monumentRoot.userData.hoverActive = false;
    monumentRoot.userData.archiveNight = isNight;
    monumentRoot.userData.hotspotsContent = HOTSPOT_CONTENT;

    setIndependenceMonumentArchiveMode(monumentRoot, isNight);
    return monumentRoot;
  }

  function setIndependenceMonumentHover(monument, hovered) {
    var ud = monument && monument.userData;
    if (!ud || !ud.independenceMonument) return;

    ud.hoverActive = !!hovered;
    if (ud.outlineGroup) ud.outlineGroup.visible = ud.hoverActive;
    if (ud.materials && ud.materials.cyan) {
      ud.materials.cyan.opacity = ud.hoverActive ? 0.85 : 0.0;
    }

    var night = !!ud.archiveNight;
    var target = ud.hoverActive ? (night ? 0.95 : 0.55) : (night ? 0.65 : 0.18);
    if (ud.materials && ud.materials.gold) {
      ud.materials.gold.emissiveIntensity = target;
    }
  }

  function setIndependenceMonumentArchiveMode(monument, isNight) {
    var ud = monument && monument.userData;
    var m = ud && ud.materials;
    if (!ud || !m || !ud.independenceMonument) return;

    var night = !!isNight;
    ud.archiveNight = night;

    m.stone.color.setHex(night ? 0x6f3b2a : 0xa5654a);
    m.stone.emissive.setHex(night ? 0x180904 : 0x000000);
    m.stone.emissiveIntensity = night ? 0.22 : 0.0;

    m.stoneDark.color.setHex(night ? 0x4d281c : 0x7c422e);
    m.stoneDark.emissive.setHex(night ? 0x110502 : 0x000000);
    m.stoneDark.emissiveIntensity = night ? 0.18 : 0.0;

    m.gold.emissiveIntensity = night ? 0.65 : 0.18;
    if (m.hotspotGold) {
      m.hotspotGold.emissiveIntensity = night ? 0.88 : 0.42;
    }
    if (m.cyan) {
      m.cyan.color.setHex(night ? 0x5FD6E0 : 0x1D6E73);
    }

    setIndependenceMonumentHover(monument, ud.hoverActive);
  }

  function setIndependenceMonumentHotspotsVisible(monument, visible) {
    var group = monument && monument.userData && monument.userData.hotspotGroup;
    if (!group) return;
    var show = !!visible;
    group.traverse(function (child) {
      if (child.userData && child.userData.monumentHotspot) {
        child.visible = show;
      }
    });
  }

  function getIndependenceMonumentCameraTarget(monument) {
    var THREE = root.THREE;
    if (!THREE || !monument) return null;
    var box = new THREE.Box3().setFromObject(monument);
    var center = box.getCenter(new THREE.Vector3());
    var size = box.getSize(new THREE.Vector3());
    var h = Math.max(size.y, 1);

    return {
      position: center.clone().add(new THREE.Vector3(h * 1.9, h * 1.25, h * 1.9)),
      target: center.clone().add(new THREE.Vector3(0, h * 0.08, 0)),
      minDistance: Math.max(1.8, h * 1.45),
      maxDistance: Math.max(14, h * 10)
    };
  }

  function setIndependenceMonumentLODDistances(monument, scale) {
    var lod = monument && monument.userData && monument.userData.lod;
    if (!lod || !lod.levels) return;
    var s = Math.max(0.001, typeof scale === 'number' ? scale : 1);
    lod.levels.forEach(function (level, index) {
      if (index === 0) level.distance = 0;
      else if (index === 1) level.distance = 30 * s;
      else level.distance = 85 * s;
    });
  }

  function replaceIndependenceMonument(scene, options) {
    var opts = options || {};
    var old = opts.oldObject || null;

    if (!old && opts.placeholderName) {
      old = findObject(scene, function (obj) { return obj.name === opts.placeholderName; });
    }
    if (!old && opts.placeholderId) {
      old = findObject(scene, function (obj) {
        return obj.userData && (obj.userData.id === opts.placeholderId || obj.userData.hotspotId === opts.placeholderId);
      });
    }
    if (!old) {
      old = findObject(scene, function (obj) {
        return /independence.*monument/i.test(obj.name || '') ||
          /independence.*monument/i.test((obj.userData && obj.userData.id) || '') ||
          /independence.*monument/i.test((obj.userData && obj.userData.hotspotId) || '');
      });
    }

    if (!old) return null;

    var parent = old.parent || scene;
    var monument = createIndependenceMonument(opts);
    if (!monument) return null;

    monument.position.copy(old.position);
    monument.quaternion.copy(old.quaternion);
    monument.scale.copy(old.scale);

    var preserved = Object.assign({}, old.userData);
    var monumentInternals = Object.assign({}, monument.userData);
    monument.userData = Object.assign({}, preserved, monumentInternals);
    monument.userData.id = preserved.id || preserved.hotspotId || 'independence_monument';
    monument.userData.originalPlaceholderUserData = preserved;

    parent.add(monument);
    parent.remove(old);
    disposeObject(old);

    if (typeof opts.mediumDistance !== 'number' && typeof opts.distantDistance !== 'number') {
      var averageScale = (monument.scale.x + monument.scale.y + monument.scale.z) / 3 || 1;
      setIndependenceMonumentLODDistances(monument, averageScale);
    }

    return monument;
  }

  var api = Object.freeze({
    HOTSPOTS: HOTSPOT_CONTENT,
    createIndependenceMonument: createIndependenceMonument,
    replaceIndependenceMonument: replaceIndependenceMonument,
    setIndependenceMonumentHover: setIndependenceMonumentHover,
    setIndependenceMonumentArchiveMode: setIndependenceMonumentArchiveMode,
    setIndependenceMonumentHotspotsVisible: setIndependenceMonumentHotspotsVisible,
    getIndependenceMonumentCameraTarget: getIndependenceMonumentCameraTarget,
    setIndependenceMonumentLODDistances: setIndependenceMonumentLODDistances
  });

  root.CMCIndependenceMonument = api;
  root.INDEPENDENCE_MONUMENT_HOTSPOTS = HOTSPOT_CONTENT;
  root.createIndependenceMonument = createIndependenceMonument;
  root.replaceIndependenceMonument = replaceIndependenceMonument;
  root.setIndependenceMonumentHover = setIndependenceMonumentHover;
  root.setIndependenceMonumentArchiveMode = setIndependenceMonumentArchiveMode;
  root.setIndependenceMonumentHotspotsVisible = setIndependenceMonumentHotspotsVisible;
  root.getIndependenceMonumentCameraTarget = getIndependenceMonumentCameraTarget;
  root.setIndependenceMonumentLODDistances = setIndependenceMonumentLODDistances;
})(typeof window !== 'undefined' ? window : globalThis);
