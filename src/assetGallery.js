import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

const ASSETS = [
  {
    id: "drive_mountain_group_1",
    category: "mountain",
    url: "/assets/models/props/drive-strategy-kit/glTF/Mountain_Group_1.gltf",
  },
  {
    id: "drive_mountain_group_2",
    category: "mountain",
    url: "/assets/models/props/drive-strategy-kit/glTF/Mountain_Group_2.gltf",
  },
  {
    id: "drive_mountain_single",
    category: "mountain",
    url: "/assets/models/props/drive-strategy-kit/glTF/Mountain_Single.gltf",
  },
  {
    id: "drive_mountain_large_single",
    category: "mountain",
    url: "/assets/models/props/drive-strategy-kit/glTF/MountainLarge_Single.gltf",
  },
  { id: "prop_low_poly_mountain", category: "mountain", url: "/assets/models/props/mountains/low_poly_mountain.glb" },
  { id: "prop_mountain_a", category: "mountain", url: "/assets/models/props/mountains/mountain_a.glb" },
  { id: "prop_rocks", category: "mountain", url: "/assets/models/props/mountains/rocks.glb" },
  { id: "prop_rocky_desert", category: "mountain", url: "/assets/models/props/mountains/rocky_desert.glb" },
  {
    id: "prop_rough_mountaintop_landscape",
    category: "mountain",
    url: "/assets/models/props/mountains/rough_mountaintop_landscape.glb",
  },
  { id: "prop_mountain_road", category: "mountain", url: "/assets/models/props/mountains/mountain_road.glb" },

  { id: "ground_river_straight", category: "river", url: "/assets/models/nature/ground_riverStraight.glb" },
  { id: "ground_river_bend", category: "river", url: "/assets/models/nature/ground_riverBend.glb" },

  { id: "drive_pine_tree", category: "tree", url: "/assets/models/props/drive-strategy-kit/glTF/Resource_PineTree.gltf" },
  { id: "tree_single_A", category: "tree", url: "/assets/models/decoration/nature/tree_single_A.gltf" },
  { id: "tree_single_B", category: "tree", url: "/assets/models/decoration/nature/tree_single_B.gltf" },
  { id: "trees_A_small", category: "tree", url: "/assets/models/decoration/nature/trees_A_small.gltf" },
  { id: "trees_A_medium", category: "tree", url: "/assets/models/decoration/nature/trees_A_medium.gltf" },
  { id: "trees_A_large", category: "tree", url: "/assets/models/decoration/nature/trees_A_large.gltf" },
  { id: "prop_pine_trees", category: "tree", url: "/assets/models/props/trees/pine_trees.glb" },

  { id: "building_castle_green", category: "building", url: "/assets/models/buildings/green/building_castle_green.gltf" },
  { id: "building_home_B_green", category: "building", url: "/assets/models/buildings/green/building_home_B_green.gltf" },
  { id: "building_tower_B_green", category: "building", url: "/assets/models/buildings/green/building_tower_B_green.gltf" },
  { id: "chinese_city_lowpoly", category: "chinese_building", url: "/assets/models/buildings/chinese/city_lowpoly.glb" },
  { id: "chinese_house_siheyuan", category: "chinese_building", url: "/assets/models/buildings/chinese/house_siheyuan.glb" },
  { id: "chinese_low_bridge", category: "chinese_building", url: "/assets/models/buildings/chinese/low_bridge.glb" },
  { id: "chinese_palace", category: "chinese_building", url: "/assets/models/buildings/chinese/palace.glb" },
  {
    id: "chinese_traditional_siheyuan_courtyard",
    category: "chinese_building",
    url: "/assets/models/buildings/chinese/traditional_siheyuan_courtyard.glb",
  },
  { id: "chinese_wall_greatwall", category: "chinese_building", url: "/assets/models/buildings/chinese/wall_greatwall.glb" },

  {
    id: "archive_building_castle_green",
    category: "building",
    url: "/assets/archive/unused-models-2026-06-20/models/buildings/green/building_castle_green.gltf",
    origin: "archive",
  },
  {
    id: "archive_building_home_B_green",
    category: "building",
    url: "/assets/archive/unused-models-2026-06-20/models/buildings/green/building_home_B_green.gltf",
    origin: "archive",
  },
  {
    id: "archive_building_tower_B_green",
    category: "building",
    url: "/assets/archive/unused-models-2026-06-20/models/buildings/green/building_tower_B_green.gltf",
    origin: "archive",
  },

  {
    id: "archive_barrel",
    category: "prop",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/props/barrel.gltf",
    origin: "archive",
  },
  {
    id: "archive_flag_blue",
    category: "prop",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/props/flag_blue.gltf",
    origin: "archive",
  },
  {
    id: "archive_flag_green",
    category: "prop",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/props/flag_green.gltf",
    origin: "archive",
  },
  {
    id: "archive_flag_red",
    category: "prop",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/props/flag_red.gltf",
    origin: "archive",
  },
  {
    id: "archive_flag_yellow",
    category: "prop",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/props/flag_yellow.gltf",
    origin: "archive",
  },
  {
    id: "archive_cloud_big",
    category: "decoration",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/nature/cloud_big.gltf",
    origin: "archive",
  },
  {
    id: "archive_cloud_small",
    category: "decoration",
    url: "/assets/archive/unused-models-2026-06-20/models/decoration/nature/cloud_small.gltf",
    origin: "archive",
  },

  {
    id: "archive_road_bend",
    category: "road",
    url: "/assets/archive/unused-models-2026-06-20/models/roads/road-bend.glb",
    origin: "archive",
  },
  {
    id: "archive_road_bridge",
    category: "road",
    url: "/assets/archive/unused-models-2026-06-20/models/roads/road-bridge.glb",
    origin: "archive",
  },
  {
    id: "archive_road_straight",
    category: "road",
    url: "/assets/archive/unused-models-2026-06-20/models/roads/road-straight.glb",
    origin: "archive",
  },
  {
    id: "archive_bridge_pillar",
    category: "road",
    url: "/assets/archive/unused-models-2026-06-20/models/roads/bridge-pillar.glb",
    origin: "archive",
  },
];

