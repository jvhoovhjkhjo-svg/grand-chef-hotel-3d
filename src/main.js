import * as THREE from 'three';
import {
  INGREDIENTS,
  PROCESSED,
  STATION_PROCESSES,
  RECIPES,
  HOTEL_TIERS,
  TOOL_UPGRADES
} from './gameData.js';
import { createChefModel, createCustomerModel, createFoodMesh } from './models.js';
import { buildHotelWorld, applyHotelTierVisuals } from './hotelWorld.js';
import { sound } from './audio.js';
import { ServerlessMultiplayer } from './multiplayer.js';

// ============================================================================
// GRAND CHEF HOTEL 3D — MAIN GAME ENGINE
// ============================================================================

const SAVE_KEY = 'grand_chef_hotel_3d_v1';

// Core Game State
const state = {
  started: false,
  coins: 160,
  totalServed: 0,
  combo: 1.0,
  comboTimer: 0,
  hotelLevel: 1,
  unlockedRecipes: new Set(['classic_burger', 'french_fries', 'garden_salad', 'espresso_latte']),
  toolLevels: {
    chop: 1,
    grill: 1,
    fryer: 1,
    oven: 1,
    drink: 1,
    chefSpeed: 1,
    sousChef: 1, // Level 1 = 0 bots, Level 2 = 1 bot, Level 3 = 2 bots...
    decorAmbiance: 1
  },
  cameraMode: 0 // 0: Balanced Isometric, 1: Close Follow Chef, 2: Grand Overview
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.coins === 'number') state.coins = data.coins;
    if (typeof data.totalServed === 'number') state.totalServed = data.totalServed;
    if (typeof data.hotelLevel === 'number') state.hotelLevel = data.hotelLevel;
    if (Array.isArray(data.unlockedRecipes)) {
      state.unlockedRecipes = new Set(data.unlockedRecipes);
    }
    if (data.toolLevels) {
      Object.assign(state.toolLevels, data.toolLevels);
    }
  } catch (_) {
    // ignore storage errors
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        coins: state.coins,
        totalServed: state.totalServed,
        hotelLevel: state.hotelLevel,
        unlockedRecipes: Array.from(state.unlockedRecipes),
        toolLevels: state.toolLevels
      })
    );
  } catch (_) {
    // ignore
  }
}

loadProgress();

// ============================================================================
// THREE.JS SCENE, LIGHTING & CAMERA
// ============================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111827);
scene.fog = new THREE.FogExp2(0x111827, 0.016);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(0, 15.5, 14.5);
camera.lookAt(0, 0, 0.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

// Warm Culinary & Hotel Lighting
const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0x2b2d42, 0.9);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff1d0, 1.35);
dirLight.position.set(9, 18, 11);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.left = -15;
dirLight.shadow.camera.right = 15;
dirLight.shadow.camera.top = 15;
dirLight.shadow.camera.bottom = -15;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const kitchenWarmLight = new THREE.PointLight(0xff9f43, 0.85, 18);
kitchenWarmLight.position.set(2, 4.5, -5.2);
scene.add(kitchenWarmLight);

const diningLoungeLight = new THREE.PointLight(0xffd166, 0.75, 22);
diningLoungeLight.position.set(0, 5.0, 4.2);
scene.add(diningLoungeLight);

// Build 3D Hotel World
const world = buildHotelWorld(scene);
applyHotelTierVisuals(world, state.hotelLevel, state.toolLevels.decorAmbiance, state.toolLevels);

// ============================================================================
// PLAYER CHEF, CLICK-TO-MOVE TARGET & PARTICLES
// ============================================================================
const player = {
  id: 'local_p1',
  name: 'Chef 1',
  mesh: createChefModel({ isBot: false, primaryColor: 0xffffff, accentColor: 0xe63946 }),
  x: 0,
  z: -2.0,
  rotY: 0,
  held: null, // { kind: 'item'|'plate', id, components: [], dishId: null }
  targetPos: null, // { x, z, actionTarget }
  dashCooldown: 0,
  dashTimer: 0
};
player.mesh.position.set(player.x, 0, player.z);
scene.add(player.mesh);

// Optional Local 2nd Chef on Same Keyboard (Couch Co-Op!)
const player2 = {
  id: 'local_p2',
  name: 'Chef 2 (Green)',
  enabled: false,
  mesh: createChefModel({ isBot: false, primaryColor: 0xf1faee, accentColor: 0x22c55e }),
  x: 2.0,
  z: -2.0,
  rotY: 0,
  held: null,
  pantryIndex: 0
};
player2.mesh.position.set(player2.x, 0, player2.z);
player2.mesh.visible = false;
scene.add(player2.mesh);

// Remote Peer-to-Peer Connected Chefs (WebRTC & Multi-Tab BroadcastChannel)
const remoteChefs = new Map(); // peerId -> { id, name, mesh, x, z, rotY, held, lastHeldJson }
const mp = new ServerlessMultiplayer();

// Click-to-walk ring indicator
const clickMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.25, 0.38, 24),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0 })
);
clickMarker.rotation.x = -Math.PI / 2;
clickMarker.position.y = 0.05;
scene.add(clickMarker);

// 3D Steam / Sizzle / Sparkle Particle Pool
const particles = [];
function spawnParticles(x, y, z, color = 0xffffff, count = 7, speed = 1.6) {
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.07 + Math.random() * 0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    p.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
    scene.add(p);
    particles.push({
      mesh: p,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (0.7 + Math.random() * 0.9) * speed,
      vz: (Math.random() - 0.5) * 0.8,
      life: 0.65 + Math.random() * 0.4
    });
  }
}

// ============================================================================
// RECIPE MATCHING & ITEM HELPERS
// ============================================================================
function getItemDisplayName(held) {
  if (!held) return '👐 Empty Hands';
  if (held.kind === 'plate') {
    if (held.dishId) {
      const r = RECIPES.find((x) => x.id === held.dishId);
      return r ? `🍽️ ${r.emoji} ${r.name}` : '🍽️ Plated Dish';
    }
    if (!held.components || held.components.length === 0) {
      return '🍽️ Clean Gold Plate';
    }
    const names = held.components.map((cid) => (INGREDIENTS[cid] || PROCESSED[cid])?.emoji || cid);
    return `🍽️ Plate [${names.join(' + ')}]`;
  }
  const info = INGREDIENTS[held.id] || PROCESSED[held.id];
  return info ? `${info.emoji} ${info.name}` : held.id;
}

function refreshChefHeldVisual(actor) {
  const anchor = actor.mesh.userData.carryAnchor;
  while (anchor.children.length > 0) anchor.remove(anchor.children[0]);
  if (actor.held) {
    const foodMesh = createFoodMesh(actor.held);
    anchor.add(foodMesh);
    actor.mesh.userData.handL.position.set(-0.24, 0.86, 0.42);
    actor.mesh.userData.handR.position.set(0.24, 0.86, 0.42);
  } else {
    actor.mesh.userData.handL.position.set(-0.36, 0.76, 0.22);
    actor.mesh.userData.handR.position.set(0.36, 0.76, 0.22);
  }
  if (actor === player) {
    document.getElementById('held-content').textContent = getItemDisplayName(player.held);
  }
}

function refreshStationHeldVisual(st) {
  while (st.itemAnchor.children.length > 0) st.itemAnchor.remove(st.itemAnchor.children[0]);
  if (st.heldItem) {
    st.itemAnchor.add(createFoodMesh(st.heldItem));
  }
}

// Checks if components on a plate match a non-oven/non-drink instant assembly recipe!
function evaluatePlateRecipe(components) {
  const sorted = [...components].sort().join('|');
  for (const r of RECIPES) {
    if (r.stationBake) continue; // Requires Oven or Drink Bar
    const rSorted = [...r.components].sort().join('|');
    if (sorted === rSorted) {
      return r.id;
    }
  }
  return null;
}

// Checks if components match an Oven-baked or Drink-bar recipe
function evaluateStationBakeRecipe(components, stationType) {
  const sorted = [...components].sort().join('|');
  for (const r of RECIPES) {
    if (r.stationBake === stationType) {
      const rSorted = [...r.components].sort().join('|');
      if (sorted === rSorted) {
        return r.id;
      }
    }
  }
  return null;
}

function getToolDuration(toolKey, baseSeconds = 3.2) {
  const lvl = state.toolLevels[toolKey] || 1;
  // Each upgrade cuts cooking/prep time markedly (from 3.2s down to ~0.55s at Lv 8!)
  return Math.max(0.45, baseSeconds * Math.pow(0.8, lvl - 1));
}

// ============================================================================
// STATION & CUSTOMER INTERACTION LOGIC
// ============================================================================
let activePantryStation = null;

function openPantryPopup(station) {
  activePantryStation = station;
  const popup = document.getElementById('pantry-popup');
  const grid = document.getElementById('pantry-grid');
  document.getElementById('pantry-title').textContent = `${station.icon} ${station.title}`;
  grid.innerHTML = '';

  station.items.forEach((itemId, idx) => {
    const info = INGREDIENTS[itemId];
    const btn = document.createElement('button');
    btn.className = 'pantry-item-btn';
    btn.innerHTML = `
      <span class="pantry-emoji">${info.emoji}</span>
      <div>
        <div style="font-weight:800;font-size:0.9rem;">[${idx + 1}] ${info.name}</div>
        <div style="font-size:0.72rem;color:#94a3b8;">Fresh Stock</div>
      </div>
    `;
    btn.onclick = () => pickFromPantry(itemId);
    grid.appendChild(btn);
  });

  popup.style.display = 'flex';
}

function closePantryPopup() {
  activePantryStation = null;
  document.getElementById('pantry-popup').style.display = 'none';
}

