import * as THREE from 'three';
import { getMat } from './models.js';
import { HOTEL_TIERS } from './gameData.js';

// Builds the full 3D Kitchen + Hotel Dining Hall + Upgradable Stations + Dynamic Hotel Decor
export function buildHotelWorld(scene) {
  const world = {
    stations: [],
    tables: [],
    decorGroup: new THREE.Group(),
    wallMeshes: [],
    floorGroup: new THREE.Group(),
    accentMeshes: [],
    chandelierGroup: new THREE.Group()
  };

  scene.add(world.floorGroup);
  scene.add(world.decorGroup);
  scene.add(world.chandelierGroup);

  // Outer Ground Terrace / Street Patio
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x1e2d24, roughness: 0.9 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.05;
  grass.receiveShadow = true;
  scene.add(grass);

  // Back & Side Hotel Architecture Walls
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(22.4, 4.2, 0.45), getMat(0x4a5568, 0.7));
  wallBack.position.set(0, 2.1, -8.2);
  wallBack.receiveShadow = true;
  scene.add(wallBack);

  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 16.8), getMat(0x4a5568, 0.7));
  wallLeft.position.set(-11.0, 2.1, 0);
  wallLeft.receiveShadow = true;
  scene.add(wallLeft);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 16.8), getMat(0x4a5568, 0.7));
  wallRight.position.set(11.0, 2.1, 0);
  wallRight.receiveShadow = true;
  scene.add(wallRight);

  world.wallMeshes.push(wallBack, wallLeft, wallRight);

  // Grand Hotel Signboard Arch on Back Wall
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 0.25), getMat(0x1f2421, 0.4, 0.5));
  signFrame.position.set(0, 3.35, -7.9);
  scene.add(signFrame);

  const signGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(8.7, 1.25, 0.15), getMat(0xe9c46a, 0.25, 0.75));
  signGoldTrim.position.set(0, 3.35, -7.96);
  scene.add(signGoldTrim);
  world.accentMeshes.push(signGoldTrim);

  // Kitchen / Dining Divider Half-Wall & Pass-Through Archway
  const dividerLeft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 0.4), getMat(0x2b2d42, 0.5));
  dividerLeft.position.set(-7.2, 0.525, -0.4);
  dividerLeft.castShadow = true;
  dividerLeft.receiveShadow = true;
  scene.add(dividerLeft);

  const dividerRight = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 0.4), getMat(0x2b2d42, 0.5));
  dividerRight.position.set(8.2, 0.525, -0.4);
  dividerRight.castShadow = true;
  dividerRight.receiveShadow = true;
  scene.add(dividerRight);

  // Entrance Red Carpet Mat at Front Door (z = +8.2)
  const entranceArch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.6), getMat(0x9b2226, 0.7));
  entranceArch.position.set(0, 0.02, 7.6);
  scene.add(entranceArch);
  world.accentMeshes.push(entranceArch);

  // ================= KITCHEN STATIONS (North Zone: z = -7.1 to -0.4) =================
  const addStation = (cfg) => {
    const st = createStationMesh(cfg);
    scene.add(st.group);
    world.stations.push(st);
    return st;
  };

  // 4 Ingredient Pantries along Left & Back-Left
  addStation({
    id: 'pantry_bakery',
    type: 'pantry',
    title: 'Bakery & Grains',
    icon: '🍞',
    x: -9.6,
    z: -6.4,
    color: 0xd99b52,
    items: ['bun', 'dough', 'rice', 'pasta']
  });
  addStation({
    id: 'pantry_protein',
    type: 'pantry',
    title: 'Butcher & Seafood',
    icon: '🥩',
    x: -9.6,
    z: -4.2,
    color: 0xc1121f,
    items: ['meat', 'chicken', 'fish', 'egg']
  });
  addStation({
    id: 'pantry_produce',
    type: 'pantry',
    title: 'Farm Produce',
    icon: '🍅',
    x: -9.6,
    z: -2.0,
    color: 0x40916c,
    items: ['tomato', 'lettuce', 'potato', 'fruit']
  });
  addStation({
    id: 'pantry_dairy',
    type: 'pantry',
    title: 'Dairy, Cafe & Spice',
    icon: '🧀',
    x: -6.8,
    z: -7.1,
    color: 0xf4a261,
    items: ['cheese', 'choc', 'coffee_bean', 'spice']
  });

  // Cooking & Prep Appliances along Back Wall & Right Kitchen
  addStation({
    id: 'chop_1',
    type: 'chop',
    toolKey: 'chop',
    title: 'Prep & Chop Board #1',
    icon: '🔪',
    x: -4.2,
    z: -7.1,
    color: 0x8d99ae
  });
  addStation({
    id: 'chop_2',
    type: 'chop',
    toolKey: 'chop',
    title: 'Prep & Chop Board #2',
    icon: '🔪',
    x: -2.0,
    z: -7.1,
    color: 0x8d99ae
  });

  addStation({
    id: 'grill_1',
    type: 'grill',
    toolKey: 'grill',
    title: 'Flame Grill & Range #1',
    icon: '🔥',
    x: 0.4,
    z: -7.1,
    color: 0xe63946
  });
  addStation({
    id: 'grill_2',
    type: 'grill',
    toolKey: 'grill',
    title: 'Flame Grill & Range #2',
    icon: '🔥',
    x: 2.6,
    z: -7.1,
    color: 0xe63946
  });

  addStation({
    id: 'fryer_1',
    type: 'fryer',
    toolKey: 'fryer',
    title: 'Golden Deep Fryer',
    icon: '🍟',
    x: 4.9,
    z: -7.1,
    color: 0xffb703
  });

  addStation({
    id: 'oven_1',
    type: 'oven',
    toolKey: 'oven',
    title: 'Artisan Brick Oven',
    icon: '🍕',
    x: 7.3,
    z: -7.1,
    color: 0xbc4749
  });

  addStation({
    id: 'drink_1',
    type: 'drink',
    toolKey: 'drink',
    title: 'Barista & Smoothie Bar',
    icon: '☕',
    x: 9.6,
    z: -5.4,
    color: 0x6f4e37
  });

  // Plate Stack Dispenser + 3 Assembly / Plating Counters + Trash Bin
  addStation({
    id: 'plate_stack',
    type: 'plates',
    title: 'Clean Gold Plates',
    icon: '🍽️',
    x: -5.5,
    z: -0.4,
    color: 0xf8f9fa
  });

  addStation({
    id: 'counter_1',
    type: 'counter',
    title: 'Plating Counter #1',
    icon: '✨',
    x: -3.2,
    z: -3.6,
    color: 0xe5e5e5
  });
  addStation({
    id: 'counter_2',
    type: 'counter',
    title: 'Plating Counter #2',
    icon: '✨',
    x: -1.0,
    z: -3.6,
    color: 0xe5e5e5
  });
  addStation({
    id: 'counter_3',
    type: 'counter',
    title: 'Plating Counter #3',
    icon: '✨',
    x: 1.2,
    z: -3.6,
    color: 0xe5e5e5
  });
  addStation({
    id: 'counter_4',
    type: 'counter',
    title: 'Pass Counter #4',
    icon: '🛎️',
    x: 5.2,
    z: -0.4,
    color: 0xe9c46a
  });

  addStation({
    id: 'trash_bin',
    type: 'trash',
    title: 'Disposal Bin',
    icon: '🗑️',
    x: 9.6,
    z: -2.4,
    color: 0x343a40
  });

  // ================= 8 DINING HALL TABLES (South Zone: z = +2.2 to +6.0) =================
  const tableCoords = [
    { id: 0, x: -6.5, z: 2.5 },
    { id: 1, x: -2.2, z: 2.5 },
    { id: 2, x: 2.2, z: 2.5 },
    { id: 3, x: 6.5, z: 2.5 },
    { id: 4, x: -6.5, z: 5.5 },
    { id: 5, x: -2.2, z: 5.5 },
    { id: 6, x: 2.2, z: 5.5 },
    { id: 7, x: 6.5, z: 5.5 }
  ];

  tableCoords.forEach((tc) => {
    const tbl = createDiningTable(tc.id, tc.x, tc.z);
    scene.add(tbl.group);
    world.tables.push(tbl);
  });

  // Apply initial Tier 1 visuals
  applyHotelTierVisuals(world, 1, 1, {});

  return world;
}