const CATEGORY_ORDER = [
  "mountain",
  "river",
  "tree",
  "building",
  "chinese_building",
  "prop",
  "decoration",
  "road",
];
const CATEGORY_META = {
  mountain: { label: "Mountains / Rocks", color: 0x92897a, rows: 6, targetSize: 2.8, baseRadius: 1.9 },
  river: { label: "Rivers / Water", color: 0x5aa7b0, rows: 6, targetSize: 2.7, baseRadius: 1.75 },
  tree: { label: "Trees / Vegetation", color: 0x6e8e5d, rows: 6, targetSize: 2.4, baseRadius: 1.65 },
  building: { label: "Buildings", color: 0x9b8c67, rows: 6, targetSize: 2.4, baseRadius: 1.65 },
  chinese_building: { label: "Chinese Buildings", color: 0xa0835f, rows: 6, targetSize: 2.8, baseRadius: 1.75 },
  prop: { label: "Props / Flags", color: 0x8e6f55, rows: 6, targetSize: 2.2, baseRadius: 1.55 },
  decoration: { label: "Archive Decoration", color: 0x9ea5a0, rows: 6, targetSize: 2.4, baseRadius: 1.55 },
  road: { label: "Archive Road Pieces", color: 0x8b8375, rows: 6, targetSize: 2.6, baseRadius: 1.7 },
};

const state = {
  loaded: 0,
  failed: 0,
  selectedId: null,
  items: new Map(),
  labels: new Map(),
  buttons: new Map(),
};

const viewport = document.querySelector("#viewport");
const statusEl = document.querySelector("#status");
const selectedEl = document.querySelector("#selected");
const assetIndexEl = document.querySelector("#asset-index");
const assetListEl = document.querySelector("#asset-list");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd1d6c7);
scene.fog = new THREE.Fog(0xd1d6c7, 52, 110);

const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 340);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.inset = "0";
viewport.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 10;
controls.maxDistance = 150;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const loader = new GLTFLoader();
const galleryRoot = new THREE.Group();
scene.add(galleryRoot);

const hemisphere = new THREE.HemisphereLight(0xf3f5e8, 0x6c735f, 2.4);
scene.add(hemisphere);

