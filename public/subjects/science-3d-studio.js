/* ============================================================================
   CREATIVE MINDS CAMBODIA — SCIENCE SECTION
   NOVA3D PARAMETRIC MODEL STUDIO & .OBJ EXPORTER
   ---------------------------------------------------------------------------
   Offline Three.js r128-compatible global UMD module. Zero external CDNs.
   Builds parametric 3D science/engineering assemblies in real time, supports
   physically based material inspection (roughness, metalness, emission,
   wireframe topology), environment lighting, and valid Wavefront .OBJ export.
============================================================================ */
(function (root) {
  'use strict';

  var MODELS = Object.freeze({
    drone: Object.freeze({
      id: 'drone',
      name: 'Apex Drone',
      domain: 'AERODYNAMICS & ROBOTICS',
      concept: 'Four ducted quad-rotor blades spin in opposing clockwise and counter-clockwise pairs so angular momentum cancels out, keeping the airframe stable without a tail rotor.',
      primitives: 'Box, Cone, Cylinder, Torus, Sphere',
      observePrompt: 'Toggle Wireframe Overlay and watch adjacent rotors spin in opposite directions to balance yaw torque.'
    }),
    core: Object.freeze({
      id: 'core',
      name: 'Fusion Core',
      domain: 'PLASMA & ENERGY PHYSICS',
      concept: 'Experimental fusion reactors use multi-axis magnetic coils to suspend superheated plasma away from solid walls, modeling how stars fuse light nuclei to release energy.',
      primitives: 'Icosahedron, Octahedron, Torus, Cylinder, Box, Sphere',
      observePrompt: 'Adjust Glow Intensity to observe emissive energy scaling independently of metallic containment rings.'
    }),
    satellite: Object.freeze({
      id: 'satellite',
      name: 'Orbital Sat',
      domain: 'SPACE & ORBITAL SYSTEMS',
      concept: 'Communication satellites pair photovoltaic solar arrays for continuous orbital power with a parabolic dish that focuses faint radio waves onto a central feed horn.',
      primitives: 'Cylinder, Partial Sphere, Box, Plane Grid, Cone',
      observePrompt: 'Switch to Deep Space lighting and lower Roughness to compare directional sunlight reflections on the dish and thermal foil.'
    }),
    crystal: Object.freeze({
      id: 'crystal',
      name: 'Prism Monolith',
      domain: 'MINERALOGY & OPTICS',
      concept: 'Natural quartz and beryl crystals grow in hexagonal prismatic habits driven by repeating atomic lattices, refracting and channeling light through faceted planes.',
      primitives: 'Hexagonal & Pentagonal Prisms (Cylinder), Torus',
      observePrompt: 'Compare Titanium vs. Cyber materials with Wireframe enabled to see how 6-sided rotational symmetry reduces polygon cost.'
    })
  });

  var MODEL_ORDER = Object.freeze(['drone', 'core', 'satellite', 'crystal']);

  var PALETTES = Object.freeze({
    cyber: Object.freeze({
      label: 'Cyber',
      primary: 0x181e2b,
      secondary: 0x0ea5e9,
      accent: 0xec4899,
      glow: 0x06b6d4,
      glowAlt: 0xa855f7
    }),
    gold: Object.freeze({
      label: 'Titanium',
      primary: 0xd4af37,
      secondary: 0x27272a,
      accent: 0xffe066,
      glow: 0xfbbf24,
      glowAlt: 0xf59e0b
    }),
    stealth: Object.freeze({
      label: 'Obsidian',
      primary: 0x0f172a,
      secondary: 0x334155,
      accent: 0xef4444,
      glow: 0xdc2626,
      glowAlt: 0xff0055
    })
  });

  var ENVIRONMENTS = Object.freeze({
    studio: Object.freeze({
      label: 'Studio Neon',
      bg: 0x070b14,
      fogDensity: 0.036,
      ambientColor: 0x1e293b,
      ambientIntensity: 1.35,
      keyColor: 0x60a5fa,
      keyIntensity: 2.35,
      fillColor: 0xf43f5e,
      fillIntensity: 2.8,
      rimColor: 0x38bdf8,
      rimIntensity: 3.6,
      diskColor: 0x090d16,
      ringColor: 0x38bdf8,
      showGrid: true,
      showDisk: true
    }),
    deepspace: Object.freeze({
      label: 'Deep Space',
      bg: 0x020408,
      fogDensity: 0.024,
      ambientColor: 0x0f172a,
      ambientIntensity: 0.5,
      keyColor: 0xa5b4fc,
      keyIntensity: 2.6,
      fillColor: 0x06b6d4,
      fillIntensity: 2.0,
      rimColor: 0x67e8f9,
      rimIntensity: 3.2,
      diskColor: 0x050811,
      ringColor: 0x0ea5e9,
      showGrid: false,
      showDisk: false
    }),
    lab: Object.freeze({
      label: 'Lab Daylight',
      bg: 0xdce7ef,
      fogDensity: 0.018,
      ambientColor: 0xffffff,
      ambientIntensity: 1.55,
      keyColor: 0xfff8eb,
      keyIntensity: 2.05,
      fillColor: 0x38bdf8,
      fillIntensity: 1.35,
      rimColor: 0x0891b2,
      rimIntensity: 1.5,
      diskColor: 0xc5d4df,
      ringColor: 0x08758b,
      showGrid: true,
      showDisk: true
    })
  });

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* ==========================================================================
     MATERIAL FACTORY (with explicit roles so sliders don't overwrite glass)
  ========================================================================== */

  function createModelMaterials(THREE, opts) {
    var themeKey = PALETTES[opts.theme] ? opts.theme : 'cyber';
    var pal = PALETTES[themeKey];
    var roughness = clamp(typeof opts.roughness === 'number' ? opts.roughness : 0.3, 0, 1);
    var metalness = clamp(typeof opts.metalness === 'number' ? opts.metalness : 0.8, 0, 1);
    var emissive = clamp(typeof opts.emissive === 'number' ? opts.emissive : 1.5, 0, 4);
    var wireframe = !!opts.wireframe;

    var primaryMat = new THREE.MeshStandardMaterial({
      color: pal.primary,
      roughness: roughness,
      metalness: metalness,
      wireframe: wireframe
    });
    primaryMat.userData = { role: 'primary' };

    var secondaryMat = new THREE.MeshStandardMaterial({
      color: pal.secondary,
      roughness: clamp(roughness + 0.1, 0, 1),
      metalness: clamp(metalness - 0.2, 0, 1),
      wireframe: wireframe
    });
    secondaryMat.userData = { role: 'secondary' };

    var emissiveMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: pal.glow,
      emissiveIntensity: emissive,
      roughness: 0.12,
      metalness: 0.1,
      wireframe: wireframe
    });
    emissiveMat.userData = { role: 'emissive', glowScale: 1.0 };

    var secondaryEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: pal.glowAlt,
      emissiveIntensity: emissive * 1.2,
      roughness: 0.2,
      metalness: 0.1,
      wireframe: wireframe
    });
    secondaryEmissiveMat.userData = { role: 'emissiveAlt', glowScale: 1.2 };

    // Three.js r128-safe translucent crystalline/visor material
    var glassMat = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.78,
      wireframe: wireframe
    });
    glassMat.userData = { role: 'glass' };

    var solarMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.12,
      metalness: 0.88,
      wireframe: true
    });
    solarMat.userData = { role: 'solar' };

    var list = [primaryMat, secondaryMat, emissiveMat, secondaryEmissiveMat, glassMat, solarMat];
    return {
      primaryMat: primaryMat,
      secondaryMat: secondaryMat,
      emissiveMat: emissiveMat,
      secondaryEmissiveMat: secondaryEmissiveMat,
      glassMat: glassMat,
      solarMat: solarMat,
      list: list
    };
  }

  function applyMaterialParams(materialSet, opts) {
    if (!materialSet || !materialSet.list) return;
    var roughness = clamp(typeof opts.roughness === 'number' ? opts.roughness : 0.3, 0, 1);
    var metalness = clamp(typeof opts.metalness === 'number' ? opts.metalness : 0.8, 0, 1);
    var emissive = clamp(typeof opts.emissive === 'number' ? opts.emissive : 1.5, 0, 4);
    var wireframe = !!opts.wireframe;

    materialSet.list.forEach(function (mat) {
      var role = mat.userData && mat.userData.role;
      if (role === 'primary') {
        mat.roughness = roughness;
        mat.metalness = metalness;
        mat.wireframe = wireframe;
      } else if (role === 'secondary') {
        mat.roughness = clamp(roughness + 0.1, 0, 1);
        mat.metalness = clamp(metalness - 0.2, 0, 1);
        mat.wireframe = wireframe;
      } else if (role === 'emissive' || role === 'emissiveAlt') {
        var scale = (mat.userData && mat.userData.glowScale) || 1;
        mat.emissiveIntensity = emissive * scale;
        mat.wireframe = wireframe;
      } else if (role === 'glass') {
        mat.wireframe = wireframe;
      } else if (role === 'solar') {
        // Keep photovoltaic grid lattice visible in both solid and wireframe views
        mat.wireframe = true;
      }
    });
  }

  /* ==========================================================================
     PROCEDURAL 3D MODEL BUILDERS
  ========================================================================== */

  function buildCyberDrone(THREE, parent, mats) {
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 3.2, 3, 2, 4), mats.primaryMat);
    body.name = 'drone_fuselage';
    body.castShadow = true;
    parent.add(body);

    var visor = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4), mats.glassMat);
    visor.name = 'drone_visor';
    visor.rotation.x = Math.PI / 2;
    visor.position.set(0, 0.35, 0.9);
    visor.scale.set(1.2, 1.2, 0.6);
    parent.add(visor);

    var sensor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), mats.emissiveMat);
    sensor.name = 'drone_optic_sensor';
    sensor.position.set(0, 0.3, 1.0);
    parent.add(sensor);

    var armAngles = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
    armAngles.forEach(function (angle, idx) {
      var armGroup = new THREE.Group();
      armGroup.rotation.y = angle;

      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 2.3), mats.secondaryMat);
      arm.name = 'drone_arm_' + idx;
      arm.position.set(0, 0.1, 1.4);
      arm.castShadow = true;
      armGroup.add(arm);

      var pod = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.35, 24, 1, true), mats.primaryMat);
      pod.name = 'drone_duct_' + idx;
      pod.position.set(0, 0.2, 2.5);
      pod.castShadow = true;
      armGroup.add(pod);

      var glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 24), mats.emissiveMat);
      glowRing.name = 'drone_ring_' + idx;
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(0, 0.2, 2.5);
      armGroup.add(glowRing);

      var bladeGroup = new THREE.Group();
      bladeGroup.position.set(0, 0.2, 2.5);
      bladeGroup.name = 'rotor_' + idx;

      var bladeGeo = new THREE.BoxGeometry(1.2, 0.02, 0.12);
      var blade1 = new THREE.Mesh(bladeGeo, mats.secondaryMat);
      blade1.name = 'drone_blade_a_' + idx;
      var blade2 = new THREE.Mesh(bladeGeo, mats.secondaryMat);
      blade2.name = 'drone_blade_b_' + idx;
      blade2.rotation.y = Math.PI / 2;
      bladeGroup.add(blade1, blade2);

      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12), mats.emissiveMat);
      hub.name = 'drone_hub_' + idx;
      bladeGroup.add(hub);

      armGroup.add(bladeGroup);
      parent.add(armGroup);
    });

    [-0.45, 0.45].forEach(function (xOffset, idx) {
      var thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.6, 16), mats.secondaryMat);
      thruster.name = 'drone_thruster_' + idx;
      thruster.rotation.x = Math.PI / 2;
      thruster.position.set(xOffset, 0, -1.8);
      parent.add(thruster);

      var glow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 16), mats.secondaryEmissiveMat);
      glow.name = 'drone_plume_' + idx;
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(xOffset, 0, -2.1);
      parent.add(glow);
    });

    var turret = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), mats.secondaryMat);
    turret.name = 'drone_gimbal';
    turret.position.set(0, -0.4, 0.4);
    parent.add(turret);

    var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 12), mats.primaryMat);
    barrel.name = 'drone_lidar_lens';
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, -0.45, 0.85);
    parent.add(barrel);
  }

  function buildFusionCore(THREE, parent, mats) {
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 3), mats.emissiveMat);
    core.name = 'fusion_singularity';
    parent.add(core);

    var innerCage = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 1), mats.glassMat);
    innerCage.name = 'inner_cage';
    parent.add(innerCage);

    for (var i = 0; i < 3; i++) {
      var ringGroup = new THREE.Group();
      ringGroup.name = 'containment_ring_' + i;
      var radius = 2.3 + i * 0.4;

      var ringMesh = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 16, 64), mats.primaryMat);
      ringMesh.name = 'core_coil_' + i;
      ringMesh.castShadow = true;
      ringGroup.add(ringMesh);

      for (var j = 0; j < 6; j++) {
        var ang = (j / 6) * Math.PI * 2;
        var node = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.35), mats.secondaryMat);
        node.name = 'core_emitter_' + i + '_' + j;
        node.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
        ringGroup.add(node);

        var nodeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), mats.secondaryEmissiveMat);
        nodeGlow.name = 'core_spark_' + i + '_' + j;
        nodeGlow.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0.15);
        ringGroup.add(nodeGlow);
      }

      ringGroup.rotation.x = (i * Math.PI) / 3;
      ringGroup.rotation.y = (i * Math.PI) / 4;
      parent.add(ringGroup);
    }

    [-2.4, 2.4].forEach(function (yPos, idx) {
      var pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 1.2, 16), mats.secondaryMat);
      pylon.name = 'core_pylon_' + idx;
      pylon.position.set(0, yPos, 0);
      if (yPos < 0) pylon.rotation.x = Math.PI;
      parent.add(pylon);

      var cap = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 12, 24), mats.emissiveMat);
      cap.name = 'core_cap_' + idx;
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0, yPos * 0.7, 0);
      parent.add(cap);
    });
  }

  function buildSatellite(THREE, parent, mats) {
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 2.4, 8), mats.primaryMat);
    body.name = 'sat_bus';
    body.castShadow = true;
    parent.add(body);

    var insulation = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.8, 8), mats.secondaryMat);
    insulation.name = 'sat_thermal_band';
    parent.add(insulation);

    var dish = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.38), mats.primaryMat);
    dish.name = 'sat_parabolic_dish';
    dish.position.set(0, 1.8, 0);
    dish.rotation.x = -Math.PI;
    parent.add(dish);

    var subPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), mats.secondaryMat);
    subPole.name = 'sat_feed_mast';
    subPole.position.set(0, 2.2, 0);
    parent.add(subPole);

    var emitterPoint = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), mats.emissiveMat);
    emitterPoint.name = 'sat_feed_horn';
    emitterPoint.position.set(0, 2.7, 0);
    parent.add(emitterPoint);

    [-1, 1].forEach(function (side, idx) {
      var wingArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.1), mats.secondaryMat);
      wingArm.name = 'sat_truss_' + idx;
      wingArm.position.set(side * 1.3, 0, 0);
      parent.add(wingArm);

      var panelGroup = new THREE.Group();
      panelGroup.position.set(side * 3.4, 0, 0);

      var panelBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.06), mats.primaryMat);
      panelBase.name = 'sat_solar_panel_' + idx;
      panelGroup.add(panelBase);

      var cellsFront = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4, 6, 3), mats.solarMat);
      cellsFront.name = 'sat_pv_grid_front_' + idx;
      cellsFront.position.z = 0.04;
      panelGroup.add(cellsFront);

      var cellsBack = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4, 6, 3), mats.solarMat);
      cellsBack.name = 'sat_pv_grid_back_' + idx;
      cellsBack.rotation.y = Math.PI;
      cellsBack.position.z = -0.04;
      panelGroup.add(cellsBack);

      parent.add(panelGroup);
    });

    var bottomRocket = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 16, 1, true), mats.secondaryMat);
    bottomRocket.name = 'sat_nozzle';
    bottomRocket.position.y = -1.6;
    parent.add(bottomRocket);

    var engineGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.35, 0.4, 16), mats.secondaryEmissiveMat);
    engineGlow.name = 'sat_ion_plume';
    engineGlow.position.y = -1.7;
    parent.add(engineGlow);
  }

  function buildCrystalMonolith(THREE, parent, mats) {
    var mainCrystal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.2, 4.5, 6), mats.glassMat);
    mainCrystal.name = 'crystal_obelisk';
    mainCrystal.position.set(0, 0.2, 0);
    mainCrystal.castShadow = true;
    parent.add(mainCrystal);

    var coreLight = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 4.0, 6), mats.emissiveMat);
    coreLight.name = 'crystal_optic_axis';
    coreLight.position.set(0, 0.2, 0);
    parent.add(coreLight);

    var offsets = [
      { x: 0.9, z: 0.6, h: 2.2, r: 0.4, rotZ: 0.25 },
      { x: -0.8, z: 0.7, h: 2.6, r: 0.45, rotZ: -0.3 },
      { x: -0.7, z: -0.8, h: 1.8, r: 0.35, rotX: -0.25 },
      { x: 0.8, z: -0.7, h: 2.9, r: 0.5, rotX: 0.2 },
      { x: 0.0, z: 1.2, h: 1.5, r: 0.3, rotX: 0.3 }
    ];

    offsets.forEach(function (cfg, idx) {
      var subMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, cfg.r, cfg.h, 5), mats.glassMat);
      subMesh.name = 'crystal_prism_' + idx;
      subMesh.position.set(cfg.x, -1.0 + cfg.h / 2, cfg.z);
      if (cfg.rotZ) subMesh.rotation.z = cfg.rotZ;
      if (cfg.rotX) subMesh.rotation.x = cfg.rotX;
      subMesh.castShadow = true;
      parent.add(subMesh);
    });

    var runeRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.05, 8, 36), mats.secondaryEmissiveMat);
    runeRing.name = 'floating_ring';
    runeRing.rotation.x = Math.PI / 2.3;
    parent.add(runeRing);
  }

  function disposeGroupResources(group, materialSet) {
    var seenGeo = [];
    if (group) {
      group.traverse(function (child) {
        if (child.isMesh && child.geometry && seenGeo.indexOf(child.geometry) === -1) {
          seenGeo.push(child.geometry);
          if (typeof child.geometry.dispose === 'function') child.geometry.dispose();
        }
      });
    }
    if (materialSet && materialSet.list) {
      materialSet.list.forEach(function (m) {
        if (m && typeof m.dispose === 'function') m.dispose();
      });
    }
  }

  function buildProceduralModel(THREE, type, options) {
    var safeType = MODELS[type] ? type : 'drone';
    var opts = options || {};
    var group = new THREE.Group();
    group.name = 'science_model_' + safeType;
    var materials = createModelMaterials(THREE, opts);

    if (safeType === 'drone') buildCyberDrone(THREE, group, materials);
    else if (safeType === 'core') buildFusionCore(THREE, group, materials);
    else if (safeType === 'satellite') buildSatellite(THREE, group, materials);
    else buildCrystalMonolith(THREE, group, materials);

    return {
      type: safeType,
      group: group,
      materials: materials,
      dispose: function () { disposeGroupResources(group, materials); }
    };
  }

  /* ==========================================================================
     MESH METRICS & WAVEFRONT .OBJ SERIALIZER
  ========================================================================== */

  function measureMeshStats(group) {
    var triangles = 0;
    var vertices = 0;
    var meshes = 0;
    if (!group) return { triangles: 0, vertices: 0, meshes: 0 };

    group.traverse(function (child) {
      if (!child.isMesh || !child.geometry) return;
      meshes++;
      var geo = child.geometry;
      var pos = geo.attributes && geo.attributes.position;
      if (pos) vertices += pos.count;
      if (geo.index) triangles += geo.index.count / 3;
      else if (pos) triangles += pos.count / 3;
    });

    return {
      triangles: Math.floor(triangles),
      vertices: Math.floor(vertices),
      meshes: meshes
    };
  }

  function serializeGroupToOBJ(group, modelType) {
    if (!group) return '';
    var label = MODELS[modelType] ? MODELS[modelType].name : String(modelType || 'model');
    var lines = [
      '# 3D Parametric Model exported from CMC Science — Nova3D Studio',
      '# Model: ' + label + ' (' + (modelType || 'custom') + ')',
      '# Units: arbitrary scene units (Y-up, right-handed)',
      ''
    ];

    var vertexOffset = 1;
    var normalOffset = 1;
    group.updateMatrixWorld(true);

    group.traverse(function (child) {
      if (!child.isMesh || !child.geometry) return;
      var geometry = child.geometry.clone();
      geometry.applyMatrix4(child.matrixWorld);

      var pos = geometry.attributes && geometry.attributes.position;
      if (!pos || pos.count === 0) {
        if (typeof geometry.dispose === 'function') geometry.dispose();
        return;
      }

      var norm = geometry.attributes && geometry.attributes.normal;
      var hasMatchingNormals = Boolean(norm && norm.count === pos.count);
      var safeName = String(child.name || ('Mesh_' + child.id)).replace(/[^a-zA-Z0-9_-]/g, '_');
      lines.push('o ' + safeName);

      for (var i = 0; i < pos.count; i++) {
        lines.push('v ' + pos.getX(i).toFixed(4) + ' ' + pos.getY(i).toFixed(4) + ' ' + pos.getZ(i).toFixed(4));
      }

      if (hasMatchingNormals) {
        for (var j = 0; j < norm.count; j++) {
          lines.push('vn ' + norm.getX(j).toFixed(4) + ' ' + norm.getY(j).toFixed(4) + ' ' + norm.getZ(j).toFixed(4));
        }
      }

      if (geometry.index) {
        var idx = geometry.index.array;
        for (var k = 0; k + 2 < idx.length; k += 3) {
          var va = idx[k] + vertexOffset;
          var vb = idx[k + 1] + vertexOffset;
          var vc = idx[k + 2] + vertexOffset;
          if (hasMatchingNormals) {
            var na = idx[k] + normalOffset;
            var nb = idx[k + 1] + normalOffset;
            var nc = idx[k + 2] + normalOffset;
            lines.push('f ' + va + '//' + na + ' ' + vb + '//' + nb + ' ' + vc + '//' + nc);
          } else {
            lines.push('f ' + va + ' ' + vb + ' ' + vc);
          }
        }
      } else {
        for (var t = 0; t + 2 < pos.count; t += 3) {
          var v0 = t + vertexOffset;
          var v1 = t + 1 + vertexOffset;
          var v2 = t + 2 + vertexOffset;
          if (hasMatchingNormals) {
            var n0 = t + normalOffset;
            var n1 = t + 1 + normalOffset;
            var n2 = t + 2 + normalOffset;
            lines.push('f ' + v0 + '//' + n0 + ' ' + v1 + '//' + n1 + ' ' + v2 + '//' + n2);
          } else {
            lines.push('f ' + v0 + ' ' + v1 + ' ' + v2);
          }
        }
      }

      vertexOffset += pos.count;
      if (hasMatchingNormals) normalOffset += norm.count;
      lines.push('');

      if (typeof geometry.dispose === 'function') geometry.dispose();
    });

    return lines.join('\n');
  }

  /* ==========================================================================
     INTERACTIVE VIEWPORT CONTROLLER (mounted on #science-studio-root)
  ========================================================================== */

  function mount(rootEl) {
    if (!rootEl || rootEl.dataset.studioMounted === '1') return null;
    rootEl.dataset.studioMounted = '1';

    var THREE = root.THREE;
    var stage = rootEl.querySelector('#studio-stage');
    var canvas = rootEl.querySelector('#studio-canvas');
    var fallbackEl = rootEl.querySelector('#studio-fallback');
    var polyEl = rootEl.querySelector('#studio-poly-count');
    var vertEl = rootEl.querySelector('#studio-vert-count');
    var fpsEl = rootEl.querySelector('#studio-fps');
    var toastEl = rootEl.querySelector('#studio-toast');
    var toastTextEl = rootEl.querySelector('#studio-toast-text');
    var lensDomain = rootEl.querySelector('#studio-lens-domain');
    var lensTitle = rootEl.querySelector('#studio-lens-title');
    var lensConcept = rootEl.querySelector('#studio-lens-concept');
    var lensPrimitives = rootEl.querySelector('#studio-lens-primitives');
    var lensPrompt = rootEl.querySelector('#studio-lens-prompt');

    var reducedMotion = false;
    try {
      reducedMotion = Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) { reducedMotion = false; }

    var state = {
      model: 'drone',
      theme: 'cyber',
      env: document.documentElement.classList.contains('light') ? 'lab' : 'studio',
      roughness: 0.3,
      metalness: 0.8,
      emissive: 1.5,
      wireframe: false,
      autoRotate: !reducedMotion,
      expanded: false
    };

    var toastTimer = null;
    function showToast(msg) {
      if (!toastEl || !toastTextEl) return;
      toastTextEl.textContent = msg;
      toastEl.classList.add('is-visible');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove('is-visible');
      }, 2800);
    }

    function updateLens() {
      var meta = MODELS[state.model] || MODELS.drone;
      if (lensDomain) lensDomain.textContent = meta.domain;
      if (lensTitle) lensTitle.textContent = meta.name;
      if (lensConcept) lensConcept.textContent = meta.concept;
      if (lensPrimitives) lensPrimitives.textContent = meta.primitives;
      if (lensPrompt) lensPrompt.textContent = meta.observePrompt;
    }

    function syncToggleButtons() {
      var wireBtn = rootEl.querySelector('#studio-toggle-wireframe');
      if (wireBtn) {
        wireBtn.setAttribute('aria-pressed', String(state.wireframe));
        wireBtn.classList.toggle('is-on', state.wireframe);
      }
      var rotBtn = rootEl.querySelector('#studio-toggle-autorotate');
      if (rotBtn) {
        rotBtn.setAttribute('aria-pressed', String(state.autoRotate));
        rotBtn.classList.toggle('is-on', state.autoRotate);
      }
      rootEl.querySelectorAll('.studio-model-btn').forEach(function (b) {
        var on = b.getAttribute('data-model') === state.model;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      rootEl.querySelectorAll('.studio-mat-btn').forEach(function (b) {
        var on = b.getAttribute('data-mat') === state.theme;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      rootEl.querySelectorAll('.studio-env-btn').forEach(function (b) {
        var on = b.getAttribute('data-env') === state.env;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }

    updateLens();
    syncToggleButtons();

    if (!THREE || !stage || !canvas) {
      if (fallbackEl) fallbackEl.hidden = false;
      return null;
    }

    var renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (_) {
      renderer = null;
    }
    if (!renderer) {
      if (fallbackEl) fallbackEl.hidden = false;
      return null;
    }

    var scene = new THREE.Scene();
    var initialEnv = ENVIRONMENTS[state.env] || ENVIRONMENTS.studio;
    scene.background = new THREE.Color(initialEnv.bg);
    scene.fog = new THREE.FogExp2(initialEnv.bg, initialEnv.fogDensity);

    var camera = new THREE.PerspectiveCamera(44, 16 / 10, 0.1, 100);
    var spherical = { radius: 9.8, theta: 0.78, phi: 1.12 };
    var targetLook = new THREE.Vector3(0, 0, 0);

    function updateCamera() {
      camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
      camera.position.y = spherical.radius * Math.cos(spherical.phi);
      camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
      camera.lookAt(targetLook);
    }
    updateCamera();

    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    // Three-point studio lighting + ambient fill
    var ambientLight = new THREE.AmbientLight(initialEnv.ambientColor, initialEnv.ambientIntensity);
    scene.add(ambientLight);

    var keyLight = new THREE.DirectionalLight(initialEnv.keyColor, initialEnv.keyIntensity);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    var fillLight = new THREE.PointLight(initialEnv.fillColor, initialEnv.fillIntensity, 24);
    fillLight.position.set(-6, -2, -4);
    scene.add(fillLight);

    var rimLight = new THREE.PointLight(initialEnv.rimColor, initialEnv.rimIntensity, 22);
    rimLight.position.set(0, 5, -6);
    scene.add(rimLight);

    // Reference ground grid + subtle base platform + accent ring
    var groundGrid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x1e293b);
    groundGrid.position.y = -2.2;
    scene.add(groundGrid);

    var diskMat = new THREE.MeshStandardMaterial({ color: initialEnv.diskColor, roughness: 0.25, metalness: 0.85 });
    var disk = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.1, 48), diskMat);
    disk.position.y = -2.25;
    disk.receiveShadow = true;
    scene.add(disk);

    var ringMat = new THREE.MeshBasicMaterial({ color: initialEnv.ringColor, side: THREE.DoubleSide });
    var ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 4.6, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -2.24;
    scene.add(ring);

    function applyEnvironment(envKey) {
      var cfg = ENVIRONMENTS[envKey] || ENVIRONMENTS.studio;
      state.env = envKey;
      scene.background.setHex(cfg.bg);
      scene.fog.color.setHex(cfg.bg);
      scene.fog.density = cfg.fogDensity;
      ambientLight.color.setHex(cfg.ambientColor);
      ambientLight.intensity = cfg.ambientIntensity;
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      fillLight.color.setHex(cfg.fillColor);
      fillLight.intensity = cfg.fillIntensity;
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      diskMat.color.setHex(cfg.diskColor);
      ringMat.color.setHex(cfg.ringColor);
      groundGrid.visible = cfg.showGrid;
      disk.visible = cfg.showDisk;
      ring.visible = cfg.showDisk;
      syncToggleButtons();
    }
    applyEnvironment(state.env);

    var activeBuild = null;
    function rebuildModel() {
      var prevRotY = activeBuild ? activeBuild.group.rotation.y : 0;
      if (activeBuild) {
        scene.remove(activeBuild.group);
        activeBuild.dispose();
        activeBuild = null;
      }
      activeBuild = buildProceduralModel(THREE, state.model, {
        theme: state.theme,
        roughness: state.roughness,
        metalness: state.metalness,
        emissive: state.emissive,
        wireframe: state.wireframe
      });
      activeBuild.group.rotation.y = prevRotY;
      scene.add(activeBuild.group);

      var stats = measureMeshStats(activeBuild.group);
      if (polyEl) polyEl.textContent = 'Polys: ' + stats.triangles.toLocaleString();
      if (vertEl) vertEl.textContent = 'Verts: ' + stats.vertices.toLocaleString();
      updateLens();
      syncToggleButtons();
    }
    rebuildModel();

    function resize() {
      var w = Math.max(1, stage.clientWidth);
      var h = Math.max(1, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();

    if (typeof root.ResizeObserver === 'function') {
      new root.ResizeObserver(resize).observe(stage);
    }
    root.addEventListener('resize', resize);

    // Orbit + Pinch Zoom interaction
    var isDragging = false;
    var prevPtr = { x: 0, y: 0 };
    var pinchDist = 0;

    stage.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('button, input, a')) return;
      isDragging = true;
      prevPtr = { x: e.clientX, y: e.clientY };
      stage.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    });
    stage.addEventListener('pointermove', function (e) {
      if (!isDragging || pinchDist > 0) return;
      var dx = e.clientX - prevPtr.x;
      var dy = e.clientY - prevPtr.y;
      spherical.theta -= dx * 0.007;
      spherical.phi = clamp(spherical.phi - dy * 0.007, 0.14, Math.PI / 2 + 0.14);
      updateCamera();
      prevPtr = { x: e.clientX, y: e.clientY };
    });
    function endDrag() {
      isDragging = false;
      stage.classList.remove('is-dragging');
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        isDragging = false;
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && pinchDist > 0) {
        var next = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        spherical.radius = clamp(spherical.radius + (pinchDist - next) * 0.03, 3.2, 22);
        pinchDist = next;
        updateCamera();
      }
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) pinchDist = 0;
    }, { passive: true });

    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      spherical.radius = clamp(spherical.radius + e.deltaY * 0.01, 3.2, 22);
      updateCamera();
    }, { passive: false });

    // UI Controls
    rootEl.querySelectorAll('.studio-model-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-model');
        if (!MODELS[next]) return;
        state.model = next;
        rebuildModel();
        showToast('Loaded ' + MODELS[next].name);
      });
    });

    rootEl.querySelectorAll('.studio-mat-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-mat');
        if (!PALETTES[next]) return;
        state.theme = next;
        rebuildModel();
        showToast('Applied ' + PALETTES[next].label + ' material');
      });
    });

    rootEl.querySelectorAll('.studio-env-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-env');
        if (!ENVIRONMENTS[next]) return;
        applyEnvironment(next);
        showToast('Lighting: ' + ENVIRONMENTS[next].label);
      });
    });

    function bindSlider(id, valId, key) {
      var input = rootEl.querySelector('#' + id);
      var out = rootEl.querySelector('#' + valId);
      if (!input) return;
      input.addEventListener('input', function () {
        var v = parseFloat(input.value);
        if (!Number.isFinite(v)) return;
        state[key] = v;
        if (out) out.textContent = key === 'emissive' ? v.toFixed(1) : v.toFixed(2).replace(/0$/, '');
        if (activeBuild) applyMaterialParams(activeBuild.materials, state);
      });
    }
    bindSlider('studio-slider-roughness', 'studio-val-roughness', 'roughness');
    bindSlider('studio-slider-metalness', 'studio-val-metalness', 'metalness');
    bindSlider('studio-slider-emissive', 'studio-val-emissive', 'emissive');

    var wireBtn = rootEl.querySelector('#studio-toggle-wireframe');
    if (wireBtn) {
      wireBtn.addEventListener('click', function () {
        state.wireframe = !state.wireframe;
        if (activeBuild) applyMaterialParams(activeBuild.materials, state);
        syncToggleButtons();
      });
    }

    var rotBtn = rootEl.querySelector('#studio-toggle-autorotate');
    if (rotBtn) {
      rotBtn.addEventListener('click', function () {
        state.autoRotate = !state.autoRotate;
        syncToggleButtons();
      });
    }

    var resetBtn = rootEl.querySelector('#studio-reset-view');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        spherical = { radius: 9.8, theta: 0.78, phi: 1.12 };
        updateCamera();
        showToast('Camera view reset');
      });
    }

    var expandBtn = rootEl.querySelector('#studio-expand-btn');
    function setExpanded(next) {
      state.expanded = !!next;
      rootEl.classList.toggle('is-expanded', state.expanded);
      document.body.classList.toggle('studio-scroll-lock', state.expanded);
      if (expandBtn) {
        expandBtn.setAttribute('aria-pressed', String(state.expanded));
        expandBtn.setAttribute('aria-label', state.expanded ? 'Exit expanded view' : 'Expand 3D studio');
        var span = expandBtn.querySelector('span');
        if (span) span.textContent = state.expanded ? 'Exit' : 'Expand';
      }
      setTimeout(resize, 30);
    }
    if (expandBtn) {
      expandBtn.addEventListener('click', function () { setExpanded(!state.expanded); });
    }

    var exportBtn = rootEl.querySelector('#studio-export-obj');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        if (!activeBuild) return;
        var objText = serializeGroupToOBJ(activeBuild.group, state.model);
        var stats = measureMeshStats(activeBuild.group);
        var filename = 'cmc_' + state.model + '_model.obj';
        var blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        showToast('Exported ' + filename + ' (' + stats.triangles.toLocaleString() + ' tris)');
      });
    }

    // Keyboard shortcuts when interacting with studio
    rootEl.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && state.expanded) {
        e.preventDefault();
        setExpanded(false);
      } else if (e.key === 'r' || e.key === 'R') {
        spherical = { radius: 9.8, theta: 0.78, phi: 1.12 };
        updateCamera();
        showToast('Camera view reset');
      } else if (e.key === 'w' || e.key === 'W') {
        state.wireframe = !state.wireframe;
        if (activeBuild) applyMaterialParams(activeBuild.materials, state);
        syncToggleButtons();
      } else if (e.key >= '1' && e.key <= '4') {
        var picked = MODEL_ORDER[Number(e.key) - 1];
        if (picked && MODELS[picked]) {
          state.model = picked;
          rebuildModel();
          showToast('Loaded ' + MODELS[picked].name);
        }
      }
    });

    // Follow science.html page Light / Dark toggle gracefully (only between Studio Neon & Lab Daylight)
    if (typeof root.MutationObserver === 'function') {
      new root.MutationObserver(function () {
        var isLight = document.documentElement.classList.contains('light');
        if (isLight && state.env === 'studio') applyEnvironment('lab');
        else if (!isLight && state.env === 'lab') applyEnvironment('studio');
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    // Pause WebGL loop when scrolled off-screen or tab is hidden
    var inViewport = true;
    if (typeof root.IntersectionObserver === 'function') {
      new root.IntersectionObserver(function (entries) {
        if (entries[0]) inViewport = entries[0].isIntersecting || state.expanded;
      }, { threshold: 0.04 }).observe(rootEl);
    }

    // Animation loop
    var lastFpsTime = root.performance ? root.performance.now() : 0;
    var frameCount = 0;

    function animate(now) {
      root.requestAnimationFrame(animate);
      if (document.hidden || (!inViewport && !state.expanded)) return;

      frameCount++;
      if (now - lastFpsTime >= 1000) {
        if (fpsEl) fpsEl.textContent = frameCount + ' FPS';
        frameCount = 0;
        lastFpsTime = now;
      }

      var t = now * 0.001;
      if (activeBuild) {
        var grp = activeBuild.group;
        if (state.autoRotate && !isDragging) {
          grp.rotation.y += 0.006;
        }
        if (!reducedMotion) {
          if (state.model === 'drone') {
            grp.position.y = Math.sin(t * 2) * 0.12;
            for (var i = 0; i < 4; i++) {
              var rotor = grp.getObjectByName('rotor_' + i);
              if (rotor) rotor.rotation.y += (i % 2 === 0 ? 0.35 : -0.35);
            }
          } else if (state.model === 'core') {
            var r0 = grp.getObjectByName('containment_ring_0');
            var r1 = grp.getObjectByName('containment_ring_1');
            var r2 = grp.getObjectByName('containment_ring_2');
            var innerCage = grp.getObjectByName('inner_cage');
            var singularity = grp.getObjectByName('fusion_singularity');
            if (r0) r0.rotation.z += 0.02;
            if (r1) r1.rotation.x += 0.025;
            if (r2) r2.rotation.y += 0.018;
            if (innerCage) { innerCage.rotation.x -= 0.01; innerCage.rotation.y -= 0.015; }
            if (singularity) {
              var pulse = 1.0 + Math.sin(t * 6) * 0.08;
              singularity.scale.set(pulse, pulse, pulse);
            }
          } else if (state.model === 'crystal') {
            var floatRing = grp.getObjectByName('floating_ring');
            if (floatRing) {
              floatRing.rotation.z += 0.015;
              floatRing.position.y = Math.sin(t * 1.5) * 0.2;
            }
          } else if (state.model === 'satellite') {
            grp.position.y = Math.sin(t * 1.2) * 0.08;
          }
        }
      }

      renderer.render(scene, camera);
    }

    root.requestAnimationFrame(animate);
    return {
      getState: function () { return Object.assign({}, state); },
      resize: resize
    };
  }

  function autoInit() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('science-studio-root');
    if (el) mount(el);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoInit);
    } else {
      autoInit();
    }
  }

  root.CMCScience3DStudio = Object.freeze({
    MODELS: MODELS,
    MODEL_ORDER: MODEL_ORDER,
    PALETTES: PALETTES,
    ENVIRONMENTS: ENVIRONMENTS,
    buildProceduralModel: buildProceduralModel,
    applyMaterialParams: applyMaterialParams,
    measureMeshStats: measureMeshStats,
    serializeGroupToOBJ: serializeGroupToOBJ,
    mount: mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