function createStationMesh(cfg) {
  const group = new THREE.Group();
  group.position.set(cfg.x, 0, cfg.z);

  // Base cabinet
  const baseMat = getMat(0x2b2d42, 0.5, 0.25);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.45), baseMat);
  base.position.y = 0.46;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Top surface
  const topMat = getMat(cfg.color, 0.35, 0.2);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 1.55), topMat);
  top.position.y = 0.96;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Upgrade Star Trim Ring (glows brighter as tool upgrades!)
  const upgradeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.06, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.7, roughness: 0.25 })
  );
  upgradeTrim.position.y = 0.89;
  group.add(upgradeTrim);

  // Station-specific 3D details
  let activeGlow = null;
  if (cfg.type === 'grill') {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.0), getMat(0x1a1a1a, 0.6, 0.6));
    grate.position.y = 1.04;
    group.add(grate);
    activeGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xff4d00, transparent: true, opacity: 0.0 })
    );
    activeGlow.rotation.x = -Math.PI / 2;
    activeGlow.position.y = 1.08;
    group.add(activeGlow);
  } else if (cfg.type === 'fryer') {
    const vat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.95), getMat(0xf4a261, 0.25, 0.3));
    vat.position.y = 1.04;
    group.add(vat);
    activeGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.8),
      new THREE.MeshBasicMaterial({ color: 0xffe66d, transparent: true, opacity: 0.35 })
    );
    activeGlow.rotation.x = -Math.PI / 2;
    activeGlow.position.y = 1.12;
    group.add(activeGlow);
  } else if (cfg.type === 'oven') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      getMat(0x9e2a2b, 0.65)
    );
    dome.position.y = 1.0;
    dome.castShadow = true;
    group.add(dome);
    const hearth = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.42, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0xcc3300, roughness: 0.4 })
    );
    hearth.position.set(0, 1.2, 0.6);
    group.add(hearth);
    activeGlow = hearth;
  } else if (cfg.type === 'chop') {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.85), getMat(0xe6ccb2, 0.6));
    board.position.y = 1.04;
    const knifeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.45), getMat(0xe5e5e5, 0.2, 0.85));
    knifeBlade.position.set(0.45, 1.09, 0);
    group.add(board, knifeBlade);
  } else if (cfg.type === 'drink') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.65), getMat(0x3d2c2e, 0.3, 0.5));
    tower.position.set(0, 1.38, -0.25);
    group.add(tower);
  } else if (cfg.type === 'plates') {
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.05, 18), getMat(0xffffff, 0.2));
      p.position.y = 1.05 + i * 0.06;
      group.add(p);
    }
  } else if (cfg.type === 'trash') {
    base.scale.set(0.7, 0.9, 0.7);
    top.scale.set(0.72, 1, 0.72);
  } else if (cfg.type === 'pantry') {
    // Crate display boxes on top
    for (let i = 0; i < 2; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.55), getMat(0xddb892, 0.7));
      crate.position.set((i - 0.5) * 0.76, 1.12, 0);
      group.add(crate);
    }
  }

  // Highlight selection ring around station when player is near
  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.12, 28),
    new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  // Anchor where placed/cooked 3D food sits
  const itemAnchor = new THREE.Group();
  itemAnchor.position.set(0, 1.06, 0);
  group.add(itemAnchor);

  return {
    ...cfg,
    group,
    top,
    upgradeTrim,
    activeGlow,
    highlightRing,
    itemAnchor,
    heldItem: null, // { kind: 'item'|'plate', id, components, dishId }
    processTimer: 0,
    processDuration: 0,
    processOutput: null, // { kind, id, dishId }
    claimedByBot: false
  };
}