const sun = new THREE.DirectionalLight(0xfff2ce, 3.2);
sun.position.set(-18, 26, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
scene.add(sun);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(170, 190, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xbfc8ac, roughness: 0.9 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.035;
floor.receiveShadow = true;
scene.add(floor);

const loadLayout = createLayout();
buildAssetIndex();
buildSidebar();
resize();
window.addEventListener("resize", resize);
labelRenderer.domElement.addEventListener("pointerdown", onPointerDown);

window.__SCENE_READY = false;
window.__CAPTURE_READY = false;
window.__ASSET_GALLERY = {
  assets: ASSETS.map((asset) => ({ ...asset })),
  loaded: 0,
  failed: 0,
};

Promise.allSettled(ASSETS.map(loadAsset)).then(() => {
  updateStatus();
  window.__SCENE_READY = true;
  window.__CAPTURE_READY = true;
});

setTimeout(() => {
  if (window.__SCENE_READY !== true) {
    window.__SCENE_READY = true;
    window.__CAPTURE_READY = true;
    updateStatus();
  }
}, 45000);

window.__setView = (name) => {
  if (name === "close") {
    focusAsset(state.selectedId || ASSETS[0].id, false);
    return;
  }

  const bounds = getGalleryBounds();
  const center = bounds.center;
  if (name === "strategy") {
    camera.position.set(center.x - 28, 31, center.z + 31);
  } else {
    camera.position.set(center.x - 34, 48, center.z + 42);
  }
  controls.target.set(center.x, 0, center.z);
  controls.update();
};

window.__visualAudit = () => ({
  page: "asset-gallery",
  ready: window.__SCENE_READY === true,
  loaded: state.loaded,
  failed: state.failed,
  total: ASSETS.length,
  categories: CATEGORY_ORDER.reduce((acc, category) => {
    acc[category] = ASSETS.filter((asset) => asset.category === category).length;
    return acc;
  }, {}),
  selectedId: state.selectedId,
  renderer: {
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    triangles: renderer.info.render.triangles,
  },
});

window.__setView("overview");
animate();

function createLayout() {
  const layout = new Map();
  let zOffset = 0;
  const cellX = 5.2;
  const cellZ = 5.4;

  for (const category of CATEGORY_ORDER) {
    const assets = ASSETS.filter((asset) => asset.category === category);
    const meta = CATEGORY_META[category];
    const columns = meta.rows;
    const rows = Math.ceil(assets.length / columns);
    const width = (columns - 1) * cellX;

    addCategoryLabel(meta.label, new THREE.Vector3(-width / 2, 2.4, zOffset - 4.1));

    assets.forEach((asset, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = col * cellX - width / 2;
      const z = zOffset + row * cellZ;
      layout.set(asset.id, { x, z });
    });

    zOffset += rows * cellZ + 8;
  }

  return layout;
}

function buildSidebar() {
  assetListEl.innerHTML = "";

  for (const category of CATEGORY_ORDER) {
    const title = document.createElement("div");
    title.className = "section";
    title.textContent = `${CATEGORY_META[category].label} (${ASSETS.filter((asset) => asset.category === category).length})`;
    assetListEl.appendChild(title);

    for (const asset of ASSETS.filter((item) => item.category === category)) {
      const button = document.createElement("button");
      button.className = "asset-button";
      button.type = "button";
      const origin = asset.origin === "archive" ? " <em>ARCHIVE</em>" : "";
      button.innerHTML = `${asset.id}${origin}<span>${formatAssetPath(asset.url)}</span>`;
      button.addEventListener("click", () => focusAsset(asset.id, true));
      state.buttons.set(asset.id, button);
      assetListEl.appendChild(button);
    }
  }
}

function buildAssetIndex() {
  assetIndexEl.innerHTML = `<div class="index-title">Selection Index (${ASSETS.length})</div>`;

  const groups = [
    { title: "ACTIVE - currently approved", assets: ASSETS.filter((asset) => asset.origin !== "archive") },
    { title: "ARCHIVE - candidates for review", assets: ASSETS.filter((asset) => asset.origin === "archive") },
  ];

  for (const group of groups) {
    const categories = CATEGORY_ORDER
      .map((category) => ({
        category,
        assets: group.assets.filter((asset) => asset.category === category),
      }))
      .filter((entry) => entry.assets.length > 0);

    const groupTitle = document.createElement("div");
    groupTitle.className = "index-group";
    groupTitle.textContent = `${group.title} (${group.assets.length})`;
    assetIndexEl.appendChild(groupTitle);

    for (const entry of categories) {
      const categoryTitle = document.createElement("div");
      categoryTitle.className = "section";
      categoryTitle.textContent = `${CATEGORY_META[entry.category].label} (${entry.assets.length})`;
      assetIndexEl.appendChild(categoryTitle);

      const list = document.createElement("ul");
      list.className = "index-list";
      for (const asset of entry.assets) {
        const item = document.createElement("li");
        item.innerHTML = `<code>${asset.id}</code>`;
        list.appendChild(item);
      }
      assetIndexEl.appendChild(list);
    }
  }
}

async function loadAsset(asset) {
  const position = loadLayout.get(asset.id);
  const meta = CATEGORY_META[asset.category];
  const holder = new THREE.Group();
  holder.name = asset.id;
  holder.position.set(position.x, 0, position.z);
  holder.userData.assetId = asset.id;
  galleryRoot.add(holder);

  addBase(holder, meta);
  addAssetLabel(holder, asset);

  try {
    const gltf = await loader.loadAsync(asset.url);
    const model = gltf.scene || gltf.scenes[0];
    model.name = `${asset.id}_model`;
    normalizeModel(model, meta.targetSize);
    model.traverse((child) => {
      child.userData.assetId = asset.id;
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = true;
        if (child.material) {
          child.material.side = THREE.FrontSide;
        }
      }
    });
    holder.add(model);
    state.loaded += 1;
    state.items.set(asset.id, { asset, holder, model });
  } catch (error) {
    state.failed += 1;
    markLabelFailed(asset.id);
    addFallback(holder);
    console.warn(`Asset gallery failed to load ${asset.id}:`, error);
  } finally {
    window.__ASSET_GALLERY.loaded = state.loaded;
    window.__ASSET_GALLERY.failed = state.failed;
    updateStatus();
  }
}

function normalizeModel(model, targetSize) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  model.position.x -= center.x;
  model.position.y -= scaledBox.min.y - 0.08;
  model.position.z -= center.z;
}