function pickFromPantry(itemId, actor = player) {
  if (!INGREDIENTS[itemId]) return;
  if (mp.role === 'guest' && actor === player) {
    mp.sendPacket({ type: 'guest_action', action: { kind: 'pantry_pick', itemId } });
  }
  if (actor.held && actor.held.kind === 'plate' && !actor.held.dishId) {
    actor.held.components.push(itemId);
    const matched = evaluatePlateRecipe(actor.held.components);
    if (matched) {
      actor.held.dishId = matched;
      sound.playDing();
      spawnParticles(actor.x, 1.3, actor.z, 0xffd166, 10, 1.6);
    } else {
      sound.playPickup();
    }
  } else {
    actor.held = { kind: 'item', id: itemId };
    sound.playPickup();
  }
  refreshChefHeldVisual(actor);
  if (actor === player) closePantryPopup();
}

function tryCombineOnPlate(plateObj, itemObj) {
  if (plateObj.dishId) return false;
  if (itemObj.kind !== 'item') return false;
  if (plateObj.components.length >= 5) return false;
  plateObj.components.push(itemObj.id);
  const matched = evaluatePlateRecipe(plateObj.components);
  if (matched) {
    plateObj.dishId = matched;
    sound.playDing();
  } else {
    sound.playDrop();
  }
  return true;
}

function interactWithStation(st, actor = player) {
  // If Online Guest interacts with a shared station, notify Host too so authoritative kitchen updates!
  if (mp.role === 'guest' && actor === player && st.type !== 'pantry') {
    mp.sendPacket({
      type: 'guest_action',
      action: { kind: 'station', stationId: st.id, held: player.held }
    });
  }

  // 1. Pantry Crate
  if (st.type === 'pantry') {
    if (actor === player) {
      openPantryPopup(st);
    } else {
      // For Local Chef 2 on keyboard, cycle through the 4 pantry items cleanly on each press!
      const idx = (actor.pantryIndex || 0) % st.items.length;
      actor.pantryIndex = idx + 1;
      const picked = st.items[idx];
      pickFromPantry(picked, actor);
      spawnFloatingText(st.x, 1.6, st.z, `${INGREDIENTS[picked].emoji} ${INGREDIENTS[picked].name}`, '#4ade80');
    }
    return;
  }

  // 2. Trash Bin
  if (st.type === 'trash') {
    if (actor.held) {
      actor.held = null;
      refreshChefHeldVisual(actor);
      sound.playDrop();
      spawnFloatingText(st.x, 1.4, st.z, '🗑️ Cleared', '#94a3b8');
    }
    return;
  }

  // 3. Clean Gold Plates Stack
  if (st.type === 'plates') {
    if (!actor.held) {
      actor.held = { kind: 'plate', components: [], dishId: null };
      refreshChefHeldVisual(actor);
      sound.playPickup();
    } else if (actor.held.kind === 'item') {
      const newPlate = { kind: 'plate', components: [actor.held.id], dishId: null };
      const matched = evaluatePlateRecipe(newPlate.components);
      if (matched) {
        newPlate.dishId = matched;
        sound.playDing();
      } else {
        sound.playPickup();
      }
      actor.held = newPlate;
      refreshChefHeldVisual(actor);
    }
    return;
  }

  // 4. Plating / Assembly Counter
  if (st.type === 'counter') {
    if (!st.heldItem && actor.held) {
      st.heldItem = actor.held;
      actor.held = null;
      refreshStationHeldVisual(st);
      refreshChefHeldVisual(actor);
      sound.playDrop();
    } else if (st.heldItem && !actor.held) {
      actor.held = st.heldItem;
      st.heldItem = null;
      refreshStationHeldVisual(st);
      refreshChefHeldVisual(actor);
      sound.playPickup();
    } else if (st.heldItem && actor.held) {
      if (st.heldItem.kind === 'plate' && actor.held.kind === 'item') {
        if (tryCombineOnPlate(st.heldItem, actor.held)) {
          actor.held = null;
          refreshStationHeldVisual(st);
          refreshChefHeldVisual(actor);
          spawnParticles(st.x, 1.25, st.z, 0xffd166, 8);
        }
      } else if (actor.held.kind === 'plate' && st.heldItem.kind === 'item') {
        if (tryCombineOnPlate(actor.held, st.heldItem)) {
          st.heldItem = null;
          refreshStationHeldVisual(st);
          refreshChefHeldVisual(actor);
          spawnParticles(st.x, 1.25, st.z, 0xffd166, 8);
        }
      } else if (actor.held.kind === 'item' && st.heldItem.kind === 'item') {
        const comboPlate = { kind: 'plate', components: [st.heldItem.id, actor.held.id], dishId: null };
        comboPlate.dishId = evaluatePlateRecipe(comboPlate.components);
        st.heldItem = comboPlate;
        actor.held = null;
        refreshStationHeldVisual(st);
        refreshChefHeldVisual(actor);
        sound.playDing();
        spawnParticles(st.x, 1.25, st.z, 0x4ade80, 9);
      }
    }
    return;
  }

  // 5. Processing Appliances: Chop, Grill, Fryer, Brick Oven, Drink Bar
  if (st.processTimer > 0) {
    spawnFloatingText(st.x, 1.6, st.z, '⏳ Cooking...', '#fbbf24');
    return;
  }

  if (st.heldItem && !actor.held) {
    actor.held = st.heldItem;
    st.heldItem = null;
    refreshStationHeldVisual(st);
    refreshChefHeldVisual(actor);
    sound.playPickup();
    return;
  }

  if (st.heldItem && actor.held && actor.held.kind === 'plate' && !actor.held.dishId) {
    if (st.heldItem.kind === 'item') {
      if (tryCombineOnPlate(actor.held, st.heldItem)) {
        st.heldItem = null;
        refreshStationHeldVisual(st);
        refreshChefHeldVisual(actor);
      }
      return;
    } else if (st.heldItem.kind === 'plate' && st.heldItem.dishId && actor.held.components.length === 0) {
      actor.held = st.heldItem;
      st.heldItem = null;
      refreshStationHeldVisual(st);
      refreshChefHeldVisual(actor);
      sound.playPickup();
      return;
    }
  }

  if (!st.heldItem && actor.held) {
    if (st.type === 'chop' || st.type === 'grill' || st.type === 'fryer') {
      if (actor.held.kind === 'item') {
        const outId = STATION_PROCESSES[st.type]?.[actor.held.id];
        if (outId) {
          st.heldItem = actor.held;
          actor.held = null;
          refreshChefHeldVisual(actor);
          refreshStationHeldVisual(st);
          st.processDuration = getToolDuration(st.toolKey, st.type === 'chop' ? 2.4 : 3.4);
          st.processTimer = st.processDuration;
          st.processOutput = { kind: 'item', id: outId };
          st.type === 'chop' ? sound.playChop() : sound.playSizzle();
          spawnParticles(st.x, 1.2, st.z, st.type === 'chop' ? 0xffffff : 0xff9f1c, 6);
        } else {
          spawnFloatingText(st.x, 1.5, st.z, `Cannot ${st.type} this!`, '#f87171');
          sound.playFail();
        }
      }
    } else if (st.type === 'oven') {
      if (actor.held.kind === 'plate' && !actor.held.dishId) {
        const bakeDish = evaluateStationBakeRecipe(actor.held.components, 'oven');
        if (bakeDish) {
          st.heldItem = actor.held;
          actor.held = null;
          refreshChefHeldVisual(actor);
          refreshStationHeldVisual(st);
          st.processDuration = getToolDuration('oven', 3.8);
          st.processTimer = st.processDuration;
          st.processOutput = { kind: 'plate', components: [], dishId: bakeDish };
          sound.playSizzle();
          spawnParticles(st.x, 1.3, st.z, 0xff6b00, 9);
        } else {
          spawnFloatingText(st.x, 1.5, st.z, 'Check Oven Recipe in Menu!', '#f87171');
          sound.playFail();
        }
      } else {
        spawnFloatingText(st.x, 1.5, st.z, 'Assemble on Plate first!', '#fbbf24');
      }
    } else if (st.type === 'drink') {
      const comps =
        actor.held.kind === 'item'
          ? [actor.held.id]
          : actor.held.kind === 'plate' && !actor.held.dishId
            ? actor.held.components
            : [];
      const drinkDish = evaluateStationBakeRecipe(comps, 'drink');
      if (drinkDish) {
        st.heldItem = actor.held;
        actor.held = null;
        refreshChefHeldVisual(actor);
        refreshStationHeldVisual(st);
        st.processDuration = getToolDuration('drink', 2.6);
        st.processTimer = st.processDuration;
        st.processOutput = { kind: 'plate', components: [], dishId: drinkDish };
        sound.playSizzle();
        spawnParticles(st.x, 1.3, st.z, 0x38bdf8, 8);
      } else {
        spawnFloatingText(st.x, 1.5, st.z, 'Use Roast Espresso or Chopped Berries!', '#fbbf24');
        sound.playFail();
      }
    }
  }
}

function interactWithTable(tbl, actor = player) {
  if (!tbl.customer || tbl.customer.phase !== 'waiting') return;

  if (actor.held && actor.held.kind === 'plate' && actor.held.dishId === tbl.customer.recipe.id) {
    if (mp.role === 'guest' && actor === player) {
      mp.sendPacket({
        type: 'guest_action',
        action: { kind: 'serve_table', tableId: tbl.id, dishId: actor.held.dishId }
      });
      actor.held = null;
      refreshChefHeldVisual(actor);
      sound.playCash();
      return;
    }
    completeOrderAtTable(tbl, actor);
  } else {
    const wanted = tbl.customer.recipe;
    spawnFloatingText(tbl.x, 1.8, tbl.z, `Wants ${wanted.emoji} ${wanted.name}!`, '#fde68a');
    sound.playFail();
  }
}

// ============================================================================
// CUSTOMERS & HOTEL DINING SIMULATION
// ============================================================================
const customers = [];
let spawnCooldown = 1.5;