function createDiningTable(id, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Pedestal + Tablecloth Top
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.35, 0.78, 14), getMat(0x2b2d42, 0.4, 0.5));
  leg.position.y = 0.39;
  leg.castShadow = true;
  group.add(leg);

  const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 24), getMat(0xfafafa, 0.4));
  tabletop.position.y = 0.82;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  const clothTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.16, 24), getMat(0xe63946, 0.55));
  clothTrim.position.y = 0.76;
  group.add(clothTrim);

  // Small candle centerpiece
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 10), getMat(0xfff3b0, 0.3, 0, 0x553300));
  candle.position.set(0, 0.95, 0);
  group.add(candle);

  // Two Chairs
  const chair1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.46, 14), getMat(0x6d597a, 0.6));
  chair1.position.set(0, 0.23, -1.12);
  chair1.castShadow = true;
  group.add(chair1);

  const chair2 = chair1.clone();
  chair2.position.set(0, 0.23, 1.12);
  group.add(chair2);

  // Highlight ring when chef approaches table
  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.22, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.04;
  group.add(highlightRing);

  const dishAnchor = new THREE.Group();
  dishAnchor.position.set(0, 0.88, -0.25);
  group.add(dishAnchor);

  return {
    id,
    x,
    z,
    group,
    clothTrim,
    highlightRing,
    dishAnchor,
    unlocked: id < 2,
    customer: null,
    servedMesh: null
  };
}