function addBase(holder, meta) {
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(meta.baseRadius, meta.baseRadius, 0.08, 6),
    new THREE.MeshStandardMaterial({
      color: meta.color,
      roughness: 0.92,
      metalness: 0,
    })
  );
  base.name = `${holder.name}_base`;
  base.position.y = 0;
  base.receiveShadow = true;
  holder.add(base);
}

function addAssetLabel(holder, asset) {
  const div = document.createElement("div");
  div.className = "asset-label";
  if (asset.origin === "archive") {
    div.classList.add("is-archive");
  }
  div.dataset.assetId = asset.id;
  div.innerHTML = `<strong>${asset.id}</strong><span>${asset.origin === "archive" ? "ARCHIVE - " : ""}${fileName(asset.url)}</span>`;
  div.addEventListener("click", (event) => {
    event.stopPropagation();
    focusAsset(asset.id, true);
  });
  const label = new CSS2DObject(div);
  label.name = `${asset.id}_label`;
  label.position.set(0, 0.25, 2.45);
  holder.add(label);
  state.labels.set(asset.id, div);
}

function addCategoryLabel(text, position) {
  const div = document.createElement("div");
  div.className = "category-label";
  div.textContent = text;
  const label = new CSS2DObject(div);
  label.position.copy(position);
  galleryRoot.add(label);
}

function addFallback(holder) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.8, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xb86d5f, roughness: 0.8 })
  );
  mesh.position.y = 0.95;
  holder.add(mesh);
}

function markLabelFailed(assetId) {
  const label = state.labels.get(assetId);
  if (label) {
    label.classList.add("is-failed");
  }
}

function updateStatus() {
  statusEl.textContent = `Loaded ${state.loaded}/${ASSETS.length}. Failed ${state.failed}.`;
}

function selectAsset(assetId) {
  const asset = ASSETS.find((item) => item.id === assetId);
  if (!asset) return;

  state.selectedId = assetId;
  const origin = asset.origin === "archive" ? "Archive candidate" : "Active asset";
  selectedEl.innerHTML = `Selected:<br><strong>${asset.id}</strong><br>${origin}<br>${asset.url}`;

  for (const [id, label] of state.labels) {
    label.classList.toggle("is-selected", id === assetId);
  }

  for (const [id, button] of state.buttons) {
    button.classList.toggle("is-selected", id === assetId);
  }
}

function focusAsset(assetId, select) {
  const position = loadLayout.get(assetId);
  if (!position) return;
  if (select) {
    selectAsset(assetId);
  }

  camera.position.set(position.x + 6.2, 5.1, position.z + 7.2);
  controls.target.set(position.x, 1.2, position.z);
  controls.update();
}

function onPointerDown(event) {
  if (event.target.closest(".asset-label") || event.target.closest(".asset-button")) {
    return;
  }

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(galleryRoot.children, true);
  const hit = intersections.find((entry) => findAssetId(entry.object));
  if (!hit) return;
  const assetId = findAssetId(hit.object);
  selectAsset(assetId);
}

function findAssetId(object) {
  let current = object;
  while (current) {
    if (current.userData && current.userData.assetId) {
      return current.userData.assetId;
    }
    current = current.parent;
  }
  return null;
}

function getGalleryBounds() {
  const box = new THREE.Box3();
  for (const position of loadLayout.values()) {
    box.expandByPoint(new THREE.Vector3(position.x, 0, position.z));
  }
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  return { box, center, size };
}

function resize() {
  const rect = viewport.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  labelRenderer.setSize(width, height);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

function fileName(url) {
  return url.split("/").pop() || url;
}

function formatAssetPath(url) {
  return url
    .replace("/assets/models/", "")
    .replace("/assets/archive/", "archive/");
}