function spawnCustomer() {
  const freeTables = world.tables.filter((t) => t.unlocked && !t.customer);
  if (freeTables.length === 0) return;

  const tbl = freeTables[Math.floor(Math.random() * freeTables.length)];
  const availableRecipes = RECIPES.filter((r) => state.unlockedRecipes.has(r.id));
  const recipe = availableRecipes[Math.floor(Math.random() * availableRecipes.length)];

  const isVIP = Math.random() < Math.min(0.35, 0.08 + state.hotelLevel * 0.03);
  const mesh = createCustomerModel({ isVIP });
  mesh.position.set((Math.random() - 0.5) * 2.0, 0, 8.6);
  scene.add(mesh);

  const tier = HOTEL_TIERS[state.hotelLevel - 1];
  const decorBonus = (state.toolLevels.decorAmbiance - 1) * 5;
  const maxPatience = 62 + tier.patienceBonus + decorBonus + recipe.components.length * 10;

  const cust = {
    id: Math.random().toString(36).slice(2),
    mesh,
    x: mesh.position.x,
    z: mesh.position.z,
    rotY: Math.PI,
    table: tbl,
    recipe,
    isVIP,
    phase: 'walking_in', // 'walking_in' | 'waiting' | 'eating' | 'leaving'
    patience: maxPatience,
    maxPatience,
    eatTimer: 0
  };
  tbl.customer = cust;
  customers.push(cust);
  sound.playBell();
  renderOrdersUI();
}

function completeOrderAtTable(tbl, serverActor) {
  const cust = tbl.customer;
  if (!cust) return;

  serverActor.held = null;
  refreshChefHeldVisual(serverActor);

  // Place 3D dish on the dining table while customer eats!
  tbl.servedMesh = createFoodMesh({ kind: 'plate', components: [], dishId: cust.recipe.id });
  tbl.dishAnchor.add(tbl.servedMesh);

  const tier = HOTEL_TIERS[state.hotelLevel - 1];
  const speedRatio = cust.patience / cust.maxPatience;
  const speedTip = speedRatio > 0.65 ? 1.25 : speedRatio > 0.35 ? 1.1 : 1.0;
  const vipMult = cust.isVIP ? 1.75 : 1.0;

  state.combo = Math.min(3.0, +(state.combo + 0.15).toFixed(2));
  state.comboTimer = 22;

  const payout = Math.round(cust.recipe.price * tier.tipMultiplier * speedTip * vipMult * state.combo);
  state.coins += payout;
  state.totalServed += 1;

  cust.phase = 'eating';
  cust.eatTimer = 3.2;

  sound.playCash();
  spawnParticles(tbl.x, 1.3, tbl.z, 0x4ade80, 14, 1.9);
  spawnFloatingText(
    tbl.x,
    1.9,
    tbl.z,
    `+$${payout} ${cust.isVIP ? '👑 VIP TIP!' : '✨'}`,
    cust.isVIP ? '#fbbf24' : '#4ade80'
  );

  saveProgress();
  updateHUD();
  renderOrdersUI();
}

// ============================================================================
// SMART PREP [Q] & AI SOUS-CHEF BOTS!
// ============================================================================
// Smart Prep [Q] helps players quickly prepare complex 20-dish recipes step-by-step without tedium!
function triggerSmartPrep() {
  const waitingCusts = customers.filter((c) => c.phase === 'waiting');
  if (waitingCusts.length === 0) {
    spawnFloatingText(player.x, 2.0, player.z, 'Waiting for next guest!', '#38bdf8');
    return;
  }

  // Pick most urgent waiting customer
  waitingCusts.sort((a, b) => a.patience - b.patience);
  const targetOrder = waitingCusts[0];
  const recipe = targetOrder.recipe;

  // If player already holds the finished dish, walk straight to the customer's table and serve!
  if (player.held && player.held.kind === 'plate' && player.held.dishId === recipe.id) {
    player.targetPos = { x: targetOrder.table.x, z: targetOrder.table.z - 1.35, table: targetOrder.table };
    spawnFloatingText(player.x, 2.0, player.z, `⚡ Delivering ${recipe.emoji}!`, '#4ade80');
    return;
  }

  // Check if any appliance or counter already has the finished dish ready to pick up
  const readySt = world.stations.find(
    (s) => s.heldItem && s.heldItem.kind === 'plate' && s.heldItem.dishId === recipe.id && s.processTimer <= 0
  );
  if (readySt && !player.held) {
    player.targetPos = { x: readySt.x, z: readySt.z + 1.25, station: readySt };
    return;
  }

  // Express Smart-Cook Assist: For $5 ingredients fee (or free if low coins), assemble next step onto Chef's hands!
  if (!player.held) {
    // Check if any appliance finished cooking a required component
    for (const comp of recipe.components) {
      const doneApp = world.stations.find(
        (s) => s.heldItem && s.heldItem.kind === 'item' && s.heldItem.id === comp && s.processTimer <= 0
      );
      if (doneApp) {
        player.targetPos = { x: doneApp.x, z: doneApp.z + 1.25, station: doneApp };
        spawnFloatingText(player.x, 2.0, player.z, `⚡ Grabbing cooked item!`, '#38bdf8');
        return;
      }
    }
  }

  // Find a plating counter (or hold a plate) and check what component is still missing
  let plateCounter = world.stations.find(
    (s) => s.type === 'counter' && s.heldItem && s.heldItem.kind === 'plate' && !s.heldItem.dishId
  );
  if (!plateCounter) {
    plateCounter = world.stations.find((s) => s.type === 'counter' && !s.heldItem);
  }

  const existingComps =
    player.held && player.held.kind === 'plate'
      ? player.held.components
      : plateCounter?.heldItem?.components || [];

  const neededList = [...recipe.components];
  for (const c of existingComps) {
    const idx = neededList.indexOf(c);
    if (idx !== -1) neededList.splice(idx, 1);
  }

  if (neededList.length === 0 && recipe.stationBake) {
    // Ready to bake in Oven or Drink Bar!
    const bakeSt = world.stations.find((s) => s.type === recipe.stationBake && !s.heldItem && s.processTimer <= 0);
    if (bakeSt) {
      if (!player.held && plateCounter?.heldItem) {
        player.held = plateCounter.heldItem;
        plateCounter.heldItem = null;
        refreshStationHeldVisual(plateCounter);
        refreshChefHeldVisual(player);
      }
      player.targetPos = { x: bakeSt.x, z: bakeSt.z + 1.25, station: bakeSt };
      spawnFloatingText(player.x, 2.0, player.z, `⚡ Heading to ${bakeSt.title}!`, '#fbbf24');
      return;
    }
  }

  if (neededList.length > 0) {
    const nextComp = neededList[0];
    // Is nextComp raw or processed?
    if (INGREDIENTS[nextComp]) {
      if (!player.held) {
        player.held = { kind: 'plate', components: [nextComp], dishId: null };
        player.held.dishId = evaluatePlateRecipe(player.held.components);
      } else if (player.held.kind === 'plate' && !player.held.dishId) {
        player.held.components.push(nextComp);
        player.held.dishId = evaluatePlateRecipe(player.held.components);
      }
      refreshChefHeldVisual(player);
      sound.playPickup();
      spawnFloatingText(player.x, 2.0, player.z, `⚡ Grabbed ${INGREDIENTS[nextComp].emoji}!`, '#38bdf8');
      return;
    }

    // Find how to produce processed ingredient (e.g. cooked_meat, fried_potato, chopped_fish)
    for (const [stType, map] of Object.entries(STATION_PROCESSES)) {
      for (const [inputId, outId] of Object.entries(map)) {
        if (outId === nextComp && INGREDIENTS[inputId]) {
          const freeApp = world.stations.find((s) => s.type === stType && !s.heldItem && s.processTimer <= 0);
          if (freeApp && !player.held) {
            player.held = { kind: 'item', id: inputId };
            refreshChefHeldVisual(player);
            player.targetPos = { x: freeApp.x, z: freeApp.z + 1.25, station: freeApp };
            sound.playPickup();
            spawnFloatingText(
              player.x,
              2.0,
              player.z,
              `⚡ Prepping ${INGREDIENTS[inputId].emoji} -> ${freeApp.icon}`,
              '#fbbf24'
            );
            return;
          }
        }
      }
    }
  }
}

// Autonomous 3D AI Sous-Chef Bots (Unlocked by upgrading 'sousChef' tool!)
const sousBots = [];
function syncSousChefBots() {
  const desiredCount = Math.max(0, (state.toolLevels.sousChef || 1) - 1);
  while (sousBots.length < desiredCount) {
    const idx = sousBots.length;
    const botMesh = createChefModel({ isBot: true, accentColor: 0x00bbf9 });
    const bx = -4.0 + idx * 2.5;
    const bz = -1.8;
    botMesh.position.set(bx, 0, bz);
    scene.add(botMesh);
    sousBots.push({
      mesh: botMesh,
      x: bx,
      z: bz,
      rotY: 0,
      held: null,
      state: 'idle', // 'idle' | 'cooking' | 'delivering'
      timer: 1.5,
      targetTable: null,
      workStation: null
    });
  }
}
syncSousChefBots();