// Rebuilds floor tiles, wall colors, table cloths, tool trims & luxury 3D hotel decorations whenever upgraded!
export function applyHotelTierVisuals(world, hotelLevel, decorLevel, toolLevels = {}) {
  const tier = HOTEL_TIERS[Math.min(hotelLevel - 1, HOTEL_TIERS.length - 1)];

  // Update Walls
  world.wallMeshes.forEach((w) => {
    w.material = getMat(tier.wallColor, 0.65, 0.1);
  });

  // Update Accents
  world.accentMeshes.forEach((a) => {
    a.material = getMat(tier.accentColor, 0.35, 0.55);
  });

  // Rebuild Checkerboard Luxury Floor
  while (world.floorGroup.children.length > 0) {
    world.floorGroup.remove(world.floorGroup.children[0]);
  }
  const tileW = 2.2;
  for (let ix = -5; ix < 5; ix++) {
    for (let iz = -4; iz < 4; iz++) {
      const isKitchen = iz < 0;
      const checker = (ix + iz) % 2 === 0;
      const color = isKitchen
        ? checker
          ? 0x343a40
          : 0x495057
        : checker
          ? tier.floorColor1
          : tier.floorColor2;
      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(tileW, 2.05),
        getMat(color, isKitchen ? 0.45 : 0.25, isKitchen ? 0.1 : 0.15)
      );
      tile.rotation.x = -Math.PI / 2;
      tile.position.set((ix + 0.5) * tileW, 0.0, (iz + 0.5) * 2.05);
      tile.receiveShadow = true;
      world.floorGroup.add(tile);
    }
  }

  // Unlock tables according to Hotel Tier & update tablecloth color
  world.tables.forEach((tbl, idx) => {
    tbl.unlocked = idx < tier.tables;
    tbl.group.visible = tbl.unlocked;
    tbl.clothTrim.material = getMat(tier.accentColor, 0.45, 0.2);
  });

  // Update station metallic trim based on tool upgrade level!
  const tierTrimColors = [0x6c757d, 0x4ea8de, 0x52b788, 0x9b5de5, 0xf4a261, 0xffbe0b, 0xff006e, 0x00f5d4];
  world.stations.forEach((st) => {
    if (st.toolKey && toolLevels[st.toolKey]) {
      const lvl = toolLevels[st.toolKey];
      const col = tierTrimColors[Math.min(lvl - 1, tierTrimColors.length - 1)];
      st.upgradeTrim.material = new THREE.MeshStandardMaterial({
        color: col,
        metalness: 0.8,
        roughness: 0.2,
        emissive: lvl >= 5 ? col : 0x000000,
        emissiveIntensity: lvl >= 5 ? 0.25 : 0
      });
    }
  });

  // Rebuild 3D Hotel Luxury Decorations based on hotelLevel + decorLevel!
  while (world.decorGroup.children.length > 0) {
    world.decorGroup.remove(world.decorGroup.children[0]);
  }
  const luxuryScore = hotelLevel + decorLevel;

  // Potted Tropical Palms at corners (Luxury >= 3)
  if (luxuryScore >= 3) {
    const plantSpots = [
      [-9.8, 1.2],
      [9.8, 1.2],
      [-9.8, 7.0],
      [9.8, 7.0]
    ];
    plantSpots.forEach(([px, pz]) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.5, 12), getMat(tier.accentColor, 0.4, 0.4));
      pot.position.set(px, 0.25, pz);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), getMat(0x2d6a4f, 0.6));
      bush.position.set(px, 0.85, pz);
      bush.castShadow = true;
      world.decorGroup.add(pot, bush);
    });
  }

  // VIP Red & Gold Carpet Runner down center aisle (Luxury >= 5)
  if (luxuryScore >= 5) {
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.025, 7.6), getMat(0x9b2226, 0.7));
    carpet.position.set(0, 0.015, 4.0);
    const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.018, 7.7), getMat(0xffbe0b, 0.3, 0.7));
    goldBorder.position.set(0, 0.01, 4.0);
    world.decorGroup.add(goldBorder, carpet);
  }

  // Marble & Gold Pillars along walls (Luxury >= 7)
  if (luxuryScore >= 7) {
    [-8.5, -3.5, 3.5, 8.5].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.0, 14), getMat(0xf8f9fa, 0.25, 0.2));
      col.position.set(px, 2.0, -7.85);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.68), getMat(0xffd700, 0.2, 0.8));
      cap.position.set(px, 3.9, -7.85);
      world.decorGroup.add(col, cap);
    });
  }

  // Sparkling Lobby Fountain at Center Entrance (Luxury >= 9)
  if (luxuryScore >= 9) {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.9, 0.32, 20), getMat(0xf8f9fa, 0.2, 0.3));
    basin.position.set(0, 0.16, 0.6);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.28, 20),
      getMat(0x00bbf9, 0.15, 0.2, 0x005577)
    );
    water.position.set(0, 0.22, 0.6);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 12), getMat(0xffd700, 0.2, 0.85));
    spire.position.set(0, 0.65, 0.6);
    world.decorGroup.add(basin, water, spire);
  }

  // Golden Chef Statues flanking the pass (Luxury >= 12)
  if (luxuryScore >= 12) {
    [-3.6, 3.6].forEach((sx) => {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.65), getMat(0x22223b, 0.3, 0.5));
      ped.position.set(sx, 0.3, -0.4);
      const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), getMat(0xffd700, 0.15, 0.9, 0x443300));
      trophy.position.set(sx, 0.95, -0.4);
      world.decorGroup.add(ped, trophy);
    });
  }
}