function updateSousBots(dt) {
  const botSpeed = 3.8 + state.toolLevels.sousChef * 0.45;

  sousBots.forEach((bot, bIdx) => {
    if (bot.state === 'idle') {
      bot.timer -= dt;
      if (bot.timer <= 0) {
        // Find an unclaimed waiting customer
        const claimedTables = new Set(sousBots.map((b) => b.targetTable));
        const candidate = customers.find((c) => c.phase === 'waiting' && !claimedTables.has(c.table));
        if (candidate) {
          bot.targetTable = candidate.table;
          // Walk to a kitchen appliance to prepare their order
          const apps = world.stations.filter((s) => ['grill', 'oven', 'fryer', 'drink'].includes(s.type));
          bot.workStation = apps[bIdx % apps.length];
          bot.state = 'going_to_cook';
        } else {
          bot.timer = 1.0;
        }
      }
    } else if (bot.state === 'going_to_cook') {
      if (!bot.targetTable?.customer || bot.targetTable.customer.phase !== 'waiting') {
        bot.state = 'idle';
        bot.targetTable = null;
        return;
      }
      const tx = bot.workStation.x;
      const tz = bot.workStation.z + 1.35;
      if (moveActorTowards(bot, tx, tz, botSpeed, dt)) {
        bot.state = 'cooking_dish';
        bot.timer = Math.max(1.8, 5.2 - state.toolLevels.sousChef * 0.65);
        spawnParticles(bot.workStation.x, 1.25, bot.workStation.z, 0x00f5d4, 6);
      }
    } else if (bot.state === 'cooking_dish') {
      if (!bot.targetTable?.customer || bot.targetTable.customer.phase !== 'waiting') {
        bot.state = 'idle';
        bot.targetTable = null;
        return;
      }
      bot.timer -= dt;
      if (bot.timer <= 0) {
        bot.held = {
          kind: 'plate',
          components: [],
          dishId: bot.targetTable.customer.recipe.id
        };
        refreshChefHeldVisual(bot);
        sound.playDing();
        bot.state = 'delivering';
      }
    } else if (bot.state === 'delivering') {
      if (!bot.targetTable?.customer || bot.targetTable.customer.phase !== 'waiting') {
        bot.held = null;
        refreshChefHeldVisual(bot);
        bot.state = 'idle';
        bot.targetTable = null;
        return;
      }
      const tx = bot.targetTable.x;
      const tz = bot.targetTable.z - 1.35;
      if (moveActorTowards(bot, tx, tz, botSpeed, dt)) {
        completeOrderAtTable(bot.targetTable, bot);
        bot.targetTable = null;
        bot.state = 'idle';
        bot.timer = 1.2;
      }
    }
  });
}

function moveActorTowards(actor, tx, tz, speed, dt) {
  const dx = tx - actor.x;
  const dz = tz - actor.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.25) return true;
  const step = Math.min(dist, speed * dt);
  actor.x += (dx / dist) * step;
  actor.z += (dz / dist) * step;
  actor.rotY = Math.atan2(dx, dz);
  actor.mesh.position.set(actor.x, Math.abs(Math.sin(performance.now() * 0.012)) * 0.06, actor.z);
  actor.mesh.rotation.y = actor.rotY;
  return false;
}

// ============================================================================
// INPUT HANDLING (WASD + Arrows + Raycast Click-to-Move/Interact + Shortcuts)
// ============================================================================
const keys = {};
window.addEventListener('keydown', (e) => {
  // Do not hijack typing inside Multiplayer room code or Chef Name input boxes!
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
    return;
  }

  keys[e.code] = true;

  // Quick number keys inside Pantry Popup
  if (activePantryStation && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
    const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
    const itemId = activePantryStation.items[idx];
    if (itemId) pickFromPantry(itemId, player);
    return;
  }

  if (e.code === 'Escape') {
    closePantryPopup();
    document.getElementById('modal-upgrades').style.display = 'none';
    document.getElementById('modal-menu').style.display = 'none';
    document.getElementById('modal-mp').style.display = 'none';
    return;
  }

  if (!state.started) return;

  if (e.code === 'KeyE' || e.code === 'Space') {
    e.preventDefault();
    handleNearestInteract(player);
  } else if (player2.enabled && (e.code === 'Enter' || e.code === 'Slash')) {
    e.preventDefault();
    handleNearestInteract(player2);
  } else if (e.code === 'KeyQ') {
    triggerSmartPrep();
  } else if (e.code === 'KeyT') {
    e.preventDefault();
    openAndFocusChat();
  } else if (e.code === 'KeyC') {
    cycleCameraMode();
  } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && player.dashCooldown <= 0) {
    player.dashTimer = 0.26;
    player.dashCooldown = 1.1;
    spawnParticles(player.x, 0.3, player.z, 0x38bdf8, 6, 1.2);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Raycaster for 3D Mouse/Touch Click-to-Walk & Click-Station-to-Interact
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!state.started) return;
  if (activePantryStation) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hitPoint = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return;

  const hx = THREE.MathUtils.clamp(hitPoint.x, -10.0, 10.0);
  const hz = THREE.MathUtils.clamp(hitPoint.z, -7.2, 7.6);

  // Check if user clicked on/near a Kitchen Station
  let clickedStation = null;
  let bestStDist = 1.45;
  for (const st of world.stations) {
    const d = Math.hypot(hx - st.x, hz - st.z);
    if (d < bestStDist) {
      bestStDist = d;
      clickedStation = st;
    }
  }

  if (clickedStation) {
    // Approach point right in front of station
    const approachX = clickedStation.x < -8.5 ? clickedStation.x + 1.45 : clickedStation.x > 8.5 ? clickedStation.x - 1.45 : clickedStation.x;
    const approachZ = clickedStation.z < -6.2 ? clickedStation.z + 1.45 : clickedStation.z;
    player.targetPos = { x: approachX, z: approachZ, station: clickedStation };
    showClickRing(clickedStation.x, clickedStation.z);
    return;
  }

  // Check if user clicked on an unlocked Dining Table
  let clickedTable = null;
  let bestTblDist = 1.5;
  for (const tbl of world.tables) {
    if (!tbl.unlocked) continue;
    const d = Math.hypot(hx - tbl.x, hz - tbl.z);
    if (d < bestTblDist) {
      bestTblDist = d;
      clickedTable = tbl;
    }
  }

  if (clickedTable) {
    player.targetPos = { x: clickedTable.x, z: clickedTable.z - 1.35, table: clickedTable };
    showClickRing(clickedTable.x, clickedTable.z);
    return;
  }

  player.targetPos = { x: hx, z: hz };
  showClickRing(hx, hz);
});

function showClickRing(x, z) {
  clickMarker.position.set(x, 0.05, z);
  clickMarker.material.opacity = 0.9;
}

function findNearestInteractable(actor = player) {
  let best = null;
  let bestDist = 2.15;

  for (const st of world.stations) {
    const d = Math.hypot(actor.x - st.x, actor.z - st.z);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'station', ref: st };
    }
  }
  for (const tbl of world.tables) {
    if (!tbl.unlocked) continue;
    const d = Math.hypot(actor.x - tbl.x, actor.z - tbl.z);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'table', ref: tbl };
    }
  }
  return best;
}

function handleNearestInteract(actor = player) {
  if (actor === player && activePantryStation) {
    closePantryPopup();
    return;
  }
  const nearest = findNearestInteractable(actor);
  if (!nearest) return;
  if (nearest.kind === 'station') interactWithStation(nearest.ref, actor);
  else if (nearest.kind === 'table') interactWithTable(nearest.ref, actor);
}

// ============================================================================
// UI MODALS: HOTEL UPGRADES (10 TIERS), TOOLS (8 TIERS), & 20 FOOD MENU
// ============================================================================
function updateHUD() {
  const tier = HOTEL_TIERS[state.hotelLevel - 1];
  document.getElementById('hud-stars').textContent = tier.stars;
  document.getElementById('hud-hotel-name').textContent = tier.name;
  document.getElementById('hud-hotel-sub').textContent =
    `Tier ${state.hotelLevel}/${HOTEL_TIERS.length} • +${Math.round((tier.tipMultiplier - 1) * 100)}% Tips`;

  document.getElementById('hud-coins').textContent = `$${state.coins.toLocaleString()}`;
  document.getElementById('hud-served').textContent = state.totalServed.toString();
  document.getElementById('hud-combo').textContent = `x${state.combo.toFixed(1)}`;
  document.getElementById('hud-menu-count').textContent = `${state.unlockedRecipes.size}/${RECIPES.length}`;

  // Show notification dot if any upgrade or recipe is affordable!
  const nextHotel = HOTEL_TIERS[state.hotelLevel];
  let canBuySomething = nextHotel && state.coins >= nextHotel.cost;
  if (!canBuySomething) {
    for (const key of Object.keys(TOOL_UPGRADES)) {
      const cfg = TOOL_UPGRADES[key];
      const lvl = state.toolLevels[key] || 1;
      if (lvl < cfg.maxLevel) {
        const cost = Math.round(cfg.baseCost * Math.pow(cfg.costScale, lvl - 1));
        if (state.coins >= cost) {
          canBuySomething = true;
          break;
        }
      }
    }
  }
  document.getElementById('upgrade-dot').style.display = canBuySomething ? 'inline-block' : 'none';
}

function renderUpgradesModal() {
  // 1. Hotel Prestige Banner + 10-Tier Roadmap
  const banner = document.getElementById('hotel-upgrade-banner');
  const nextTier = HOTEL_TIERS[state.hotelLevel];

  if (nextTier) {
    const canAfford = state.coins >= nextTier.cost;
    banner.innerHTML = `
      <div class="hotel-next-card">
        <div>
          <div style="font-size:0.78rem;color:#fbbf24;font-weight:800;">NEXT GRAND HOTEL EXPANSION (TIER ${nextTier.level}/10)</div>
          <h3 style="font-size:1.25rem;margin-top:3px;">${nextTier.stars} ${nextTier.name}</h3>
          <p style="font-size:0.84rem;color:#cbd5e1;margin-top:4px;">${nextTier.desc}</p>
        </div>
        <button class="buy-btn" id="btn-buy-hotel-tier" ${canAfford ? '' : 'disabled'}>
          🏨 Upgrade Hotel ($${nextTier.cost.toLocaleString()})
        </button>
      </div>
    `;
    document.getElementById('btn-buy-hotel-tier').onclick = () => {
      if (state.coins < nextTier.cost) return;
      state.coins -= nextTier.cost;
      state.hotelLevel += 1;
      sound.playUpgrade();
      applyHotelTierVisuals(world, state.hotelLevel, state.toolLevels.decorAmbiance, state.toolLevels);
      spawnParticles(0, 2.2, 2.0, 0xffd700, 26, 2.5);
      spawnFloatingText(0, 2.5, 1.5, `🎉 UPGRADED TO ${nextTier.name.toUpperCase()}!`, '#fbbf24');
      saveProgress();
      updateHUD();
      renderUpgradesModal();
    };
  } else {
    banner.innerHTML = `
      <div class="hotel-next-card">
        <div>
          <h3 style="font-size:1.25rem;color:#fde68a;">👑 MAXIMUM CELESTIAL EMPIRE REACHED!</h3>
          <p style="font-size:0.85rem;color:#cbd5e1;">Your 5-Star Palace is at peak architectural prestige (+325% VIP Tips)!</p>
        </div>
      </div>
    `;
  }

  const tierList = document.getElementById('hotel-tier-list');
  tierList.innerHTML = HOTEL_TIERS.map((t) => {
    const cls = t.level === state.hotelLevel ? 'current' : t.level < state.hotelLevel ? 'unlocked' : '';
    return `
      <div class="tier-card ${cls}">
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:0.86rem;">
          <span>Lv.${t.level} ${t.name}</span>
          <span>${t.stars}</span>
        </div>
        <div style="font-size:0.74rem;color:#cbd5e1;margin-top:4px;">${t.desc}</div>
        <div style="font-size:0.72rem;color:#4ade80;margin-top:6px;font-weight:700;">
          Tables: ${t.tables} • Tips: x${t.tipMultiplier.toFixed(2)}
        </div>
      </div>
    `;
  }).join('');

  // 2. Kitchen Tools, Chef Speed, Decor & AI Sous-Chef Bots
  const toolsGrid = document.getElementById('tools-upgrade-grid');
  toolsGrid.innerHTML = '';

  Object.values(TOOL_UPGRADES).forEach((cfg) => {
    const lvl = state.toolLevels[cfg.id] || 1;
    const isMax = lvl >= cfg.maxLevel;
    const cost = Math.round(cfg.baseCost * Math.pow(cfg.costScale, lvl - 1));
    const canAfford = !isMax && state.coins >= cost;
    const tierName = cfg.tiers[Math.min(lvl - 1, cfg.tiers.length - 1)];
    const nextTierName = !isMax ? cfg.tiers[Math.min(lvl, cfg.tiers.length - 1)] : 'MAXED';

    let dotsHtml = '<div class="lvl-dots">';
    for (let i = 1; i <= cfg.maxLevel; i++) {
      dotsHtml += `<div class="lvl-dot ${i <= lvl ? 'on' : ''}"></div>`;
    }
    dotsHtml += '</div>';

    const card = document.createElement('div');
    card.className = 'upgrade-card';
    card.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>${cfg.icon} ${cfg.name}</h3>
          <span style="font-size:0.76rem;color:#fbbf24;font-weight:800;">Lv.${lvl}/${cfg.maxLevel}</span>
        </div>
        <div style="font-size:0.78rem;color:#38bdf8;font-weight:700;margin-top:3px;">Current: ${tierName}</div>
        ${dotsHtml}
        <p style="font-size:0.75rem;color:#cbd5e1;margin-top:7px;line-height:1.35;">${cfg.desc}</p>
      </div>
      <button class="buy-btn" ${canAfford ? '' : 'disabled'}>
        ${isMax ? '✨ MAX LEVEL' : `⬆️ ${nextTierName} ($${cost.toLocaleString()})`}
      </button>
    `;

    card.querySelector('button').onclick = () => {
      if (isMax || state.coins < cost) return;
      state.coins -= cost;
      state.toolLevels[cfg.id] = lvl + 1;
      sound.playUpgrade();
      applyHotelTierVisuals(world, state.hotelLevel, state.toolLevels.decorAmbiance, state.toolLevels);
      syncSousChefBots();
      spawnParticles(player.x, 1.5, player.z, 0x38bdf8, 16, 2.0);
      saveProgress();
      updateHUD();
      renderUpgradesModal();
    };
    toolsGrid.appendChild(card);
  });
}

function renderMenuModal() {
  const grid = document.getElementById('recipes-grid');
  grid.innerHTML = '';

  RECIPES.forEach((r) => {
    const isUnlocked = state.unlockedRecipes.has(r.id);
    const hotelReqMet = state.hotelLevel >= r.minHotelLevel;
    const canUnlock = !isUnlocked && hotelReqMet && state.coins >= r.unlockCost;

    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.style.borderColor = isUnlocked ? 'rgba(74, 222, 128, 0.5)' : 'rgba(148, 163, 184, 0.25)';

    card.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>${r.emoji} ${r.name}</h3>
          <span style="color:#4ade80;font-weight:800;font-size:0.88rem;">$${r.price}</span>
        </div>
        <div style="font-size:0.7rem;color:#fbbf24;font-weight:700;margin-top:2px;">
          ${r.category} • Min Hotel Lv.${r.minHotelLevel}
        </div>
        <div style="font-size:0.76rem;color:#e2e8f0;margin-top:8px;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:8px;">
          <b>Recipe:</b> ${r.guide}
        </div>
      </div>
      ${
        isUnlocked
          ? `<button class="buy-btn" disabled style="background:#14532d;color:#86efac;">✅ Active on Hotel Menu</button>`
          : !hotelReqMet
            ? `<button class="buy-btn" disabled>🔒 Needs Hotel Tier ${r.minHotelLevel}</button>`
            : `<button class="buy-btn" ${canUnlock ? '' : 'disabled'}>🔓 Unlock Dish ($${r.unlockCost})</button>`
      }
    `;

    if (!isUnlocked && hotelReqMet) {
      card.querySelector('button').onclick = () => {
        if (state.coins < r.unlockCost) return;
        state.coins -= r.unlockCost;
        state.unlockedRecipes.add(r.id);
        sound.playUpgrade();
        saveProgress();
        updateHUD();
        renderMenuModal();
      };
    }

    grid.appendChild(card);
  });
}

function renderOrdersUI() {
  const list = document.getElementById('orders-list');
  const waiting = customers.filter((c) => c.phase === 'waiting');

  list.innerHTML = waiting
    .map((c) => {
      const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
      const barCol = pct > 55 ? '#22c55e' : pct > 25 ? '#f59e0b' : '#ef4444';
      const tierMult = HOTEL_TIERS[state.hotelLevel - 1].tipMultiplier * (c.isVIP ? 1.75 : 1);
      const estPay = Math.round(c.recipe.price * tierMult);
      return `
        <div class="order-ticket ${c.isVIP ? 'vip' : ''}" data-cid="${c.id}">
          <div class="ticket-top">
            <span>${c.isVIP ? '👑 ' : ''}${c.recipe.emoji} ${c.recipe.name}</span>
            <span class="ticket-price">~$${estPay}</span>
          </div>
          <div class="ticket-guide">Table #${c.table.id + 1} • ${c.recipe.guide}</div>
          <div class="patience-bar">
            <div class="patience-fill" style="width:${pct}%;background:${barCol};"></div>
          </div>
        </div>
      `;
    })
    .join('');

  // Clicking an order ticket triggers Smart Prep step for convenience!
  list.querySelectorAll('.order-ticket').forEach((el) => {
    el.onclick = () => triggerSmartPrep();
  });
}

// ============================================================================
// FLOATING WORLD-SPACE 2D LABELS & POPUPS
// ============================================================================
const labelsLayer = document.getElementById('world-labels');
const stationTags = new Map();
const customerTags = new Map();

function projectToScreen(x, y, z) {
  const v = new THREE.Vector3(x, y, z);
  v.project(camera);
  if (v.z > 1) return null;
  return {
    sx: (v.x * 0.5 + 0.5) * window.innerWidth,
    sy: (-v.y * 0.5 + 0.5) * window.innerHeight
  };
}

function spawnFloatingText(x, y, z, text, color = '#4ade80') {
  const pt = projectToScreen(x, y, z);
  if (!pt) return;
  const el = document.createElement('div');
  el.className = 'floating-fx';
  el.style.left = `${pt.sx}px`;
  el.style.top = `${pt.sy}px`;
  el.style.color = color;
  el.textContent = text;
  labelsLayer.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function updateWorldLabels() {
  // Station tags (always show icon + progress bar when cooking or item placed)
  for (const st of world.stations) {
    let tag = stationTags.get(st.id);
    if (!tag) {
      tag = document.createElement('div');
      tag.className = 'world-tag';
      labelsLayer.appendChild(tag);
      stationTags.set(st.id, tag);
    }

    const pt = projectToScreen(st.x, 1.75, st.z);
    if (!pt) {
      tag.style.display = 'none';
      continue;
    }
    tag.style.display = 'block';
    tag.style.left = `${pt.sx}px`;
    tag.style.top = `${pt.sy}px`;

    if (st.processTimer > 0) {
      const pct = Math.min(100, ((st.processDuration - st.processTimer) / st.processDuration) * 100);
      tag.className = 'world-tag cooking';
      tag.innerHTML = `
        <div>${st.icon} Cooking...</div>
        <div class="mini-prog"><div class="mini-prog-fill" style="width:${pct}%"></div></div>
      `;
    } else if (st.heldItem) {
      tag.className = 'world-tag';
      tag.innerHTML = `✅ ${getItemDisplayName(st.heldItem)}`;
    } else {
      tag.className = 'world-tag';
      const lvlTxt = st.toolKey ? ` <span style="color:#fbbf24;">Lv.${state.toolLevels[st.toolKey]}</span>` : '';
      tag.innerHTML = `${st.icon} ${st.title.split('#')[0].trim()}${lvlTxt}`;
    }
  }

  // Customer speech bubbles above dining tables
  const activeIds = new Set(customers.map((c) => c.id));
  for (const [cid, el] of customerTags.entries()) {
    if (!activeIds.has(cid)) {
      el.remove();
      customerTags.delete(cid);
    }
  }

  for (const c of customers) {
    let bubble = customerTags.get(c.id);
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.className = 'world-tag order-bubble';
      labelsLayer.appendChild(bubble);
      customerTags.set(c.id, bubble);
    }

    if (c.phase !== 'waiting' && c.phase !== 'eating') {
      bubble.style.display = 'none';
      continue;
    }
    const pt = projectToScreen(c.mesh.position.x, 2.15, c.mesh.position.z);
    if (!pt) {
      bubble.style.display = 'none';
      continue;
    }
    bubble.style.display = 'block';
    bubble.style.left = `${pt.sx}px`;
    bubble.style.top = `${pt.sy}px`;

    if (c.phase === 'waiting') {
      const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
      const col = pct > 55 ? '#22c55e' : pct > 25 ? '#f59e0b' : '#ef4444';
      bubble.innerHTML = `
        <div>${c.isVIP ? '👑 ' : ''}${c.recipe.emoji} ${c.recipe.name}</div>
        <div class="mini-prog" style="width:100%;background:#e2e8f0;">
          <div class="mini-prog-fill" style="width:${pct}%;background:${col};"></div>
        </div>
      `;
    } else {
      bubble.innerHTML = `😋 Delicious! ⭐`;
    }
  }

  // Floating Name Badges over Local Chef 2 & Remote P2P Chefs!
  updateChefNameTags();
}

const chefNameTags = new Map();
function updateChefNameTags() {
  const activeActors = [];
  if (player2.enabled) {
    activeActors.push({ key: 'local_p2', name: '🟢 Chef 2 (You)', x: player2.x, z: player2.z });
  }
  for (const [pid, rc] of remoteChefs.entries()) {
    activeActors.push({ key: pid, name: `👨‍🍳 ${rc.name}`, x: rc.mesh.position.x, z: rc.mesh.position.z });
  }

  const keepKeys = new Set(activeActors.map((a) => a.key));
  for (const [k, el] of chefNameTags.entries()) {
    if (!keepKeys.has(k)) {
      el.remove();
      chefNameTags.delete(k);
    }
  }

  for (const a of activeActors) {
    let el = chefNameTags.get(a.key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'world-tag';
      el.style.borderColor = '#c4b5fd';
      el.style.background = 'rgba(30, 27, 75, 0.9)';
      labelsLayer.appendChild(el);
      chefNameTags.set(a.key, el);
    }
    const pt = projectToScreen(a.x, 2.05, a.z);
    if (!pt) {
      el.style.display = 'none';
      continue;
    }
    el.style.display = 'block';
    el.style.left = `${pt.sx}px`;
    el.style.top = `${pt.sy}px`;
    el.textContent = a.name;
  }

  // Update 3D Overhead Speech Bubbles for Chefs!
  updateChefSpeechBubbles();
}

// ============================================================================
// REAL-TIME P2P KITCHEN CHAT + 3D SPEECH BUBBLES
// ============================================================================
const chefSpeechMap = new Map(); // senderKey -> { text, expiresAt, el }
let unreadChatCount = 0;

function showChef3DSpeech(senderKey, text) {
  let entry = chefSpeechMap.get(senderKey);
  if (!entry) {
    const el = document.createElement('div');
    el.className = 'world-tag chef-speech';
    labelsLayer.appendChild(el);
    entry = { text, expiresAt: performance.now() + 4500, el };
    chefSpeechMap.set(senderKey, entry);
  } else {
    entry.text = text;
    entry.expiresAt = performance.now() + 4500;
  }
  entry.el.textContent = `💬 ${text}`;
}

function updateChefSpeechBubbles() {
  const now = performance.now();
  for (const [key, entry] of chefSpeechMap.entries()) {
    if (now > entry.expiresAt) {
      entry.el.remove();
      chefSpeechMap.delete(key);
      continue;
    }
    let ax = player.x;
    let az = player.z;
    if (key !== 'self' && key !== mp.myId) {
      const rc = remoteChefs.get(key);
      if (!rc) {
        entry.el.style.display = 'none';
        continue;
      }
      ax = rc.mesh.position.x;
      az = rc.mesh.position.z;
    }
    const pt = projectToScreen(ax, 2.55, az);
    if (!pt) {
      entry.el.style.display = 'none';
      continue;
    }
    entry.el.style.display = 'block';
    entry.el.style.left = `${pt.sx}px`;
    entry.el.style.top = `${pt.sy}px`;
  }
}

function appendChatMessageUI({ senderId, name, text, color = '#fde68a', isSelf = false }) {
  const box = document.getElementById('chat-messages');
  if (!box) return;
  const row = document.createElement('div');
  row.className = 'chat-msg';

  const authorSpan = document.createElement('span');
  authorSpan.className = 'chat-author';
  authorSpan.style.color = isSelf ? '#fde68a' : color;
  authorSpan.textContent = `${name}:`;

  const textSpan = document.createElement('span');
  textSpan.textContent = text;

  row.appendChild(authorSpan);
  row.appendChild(textSpan);
  box.appendChild(row);

  while (box.children.length > 50) {
    box.removeChild(box.firstChild);
  }
  box.scrollTop = box.scrollHeight;

  // Trigger 3D speech bubble right above that chef's head!
  showChef3DSpeech(isSelf ? 'self' : senderId, text);

  // If chat dock is minimized when a friend chats, increment unread badge!
  const dock = document.getElementById('chat-dock');
  if (!isSelf && dock && dock.classList.contains('minimized')) {
    unreadChatCount += 1;
    const dot = document.getElementById('chat-unread-dot');
    if (dot) {
      dot.textContent = unreadChatCount.toString();
      dot.style.display = 'inline-block';
    }
  }
}

function sendLocalChat(rawText) {
  const clean = (rawText || '').trim();
  if (!clean) return;
  const nameInput = document.getElementById('mp-chef-name');
  if (nameInput && nameInput.value.trim()) {
    mp.myName = nameInput.value.trim();
  }
  const msgObj = mp.sendChatMessage(clean, '#38bdf8');
  if (msgObj) {
    appendChatMessageUI(msgObj);
    sound.playPickup();
  }
}

function openAndFocusChat() {
  const dock = document.getElementById('chat-dock');
  const dot = document.getElementById('chat-unread-dot');
  if (dock) dock.classList.remove('minimized');
  unreadChatCount = 0;
  if (dot) dot.style.display = 'none';
  document.getElementById('chat-input')?.focus();
}

mp.onChatMessage = (chatObj) => {
  appendChatMessageUI({ ...chatObj, isSelf: false });
  sound.playBell();
};

// ============================================================================
// SERVERLESS MULTIPLAYER SYNC (WebRTC P2P + Multi-Tab + Couch Co-Op)
// ============================================================================
mp.onStatusChange = (statusText, count) => {
  const stEl = document.getElementById('mp-status-text');
  if (stEl) stEl.textContent = statusText;
  const cntEl = document.getElementById('hud-mp-count');
  if (cntEl) cntEl.textContent = `${count}P`;
};

mp.onToast = (msg) => {
  spawnFloatingText(player.x, 2.25, player.z, msg, '#c4b5fd');
};

mp.onRemoteChefUpdate = (peerId, data) => {
  let rc = remoteChefs.get(peerId);
  if (!rc) {
    const palette = [0x38bdf8, 0xa855f7, 0xf59e0b, 0xec4899];
    const col = data.color || palette[remoteChefs.size % palette.length];
    const mesh = createChefModel({ isBot: false, primaryColor: 0xffffff, accentColor: col });
    mesh.position.set(data.x || 0, 0, data.z || -2);
    scene.add(mesh);
    rc = {
      id: peerId,
      name: data.name || 'Friend Chef',
      mesh,
      targetX: data.x || 0,
      targetZ: data.z || -2,
      targetRotY: data.rotY || 0,
      held: null,
      lastHeldJson: 'null'
    };
    remoteChefs.set(peerId, rc);
    sound.playBell();
    mp.notifyStatus(mp.role === 'host' ? `Hosting ${mp.roomCode || 'Room'}` : `Connected to ${mp.roomCode || 'Host'}`);
  }
  rc.name = data.name || rc.name;
  rc.targetX = data.x;
  rc.targetZ = data.z;
  rc.targetRotY = data.rotY;

  const heldJson = JSON.stringify(data.held || null);
  if (heldJson !== rc.lastHeldJson) {
    rc.lastHeldJson = heldJson;
    rc.held = data.held || null;
    refreshChefHeldVisual(rc);
  }
};

mp.onRemoteChefLeave = (peerId) => {
  const rc = remoteChefs.get(peerId);
  if (rc) {
    scene.remove(rc.mesh);
    remoteChefs.delete(peerId);
  }
};

// Host executes Guest actions on authoritative kitchen stations/tables
mp.onGuestAction = (peerId, action) => {
  if (!action) return;
  if (action.kind === 'station') {
    const st = world.stations.find((s) => s.id === action.stationId);
    if (st) {
      const proxyActor = {
        x: st.x,
        z: st.z,
        held: action.held || null,
        mesh: { userData: { carryAnchor: new THREE.Group(), handL: { position: { set() {} } }, handR: { position: { set() {} } } } }
      };
      interactWithStation(st, proxyActor);
    }
  } else if (action.kind === 'serve_table') {
    const tbl = world.tables.find((t) => t.id === action.tableId);
    if (tbl && tbl.customer && tbl.customer.phase === 'waiting') {
      const proxyServer = {
        held: { kind: 'plate', components: [], dishId: action.dishId },
        mesh: { userData: { carryAnchor: new THREE.Group(), handL: { position: { set() {} } }, handR: { position: { set() {} } } } }
      };
      completeOrderAtTable(tbl, proxyServer);
    }
  }
};

// Guest applies authoritative World State snapshot from Host
mp.onWorldSync = (snap) => {
  if (!snap) return;
  let tierChanged = false;
  if (snap.hotelLevel && snap.hotelLevel !== state.hotelLevel) {
    state.hotelLevel = snap.hotelLevel;
    tierChanged = true;
  }
  if (typeof snap.coins === 'number') state.coins = snap.coins;
  if (typeof snap.totalServed === 'number') state.totalServed = snap.totalServed;
  if (Array.isArray(snap.unlockedRecipes)) {
    state.unlockedRecipes = new Set(snap.unlockedRecipes);
  }
  if (snap.toolLevels) {
    if (JSON.stringify(snap.toolLevels) !== JSON.stringify(state.toolLevels)) {
      Object.assign(state.toolLevels, snap.toolLevels);
      tierChanged = true;
    }
  }
  if (tierChanged) {
    applyHotelTierVisuals(world, state.hotelLevel, state.toolLevels.decorAmbiance, state.toolLevels);
    syncSousChefBots();
  }

  // Sync stations
  if (Array.isArray(snap.stations)) {
    for (const sData of snap.stations) {
      const st = world.stations.find((x) => x.id === sData.id);
      if (!st) continue;
      st.processTimer = sData.processTimer;
      st.processDuration = sData.processDuration;
      if (JSON.stringify(st.heldItem) !== JSON.stringify(sData.heldItem)) {
        st.heldItem = sData.heldItem;
        refreshStationHeldVisual(st);
      }
    }
  }

  // Sync seated waiting/eating customers at tables
  if (Array.isArray(snap.tables)) {
    for (const tData of snap.tables) {
      const tbl = world.tables.find((t) => t.id === tData.id);
      if (!tbl) continue;
      if (tData.cust) {
        if (!tbl.customer || tbl.customer.id !== tData.cust.id) {
          if (tbl.customer) {
            scene.remove(tbl.customer.mesh);
            const idx = customers.indexOf(tbl.customer);
            if (idx !== -1) customers.splice(idx, 1);
          }
          const recipe = RECIPES.find((r) => r.id === tData.cust.recipeId) || RECIPES[0];
          const mesh = createCustomerModel({ isVIP: tData.cust.isVIP });
          mesh.position.set(tbl.x, 0.08, tbl.z + 1.1);
          mesh.rotation.y = Math.PI;
          scene.add(mesh);
          const newCust = {
            id: tData.cust.id,
            mesh,
            x: tbl.x,
            z: tbl.z + 1.1,
            rotY: Math.PI,
            table: tbl,
            recipe,
            isVIP: tData.cust.isVIP,
            phase: tData.cust.phase,
            patience: tData.cust.patience,
            maxPatience: tData.cust.maxPatience,
            eatTimer: 2.0
          };
          tbl.customer = newCust;
          customers.push(newCust);
        } else {
          tbl.customer.phase = tData.cust.phase;
          tbl.customer.patience = tData.cust.patience;
        }
      } else if (tbl.customer) {
        scene.remove(tbl.customer.mesh);
        const idx = customers.indexOf(tbl.customer);
        if (idx !== -1) customers.splice(idx, 1);
        tbl.customer = null;
      }
    }
  }

  updateHUD();
  renderOrdersUI();
};

function buildWorldSnapshot() {
  return {
    coins: state.coins,
    totalServed: state.totalServed,
    hotelLevel: state.hotelLevel,
    unlockedRecipes: Array.from(state.unlockedRecipes),
    toolLevels: state.toolLevels,
    stations: world.stations.map((s) => ({
      id: s.id,
      heldItem: s.heldItem,
      processTimer: s.processTimer,
      processDuration: s.processDuration
    })),
    tables: world.tables.map((t) => ({
      id: t.id,
      cust: t.customer
        ? {
            id: t.customer.id,
            recipeId: t.customer.recipe.id,
            isVIP: t.customer.isVIP,
            phase: t.customer.phase,
            patience: t.customer.patience,
            maxPatience: t.customer.maxPatience
          }
        : null
    }))
  };
}

// ============================================================================
// BUTTON WIRING & CAMERA MODES
// ============================================================================
document.getElementById('btn-start-game').onclick = () => {
  state.started = true;
  sound.init();
  sound.playUpgrade();
  document.getElementById('welcome-modal').style.display = 'none';
};

document.getElementById('btn-close-pantry').onclick = closePantryPopup;

document.getElementById('btn-open-upgrades').onclick = () => {
  renderUpgradesModal();
  document.getElementById('modal-upgrades').style.display = 'flex';
};
document.getElementById('hud-hotel-badge').onclick = () => {
  renderUpgradesModal();
  document.getElementById('modal-upgrades').style.display = 'flex';
};

document.getElementById('btn-open-menu').onclick = () => {
  renderMenuModal();
  document.getElementById('modal-menu').style.display = 'flex';
};

// Serverless Multiplayer Modal Buttons
document.getElementById('btn-open-mp').onclick = () => {
  document.getElementById('modal-mp').style.display = 'flex';
};

document.getElementById('btn-mp-host').onclick = () => {
  const cname = document.getElementById('mp-chef-name').value.trim() || 'Host Chef';
  const code = mp.hostOnlineRoom(cname, 0xe63946);
  document.getElementById('mp-room-display').style.display = 'flex';
  document.getElementById('mp-room-code-val').textContent = code;
  sound.playUpgrade();
};

document.getElementById('btn-copy-code').onclick = () => {
  const url = `${window.location.origin}${window.location.pathname}?room=${mp.roomCode}`;
  navigator.clipboard?.writeText(url);
  spawnFloatingText(player.x, 2.2, player.z, `📋 Copied Invite Link (${mp.roomCode})!`, '#4ade80');
};

document.getElementById('btn-mp-join').onclick = () => {
  const cname = document.getElementById('mp-chef-name').value.trim() || 'Guest Chef';
  const code = document.getElementById('mp-join-code').value.trim().toUpperCase();
  if (!code) return;
  mp.joinOnlineRoom(code, cname, 0x38bdf8);
  sound.playBell();
};

document.getElementById('btn-mp-local2p').onclick = (e) => {
  player2.enabled = !player2.enabled;
  player2.mesh.visible = player2.enabled;
  mp.toggleLocalKeyboardCoop(player2.enabled);
  e.currentTarget.textContent = player2.enabled
    ? '✅ 2-Player Keyboard Active (Click to Disable)'
    : '➕ Enable 2-Player Keyboard Co-Op';
  if (player2.enabled) {
    sound.playUpgrade();
    spawnParticles(player2.x, 1.2, player2.z, 0x22c55e, 14, 1.8);
    spawnFloatingText(player2.x, 2.0, player2.z, '🟢 Chef 2 Joined! (Arrows + Enter)', '#4ade80');
  }
};

document.getElementById('btn-mp-tab-host').onclick = () => {
  const cname = document.getElementById('mp-chef-name').value.trim() || 'Tab Host';
  mp.enableSameBrowserTabSync(cname, 0xe63946, true);
  sound.playUpgrade();
};

document.getElementById('btn-mp-tab-guest').onclick = () => {
  const cname = document.getElementById('mp-chef-name').value.trim() || 'Tab Guest';
  mp.enableSameBrowserTabSync(cname, 0x38bdf8, false);
  sound.playBell();
};

document.getElementById('btn-mp-disconnect').onclick = () => {
  mp.disconnectAll();
  for (const rc of remoteChefs.values()) scene.remove(rc.mesh);
  remoteChefs.clear();
  document.getElementById('mp-room-display').style.display = 'none';
};

// Auto-join WebRTC room if URL contains ?room=CODE
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom) {
  document.getElementById('mp-join-code').value = urlRoom.toUpperCase();
  setTimeout(() => {
    state.started = true;
    document.getElementById('welcome-modal').style.display = 'none';
    mp.joinOnlineRoom(urlRoom.toUpperCase(), 'Friend Chef', 0x38bdf8);
  }, 500);
}

document.getElementById('btn-quick-cook').onclick = () => {
  sound.init();
  triggerSmartPrep();
};

// Real-Time Chat UI Listeners
document.getElementById('btn-toggle-chat').onclick = () => {
  const dock = document.getElementById('chat-dock');
  if (dock.classList.contains('minimized')) {
    openAndFocusChat();
  } else {
    dock.classList.add('minimized');
  }
};

document.getElementById('btn-minimize-chat').onclick = () => {
  document.getElementById('chat-dock').classList.add('minimized');
};

document.getElementById('chat-form').onsubmit = (e) => {
  e.preventDefault();
  const input = document.getElementById('chat-input');
  sendLocalChat(input.value);
  input.value = '';
  input.blur(); // Return focus to kitchen controls immediately after sending!
};

document.querySelectorAll('.quick-chat-chip').forEach((chip) => {
  chip.onclick = () => {
    sendLocalChat(chip.dataset.msg);
  };
});

function cycleCameraMode() {
  state.cameraMode = (state.cameraMode + 1) % 3;
  const names = ['Balanced 3D View', 'Close Action Follow', 'Grand Hotel Overview'];
  spawnFloatingText(player.x, 2.1, player.z, `🎥 ${names[state.cameraMode]}`, '#93c5fd');
}
document.getElementById('btn-camera').onclick = cycleCameraMode;

document.getElementById('btn-mute').onclick = (e) => {
  const muted = sound.toggleMute();
  e.currentTarget.textContent = muted ? '🔇' : '🔊';
};

document.querySelectorAll('.modal-close').forEach((btn) => {
  btn.onclick = () => {
    document.getElementById(btn.dataset.close).style.display = 'none';
  };
});

document.querySelectorAll('.utab').forEach((tabBtn) => {
  tabBtn.onclick = () => {
    document.querySelectorAll('.utab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.utab-content').forEach((c) => c.classList.remove('active'));
    tabBtn.classList.add('active');
    document.getElementById(tabBtn.dataset.tab).classList.add('active');
  };
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// MAIN 60FPS GAME LOOP
// ============================================================================
let lastTime = performance.now();
let uiRefreshAccum = 0;
let netPoseAccum = 0;
let netWorldAccum = 0;

updateHUD();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.started) {
    // 1. Player 1 Movement (When Local 2P Couch Co-Op is active, Arrow Keys belong exclusively to Chef 2!)
    let mx = 0;
    let mz = 0;
    if (keys['KeyW'] || (!player2.enabled && keys['ArrowUp'])) mz -= 1;
    if (keys['KeyS'] || (!player2.enabled && keys['ArrowDown'])) mz += 1;
    if (keys['KeyA'] || (!player2.enabled && keys['ArrowLeft'])) mx -= 1;
    if (keys['KeyD'] || (!player2.enabled && keys['ArrowRight'])) mx += 1;

    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.dashTimer > 0) player.dashTimer -= dt;

    const baseSpeed = 5.4 + (state.toolLevels.chefSpeed - 1) * 0.65;
    const curSpeed = player.dashTimer > 0 ? baseSpeed * 1.95 : baseSpeed;

    if (mx !== 0 || mz !== 0) {
      player.targetPos = null;
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      player.x += mx * curSpeed * dt;
      player.z += mz * curSpeed * dt;
      player.rotY = Math.atan2(mx, mz);
      player.mesh.position.y = Math.abs(Math.sin(now * 0.015)) * 0.07;
    } else if (player.targetPos) {
      const arrived = moveActorTowards(player, player.targetPos.x, player.targetPos.z, curSpeed, dt);
      if (arrived) {
        const tp = player.targetPos;
        player.targetPos = null;
        if (tp.station) interactWithStation(tp.station, player);
        else if (tp.table) interactWithTable(tp.table, player);
      }
    } else {
      player.mesh.position.y = 0;
    }

    // Clamp Player 1 inside Hotel Walls & avoid divider walls
    player.x = THREE.MathUtils.clamp(player.x, -9.8, 9.8);
    player.z = THREE.MathUtils.clamp(player.z, -6.4, 7.3);
    if (Math.abs(player.z - -0.4) < 0.48 && (player.x < -3.4 || player.x > 5.4)) {
      player.z = player.z < -0.4 ? -0.88 : 0.08;
    }

    player.mesh.position.x = player.x;
    player.mesh.position.z = player.z;
    player.mesh.rotation.y = player.rotY;

    // 1b. Local Chef 2 Movement (Couch Co-Op on Arrow Keys!)
    if (player2.enabled) {
      let m2x = 0;
      let m2z = 0;
      if (keys['ArrowUp']) m2z -= 1;
      if (keys['ArrowDown']) m2z += 1;
      if (keys['ArrowLeft']) m2x -= 1;
      if (keys['ArrowRight']) m2x += 1;
      if (m2x !== 0 || m2z !== 0) {
        const l2 = Math.hypot(m2x, m2z);
        player2.x += (m2x / l2) * baseSpeed * dt;
        player2.z += (m2z / l2) * baseSpeed * dt;
        player2.rotY = Math.atan2(m2x, m2z);
        player2.mesh.position.y = Math.abs(Math.sin(now * 0.015 + 1.2)) * 0.07;
      } else {
        player2.mesh.position.y = 0;
      }
      player2.x = THREE.MathUtils.clamp(player2.x, -9.8, 9.8);
      player2.z = THREE.MathUtils.clamp(player2.z, -6.4, 7.3);
      if (Math.abs(player2.z - -0.4) < 0.48 && (player2.x < -3.4 || player2.x > 5.4)) {
        player2.z = player2.z < -0.4 ? -0.88 : 0.08;
      }
      player2.mesh.position.x = player2.x;
      player2.mesh.position.z = player2.z;
      player2.mesh.rotation.y = player2.rotY;
    }

    // 1c. Smoothly Interpolate Remote P2P Chefs & Broadcast Our Pose
    for (const rc of remoteChefs.values()) {
      rc.mesh.position.x += (rc.targetX - rc.mesh.position.x) * 0.25;
      rc.mesh.position.z += (rc.targetZ - rc.mesh.position.z) * 0.25;
      rc.mesh.rotation.y = rc.targetRotY;
    }

    if (mp.role !== 'offline') {
      netPoseAccum += dt;
      if (netPoseAccum >= 0.065) {
        netPoseAccum = 0;
        mp.sendPacket({
          type: 'chef_pose',
          name: mp.myName,
          color: mp.myColor,
          x: +player.x.toFixed(2),
          z: +player.z.toFixed(2),
          rotY: +player.rotY.toFixed(2),
          held: player.held
        });
      }
      if (mp.role === 'host') {
        netWorldAccum += dt;
        if (netWorldAccum >= 0.28) {
          netWorldAccum = 0;
          mp.sendPacket({
            type: 'world_sync',
            snapshot: buildWorldSnapshot()
          });
        }
      }
    }

    if (clickMarker.material.opacity > 0) {
      clickMarker.material.opacity = Math.max(0, clickMarker.material.opacity - dt * 1.5);
    }

    // 2. Highlight Nearest Station or Table + Update Bottom Prompt
    const nearest = findNearestInteractable();
    world.stations.forEach((st) => {
      st.highlightRing.material.opacity = nearest?.ref === st ? 0.85 : 0.0;
    });
    world.tables.forEach((tbl) => {
      tbl.highlightRing.material.opacity = nearest?.ref === tbl ? 0.85 : 0.0;
    });

    const promptTitle = document.getElementById('prompt-title');
    if (nearest?.kind === 'station') {
      const st = nearest.ref;
      promptTitle.textContent = `${st.icon} ${st.title} — Press [E / Space] or Click to Use`;
    } else if (nearest?.kind === 'table') {
      const tbl = nearest.ref;
      promptTitle.textContent = tbl.customer
        ? `🍽️ Table #${tbl.id + 1}: Wants ${tbl.customer.recipe.emoji} ${tbl.customer.recipe.name} — Press [E / Space]`
        : `🪑 Table #${tbl.id + 1} (Ready for Guests)`;
    } else {
      promptTitle.textContent = 'Walk or Click any Kitchen Station to Cook • Press [Q] for Smart Prep!';
    }

    // 3. Update Cooking Appliances
    for (const st of world.stations) {
      if (st.processTimer > 0) {
        st.processTimer -= dt;
        if (st.activeGlow && st.activeGlow.material && 'opacity' in st.activeGlow.material) {
          st.activeGlow.material.opacity = 0.45 + Math.sin(now * 0.02) * 0.25;
        }
        if (Math.random() < 0.16) {
          spawnParticles(st.x, 1.18, st.z, st.type === 'chop' ? 0xe2e8f0 : 0xffbe0b, 1, 0.9);
        }
        if (st.processTimer <= 0) {
          st.processTimer = 0;
          st.heldItem = st.processOutput;
          st.processOutput = null;
          refreshStationHeldVisual(st);
          sound.playDing();
          spawnParticles(st.x, 1.3, st.z, 0x4ade80, 10, 1.5);
          spawnFloatingText(st.x, 1.65, st.z, '✨ Ready!', '#4ade80');
        }
      } else if (st.activeGlow && st.activeGlow.material && st.type === 'grill') {
        st.activeGlow.material.opacity = 0.05;
      }
    }

    // 4. Customer Spawning & Lifecycle (Host or Offline runs authoritative customer spawning)
    if (mp.role !== 'guest') {
      spawnCooldown -= dt;
      const maxDesiredGuests = HOTEL_TIERS[state.hotelLevel - 1].tables;
      if (spawnCooldown <= 0 && customers.length < maxDesiredGuests) {
        spawnCustomer();
        spawnCooldown = Math.max(2.4, 6.8 - state.hotelLevel * 0.45);
      }

      for (let i = customers.length - 1; i >= 0; i--) {
        const c = customers[i];
        if (c.phase === 'walking_in') {
          const seatX = c.table.x;
          const seatZ = c.table.z + 1.1;
          if (moveActorTowards(c, seatX, seatZ, 3.3, dt)) {
            c.mesh.position.set(seatX, 0.08, seatZ);
            c.mesh.rotation.y = Math.PI; // Face table
            c.phase = 'waiting';
            renderOrdersUI();
          } else {
            c.x = c.mesh.position.x;
            c.z = c.mesh.position.z;
          }
        } else if (c.phase === 'waiting') {
          c.patience -= dt;
          c.mesh.position.y = 0.08 + Math.sin(now * 0.004 + i) * 0.03;
          if (c.patience <= 0) {
            c.phase = 'leaving';
            c.table.customer = null;
            state.combo = 1.0;
            sound.playFail();
            spawnFloatingText(c.table.x, 1.8, c.table.z, '💢 Guest Left!', '#ef4444');
            updateHUD();
            renderOrdersUI();
          }
        } else if (c.phase === 'eating') {
          c.eatTimer -= dt;
          c.mesh.rotation.x = Math.sin(now * 0.018) * 0.08;
          if (c.eatTimer <= 0) {
            c.mesh.rotation.x = 0;
            if (c.table.servedMesh) {
              c.table.dishAnchor.remove(c.table.servedMesh);
              c.table.servedMesh = null;
            }
            c.table.customer = null;
            c.phase = 'leaving';
          }
        } else if (c.phase === 'leaving') {
          c.x = c.mesh.position.x;
          c.z = c.mesh.position.z;
          if (moveActorTowards(c, 0, 9.2, 3.8, dt)) {
            scene.remove(c.mesh);
            customers.splice(i, 1);
          }
        }
      }

      // 5. Combo Decay & Sous-Chef Bots
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) {
          state.combo = 1.0;
          updateHUD();
        }
      }
      updateSousBots(dt);
    }

    // Periodic Order Ticket Patience Bar Refresh
    uiRefreshAccum += dt;
    if (uiRefreshAccum > 0.35) {
      uiRefreshAccum = 0;
      renderOrdersUI();
    }
  }

  // 6. Update 3D Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.material.opacity = Math.max(0, p.life);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }

  // 7. Smooth Dynamic 3D Camera
  let camTargetX = player.x * 0.38;
  let camTargetY = 14.8;
  let camTargetZ = 13.8 + player.z * 0.32;
  let lookX = player.x * 0.25;
  let lookZ = player.z * 0.25 + 0.3;

  if (state.cameraMode === 1) {
    // Close Action Follow Chef
    camTargetX = player.x * 0.85;
    camTargetY = 9.2;
    camTargetZ = player.z + 8.8;
    lookX = player.x;
    lookZ = player.z - 0.5;
  } else if (state.cameraMode === 2) {
    // Grand Hotel Overview
    camTargetX = 0;
    camTargetY = 19.5;
    camTargetZ = 17.5;
    lookX = 0;
    lookZ = 0.2;
  }

  camera.position.x += (camTargetX - camera.position.x) * 0.08;
  camera.position.y += (camTargetY - camera.position.y) * 0.08;
  camera.position.z += (camTargetZ - camera.position.z) * 0.08;
  camera.lookAt(lookX, 0.4, lookZ);

  renderer.render(scene, camera);
  updateWorldLabels();
}

// Start render loop immediately so 3D hotel shines behind welcome card!
requestAnimationFrame(animate);
