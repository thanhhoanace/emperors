import * as THREE from 'three';

const host = document.querySelector('#world');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(host.clientWidth, host.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a8ada7');
scene.fog = new THREE.FogExp2('#a8ada7', 0.0054);

const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 650);
const state = {
  target: new THREE.Vector3(0, 2, 1),
  desiredTarget: new THREE.Vector3(0, 2, 1),
  azimuth: -0.48,
  elevation: 0.56,
  distance: 170,
  desiredDistance: 170,
  playing: false,
  speed: 1,
  eventIndex: 0,
  elapsed: 0,
  dragging: false,
  moved: false,
  pointerX: 0,
  pointerY: 0,
};

let seed = 200;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function material(color, roughness = 0.93, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}

function makeRoofTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d3d3cf';
  context.fillRect(0, 0, 128, 128);
  context.strokeStyle = '#8a8e89';
  context.lineWidth = 2;
  for (let row = 0; row < 8; row += 1) {
    const y = row * 16;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(128, y);
    context.stroke();
    for (let column = 0; column < 9; column += 1) {
      const x = column * 16 + (row % 2) * 8;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, y + 16);
      context.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const roofTexture = makeRoofTexture();
const palette = {
  earth: material('#817966'),
  road: material('#a49b82'),
  stone: material('#9b9988'),
  stoneDark: material('#6d7168'),
  plaster: material('#b1a58b'),
  plasterLight: material('#c0b399'),
  timber: material('#50483e'),
  roof: material('#646a66', 0.88, { map: roofTexture }),
  imperial: material('#923f30'),
  red: material('#a04635'),
  gold: material('#b4915c', 0.6),
  crop: material('#667157'),
  tree: material('#425847'),
  water: material('#697f80', 0.26, { metalness: 0.12, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
};

scene.add(new THREE.HemisphereLight('#f2ead6', '#515b53', 2.25));
const sun = new THREE.DirectionalLight('#ffe2b2', 3.15);
sun.position.set(-90, 155, -105);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -115;
sun.shadow.camera.right = 115;
sun.shadow.camera.top = 115;
sun.shadow.camera.bottom = -115;
sun.shadow.camera.near = 15;
sun.shadow.camera.far = 380;
sun.shadow.bias = -0.00035;
scene.add(sun);

const world = new THREE.Group();
scene.add(world);
const cube = new THREE.BoxGeometry(1, 1, 1);

function box(parent, width, height, depth, x, y, z, surface, shadow = true) {
  const mesh = new THREE.Mesh(cube, surface);
  mesh.scale.set(width, height, depth);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#8b866f';
  context.fillRect(0, 0, 512, 512);
  for (let index = 0; index < 11000; index += 1) {
    const value = Math.floor(95 + random() * 70);
    context.fillStyle = `rgba(${value + 13},${value + 8},${value - 8},${0.025 + random() * 0.08})`;
    context.fillRect(random() * 512, random() * 512, 1 + random() * 10, 1 + random() * 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 9);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(540, 540),
  material('#ffffff', 1, { map: makeGroundTexture() }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.18;
ground.receiveShadow = true;
world.add(ground);

function addLandscape() {
  const hillSurface = material('#747965');
  const hillGeometry = new THREE.SphereGeometry(1, 22, 11);
  for (let index = 0; index < 24; index += 1) {
    const hill = new THREE.Mesh(hillGeometry, hillSurface);
    const angle = index * 0.52;
    const radius = 145 + random() * 75;
    const height = 9 + random() * 18;
    hill.position.set(Math.sin(angle) * radius, height * 0.28, Math.cos(angle) * radius);
    hill.scale.set(23 + random() * 27, height, 24 + random() * 35);
    hill.receiveShadow = true;
    world.add(hill);
  }

  const riverPoints = [];
  for (let index = 0; index <= 60; index += 1) {
    const z = -225 + index * 7.5;
    const center = -107 + Math.sin(z * 0.024) * 11;
    riverPoints.push(center - 15, 0.025, z, center + 15, 0.025, z);
  }
  const positions = new Float32Array(riverPoints);
  const indices = [];
  for (let index = 0; index < 60; index += 1) {
    const a = index * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const riverGeometry = new THREE.BufferGeometry();
  riverGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  riverGeometry.setIndex(indices);
  riverGeometry.computeVertexNormals();
  world.add(new THREE.Mesh(riverGeometry, palette.water));

  const fieldCount = 15 * 7;
  const fields = new THREE.InstancedMesh(cube, palette.crop, fieldCount);
  const furrows = new THREE.InstancedMesh(cube, palette.earth, fieldCount * 5);
  const fieldDummy = new THREE.Object3D();
  let fieldIndex = 0;
  for (let row = 0; row < 15; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const x = 69 + column * 9.3;
      const z = -68 + row * 9.4;
      fieldDummy.position.set(x, 0.035, z);
      fieldDummy.rotation.set(0, -0.1, 0);
      fieldDummy.scale.set(7.1, 0.035, 6.5);
      fieldDummy.updateMatrix();
      fields.setMatrixAt(fieldIndex, fieldDummy.matrix);
      for (let stripe = -2; stripe <= 2; stripe += 1) {
        fieldDummy.position.set(x, 0.076, z + stripe * 1.1);
        fieldDummy.scale.set(5.8, 0.055, 0.22);
        fieldDummy.updateMatrix();
        furrows.setMatrixAt(fieldIndex * 5 + stripe + 2, fieldDummy.matrix);
      }
      fieldIndex += 1;
    }
  }
  world.add(fields, furrows);

  const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.33, 2.5, 5);
  const canopyGeometry = new THREE.IcosahedronGeometry(1.65, 1);
  const treeCount = 210;
  const trunks = new THREE.InstancedMesh(trunkGeometry, palette.timber, treeCount);
  const canopies = new THREE.InstancedMesh(canopyGeometry, palette.tree, treeCount);
  const dummy = new THREE.Object3D();
  for (let index = 0; index < treeCount; index += 1) {
    let x;
    let z;
    do {
      x = -130 + random() * 270;
      z = -130 + random() * 260;
    } while ((Math.abs(x) < 65 && Math.abs(z) < 52) || (x < -85 && Math.abs(z) < 120) || (x > 68 && x < 145 && Math.abs(z) < 75));
    const size = 0.65 + random() * 1.1;
    dummy.position.set(x, 1.25 * size, z);
    dummy.scale.setScalar(size);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(index, dummy.matrix);
    dummy.position.y = 3.1 * size;
    dummy.scale.set(size * (0.85 + random() * 0.4), size, size * (0.85 + random() * 0.4));
    dummy.updateMatrix();
    canopies.setMatrixAt(index, dummy.matrix);
  }
  trunks.castShadow = true;
  canopies.castShadow = true;
  world.add(trunks, canopies);
}

function addRoads() {
  box(world, 9.3, 0.055, 151, 0, 0.08, 20, palette.road, false);
  box(world, 120, 0.055, 6.5, 0, 0.085, 7, palette.road, false);
  box(world, 5, 0.052, 75, -26, 0.08, -6, palette.road, false);
  box(world, 4.8, 0.052, 75, 28, 0.08, -6, palette.road, false);
  for (let row = -34; row < 40; row += 12) {
    box(world, 108, 0.035, 1.6, 0, 0.092, row, palette.road, false);
  }
}

function addGabledRoof(parent, x, baseY, z, width, depth, surface, height = 1.4) {
  const slope = Math.atan2(height, width / 2);
  const length = Math.hypot(width / 2 + 0.42, height) + 0.3;
  for (const side of [-1, 1]) {
    const slab = box(parent, length, 0.16, depth + 0.75, x + side * width * 0.25, baseY + height * 0.5, z, surface);
    slab.rotation.z = side * slope;
  }
  box(parent, 0.38, 0.23, depth + 0.9, x, baseY + height, z, palette.timber);
}

function addWalls() {
  const wallHeight = 8;
  for (const x of [-58, 58]) {
    box(world, 3.2, wallHeight, 90, x, wallHeight / 2, 0, palette.stone);
    for (let z = -43; z <= 43; z += 4.1) box(world, 3.8, 1.1, 1.55, x, wallHeight + 0.5, z, palette.stoneDark);
  }
  box(world, 119, wallHeight, 3.1, 0, wallHeight / 2, -45, palette.stone);
  for (const x of [-43, 43]) box(world, 34, wallHeight, 3.1, x, wallHeight / 2, 45, palette.stone);
  for (let x = -56; x <= 56; x += 4.1) {
    box(world, 1.5, 1.1, 3.8, x, wallHeight + 0.5, -45, palette.stoneDark);
    if (Math.abs(x) > 10) box(world, 1.5, 1.1, 3.8, x, wallHeight + 0.5, 45, palette.stoneDark);
  }
  for (const x of [-58, 58]) {
    for (const z of [-45, 45]) {
      box(world, 8, 12, 8, x, 6, z, palette.stone);
      addGabledRoof(world, x, 12, z, 9.3, 9.3, palette.roof, 2.5);
    }
  }
  for (const x of [-11, 11]) {
    box(world, 7.5, 13, 8, x, 6.5, 45, palette.stone);
    addGabledRoof(world, x, 13, 45, 8.6, 9.1, palette.roof, 2.4);
  }
  box(world, 14, 2, 7, 0, 14, 45, palette.timber);
  addGabledRoof(world, 0, 15, 45, 17, 10, palette.roof, 3.5);
  box(world, 6.8, 7, 0.7, 0, 3.5, 48.7, palette.timber);
  for (const x of [-8.3, 8.3]) box(world, 0.35, 4, 0.35, x, 17.1, 45, palette.timber);
  addBanner(-8.3, 19.3, 45, '#9b3c31');
  addBanner(8.3, 19.3, 45, '#9b3c31');
}

function addBanner(x, y, z, color) {
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.2), material(color, 0.9, { side: THREE.DoubleSide }));
  banner.position.set(x + 1, y - 1.8, z);
  banner.castShadow = true;
  world.add(banner);
}

function addHouses() {
  const houses = [];
  for (let z = -36; z <= 37; z += 5.5) {
    for (let x = -51; x <= 52; x += 5.7) {
      if (Math.abs(x) < 6.7 || Math.abs(z - 7) < 4.5) continue;
      if (Math.abs(x) < 21 && z < -16) continue;
      if (x < -16 && x > -49 && z > 9 && z < 29) continue;
      if (random() < 0.08) continue;
      houses.push({ x: x + (random() - 0.5) * 0.7, z: z + (random() - 0.5) * 0.6, w: 3.5 + random() * 0.9, d: 3.8 + random() * 0.8, h: 2.4 + random() * 1.3 });
    }
  }
  const body = new THREE.InstancedMesh(cube, material('#ffffff'), houses.length);
  const roofLeft = new THREE.InstancedMesh(cube, material('#ffffff', 0.91, { map: roofTexture }), houses.length);
  const roofRight = new THREE.InstancedMesh(cube, material('#ffffff', 0.91, { map: roofTexture }), houses.length);
  const dummy = new THREE.Object3D();
  houses.forEach((house, index) => {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(house.x, house.h / 2, house.z);
    dummy.scale.set(house.w, house.h, house.d);
    dummy.updateMatrix();
    body.setMatrixAt(index, dummy.matrix);
    body.setColorAt(index, new THREE.Color().setHSL(0.105 + random() * 0.025, 0.12 + random() * 0.07, 0.53 + random() * 0.15));
    const slopeHeight = 1.2;
    const slope = Math.atan2(slopeHeight, house.w / 2);
    const roofLength = Math.hypot(house.w / 2 + 0.3, slopeHeight) + 0.18;
    for (const side of [-1, 1]) {
      dummy.position.set(house.x + side * house.w * 0.25, house.h + slopeHeight * 0.5, house.z);
      dummy.rotation.set(0, 0, side * slope);
      dummy.scale.set(roofLength, 0.18, house.d + 0.75);
      dummy.updateMatrix();
      const mesh = side === -1 ? roofLeft : roofRight;
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color().setHSL(0.48 + random() * 0.02, 0.055, 0.22 + random() * 0.09));
    }
  });
  for (const mesh of [body, roofLeft, roofRight]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.add(mesh);
  }
  return houses.length;
}

function addMarket() {
  box(world, 34, 0.09, 23, -33, 0.12, 19, palette.road, false);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const x = -46 + column * 6.5;
      const z = 11 + row * 6;
      box(world, 4.5, 1.55, 3.8, x, 0.8, z, palette.timber);
      const awning = box(world, 5.5, 0.13, 4.6, x, 2.15, z, (row + column) % 3 === 0 ? palette.red : palette.plaster);
      awning.rotation.z = ((row + column) % 2 ? 1 : -1) * 0.06;
    }
  }
  for (const x of [-50, -16]) box(world, 0.32, 5, 0.32, x, 2.5, 19, palette.timber);
  addBanner(-50, 5.4, 19, '#ad7852');
}

function addPalace() {
  const court = new THREE.Group();
  world.add(court);
  box(court, 41, 0.22, 29, 0, 0.19, -29, palette.stone);
  for (const x of [-20.5, 20.5]) box(court, 1.3, 4.6, 30, x, 2.4, -29, palette.imperial);
  for (const z of [-43.5, -14.5]) box(court, 42, 4.6, 1.3, 0, 2.4, z, palette.imperial);
  box(court, 11, 1.9, 4.3, 0, 1, -19, palette.stone);
  box(court, 22, 2.4, 15, 0, 1.45, -33, palette.stone);
  box(court, 18.8, 10, 11, 0, 7.1, -33, palette.imperial);
  for (const x of [-8.2, -4.1, 0, 4.1, 8.2]) box(court, 0.72, 8.6, 0.72, x, 6.5, -25.9, palette.timber);
  addGabledRoof(court, 0, 12.2, -33, 22, 14, palette.roof, 4.8);
  box(court, 17, 1.6, 11.4, 0, 16.2, -33, palette.imperial);
  addGabledRoof(court, 0, 17, -33, 20, 13, palette.roof, 3.5);
  for (const x of [-13.5, 13.5]) {
    box(court, 5.7, 5.5, 13, x, 2.95, -32, palette.plaster);
    addGabledRoof(court, x, 5.7, -32, 6.5, 14, palette.roof, 1.8);
  }
  for (const x of [-15, 15]) {
    box(court, 0.3, 6, 0.3, x, 3, -19, palette.timber);
    addBanner(x, 6.4, -19, '#a33c30');
  }
}

function addSmoke() {
  const smokeMaterial = material('#74716a', 1, { transparent: true, opacity: 0.28, depthWrite: false });
  const smokeGeometry = new THREE.IcosahedronGeometry(1, 1);
  const plumes = [];
  for (let index = 0; index < 10; index += 1) {
    const plume = new THREE.Mesh(smokeGeometry, smokeMaterial);
    plume.position.set(3 + Math.sin(index * 2.3) * 2.3, 3 + index * 1.45, 49 + Math.cos(index * 2.1) * 1.7);
    plume.scale.setScalar(1.4 + index * 0.25);
    plume.userData.phase = index * 0.65;
    scene.add(plume);
    plumes.push(plume);
  }
  return plumes;
}

function addArrival() {
  const party = new THREE.Group();
  world.add(party);
  party.position.set(0, 0, 69);
  box(party, 4.3, 1.6, 5.3, 0, 2, 0, palette.timber);
  box(party, 4.9, 0.25, 6.2, 0, 3.1, 0, palette.roof);
  const wheelGeometry = new THREE.CylinderGeometry(1.2, 1.2, 0.35, 12);
  for (const x of [-2.35, 2.35]) {
    for (const z of [-1.8, 1.8]) {
      const wheel = new THREE.Mesh(wheelGeometry, palette.stoneDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 1.15, z);
      wheel.castShadow = true;
      party.add(wheel);
    }
  }
  const robes = [palette.imperial, palette.timber, palette.stoneDark, palette.red];
  for (let index = 0; index < 4; index += 1) {
    const x = -6.5 + index * 4.2;
    box(party, 0.85, 1.9, 0.75, x, 1.65, 6.2 + (index % 2) * 1.9, robes[index]);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 6), palette.plaster);
    head.position.set(x, 2.95, 6.2 + (index % 2) * 1.9);
    party.add(head);
  }
}

addLandscape();
addRoads();
addWalls();
const houseCount = addHouses();
addMarket();
addPalace();
addArrival();
const smoke = addSmoke();
const eventHalo = new THREE.Mesh(
  new THREE.RingGeometry(8.5, 9.1, 64),
  new THREE.MeshBasicMaterial({ color: '#e9b778', transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false }),
);
eventHalo.rotation.x = -Math.PI / 2;
eventHalo.position.set(0, 0.2, 45);
world.add(eventHalo);

const locations = {
  city: { title: 'Hứa Đô', type: 'THÀNH TRÌ', body: 'Kinh đô trong tay Tào Tháo. Từ đây, mệnh lệnh của triều Hán đi khắp Trung Nguyên.', meta: 'CHỦ THÀNH · TÀO THÁO', point: new THREE.Vector3(0, 2, 1), distance: 150 },
  gate: { title: 'Nam Môn', type: 'BIẾN CỐ', body: 'Một đoàn người lạ xuất hiện trước cổng thành. Tin tức về họ chưa đến được nội triều.', meta: 'NGÀY 12 · CỔNG PHÍA NAM', point: new THREE.Vector3(0, 7, 45), distance: 75 },
  market: { title: 'Tây Thị', type: 'DÂN TÌNH', body: 'Những lời đồn về các vị đế vương lạ mặt truyền qua hàng quán và thương nhân.', meta: 'NGÀY 13 · KHU CHỢ', point: new THREE.Vector3(-33, 2, 19), distance: 67 },
  palace: { title: 'Hoàng cung', type: 'TRIỀU ĐÌNH', body: 'Tào Tháo triệu người lạ vào cung. Triều thần chưa biết đây là cơ hội hay mối đe dọa.', meta: 'NGÀY 14 · NỘI THÀNH', point: new THREE.Vector3(0, 10, -33), distance: 78 },
};

const rulers = {
  tao: { title: 'Tào Tháo', type: 'CHƯ HẦU BẢN ĐỊA', body: 'Kiểm soát Hứa Đô và danh nghĩa triều Hán. Thực dụng, mưu lược, luôn tìm người có tài.', meta: 'CĂN CỨ · HỨA ĐÔ', location: 'palace' },
  ly: { title: 'Lý Thế Dân', type: 'HOÀNG ĐẾ XUYÊN KHÔNG', body: 'Giỏi dùng người và chỉ huy chiến dịch lớn. Ông phải tìm đồng minh trước khi danh tính bị lộ.', meta: 'TRẠNG THÁI · ẨN MÌNH', location: 'gate' },
  tan: { title: 'Tần Thủy Hoàng', type: 'HOÀNG ĐẾ XUYÊN KHÔNG', body: 'Tin vào pháp trị và tập quyền. Một người quen ra lệnh cho cả thiên hạ nay chưa có lấy một quân.', meta: 'TRẠNG THÁI · ẨN MÌNH', location: 'market' },
  chu: { title: 'Chu Nguyên Chương', type: 'HOÀNG ĐẾ XUYÊN KHÔNG', body: 'Cẩn mật và đa nghi. Ông quan sát dân tình trước khi chọn nơi dựng thế lực.', meta: 'TRẠNG THÁI · ẨN MÌNH', location: 'market' },
  luu: { title: 'Lưu Triệt', type: 'HOÀNG ĐẾ XUYÊN KHÔNG', body: 'Mang tham vọng mở rộng cương vực, nhưng chưa biết trật tự của thời đại này sẽ dung nạp mình ra sao.', meta: 'TRẠNG THÁI · ẨN MÌNH', location: 'gate' },
};

const events = [
  { heading: 'Một điềm lạ ở Nam Môn', location: 'gate', day: 12 },
  { heading: 'Lời đồn lan khắp Tây Thị', location: 'market', day: 13 },
  { heading: 'Triều đình triệu kiến', location: 'palace', day: 14 },
];

const selection = document.querySelector('#selection');
function showSelection(entry, focus = true) {
  document.querySelector('#selection-type').textContent = entry.type;
  document.querySelector('#selection-title').textContent = entry.title;
  document.querySelector('#selection-body').textContent = entry.body;
  document.querySelector('#selection-meta').textContent = entry.meta;
  selection.classList.add('is-open');
  if (focus && entry.point) {
    state.desiredTarget.copy(entry.point);
    state.desiredDistance = entry.distance;
  }
}

function focusLocation(name) {
  const entry = locations[name];
  if (entry) showSelection(entry);
}

function selectEvent(index) {
  state.eventIndex = index;
  state.elapsed = 0;
  const event = events[index];
  document.querySelector('#event-heading').textContent = event.heading;
  document.querySelector('#event-counter').textContent = `0${index + 1} / 0${events.length}`;
  document.querySelector('#day-label').textContent = `NGÀY ${event.day} · THÁNG 8 · NĂM 200`;
  document.querySelectorAll('.event').forEach((button, buttonIndex) => button.classList.toggle('active', buttonIndex === index));
  smoke.forEach((plume) => { plume.visible = index === 0; });
  eventHalo.position.x = locations[event.location].point.x;
  eventHalo.position.z = locations[event.location].point.z;
  focusLocation(event.location);
}

function setPlaying(playing) {
  state.playing = Boolean(playing);
  const button = document.querySelector('#play-toggle');
  button.textContent = state.playing ? 'Ⅱ' : '▶';
  button.setAttribute('aria-pressed', String(state.playing));
  button.setAttribute('aria-label', state.playing ? 'Tạm dừng diễn biến' : 'Bắt đầu diễn biến');
}

document.querySelector('#focus-city').addEventListener('click', () => focusLocation('city'));
document.querySelector('#selection-close').addEventListener('click', () => selection.classList.remove('is-open'));
document.querySelectorAll('[data-location]').forEach((button) => button.addEventListener('click', () => focusLocation(button.dataset.location)));
document.querySelectorAll('[data-event]').forEach((button) => button.addEventListener('click', () => selectEvent(Number(button.dataset.event))));
document.querySelectorAll('[data-ruler]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('[data-ruler]').forEach((item) => item.classList.toggle('active', item === button));
  const ruler = rulers[button.dataset.ruler];
  showSelection(ruler, false);
  state.desiredTarget.copy(locations[ruler.location].point);
  state.desiredDistance = 83;
}));
document.querySelector('#play-toggle').addEventListener('click', () => setPlaying(!state.playing));
document.querySelector('#speed-toggle').addEventListener('click', (event) => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1;
  event.currentTarget.textContent = `${state.speed}×`;
});
document.querySelector('#rulers-expand').addEventListener('click', () => {
  document.querySelector('.intelligence').classList.toggle('is-open');
});
document.querySelector('#rulers-toggle').addEventListener('click', (event) => {
  const expanded = document.querySelector('.intelligence').classList.toggle('is-open');
  event.currentTarget.setAttribute('aria-expanded', String(expanded));
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hitTargets = [];
for (const [name, entry] of Object.entries(locations)) {
  if (name === 'city') continue;
  const marker = new THREE.Mesh(new THREE.SphereGeometry(name === 'palace' ? 11 : 8, 12, 8), material('#ffffff', 1, { transparent: true, opacity: 0, depthWrite: false }));
  marker.position.copy(entry.point);
  marker.userData.location = name;
  scene.add(marker);
  hitTargets.push(marker);
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  state.dragging = true;
  state.moved = false;
  state.pointerX = event.clientX;
  state.pointerY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!state.dragging) return;
  const dx = event.clientX - state.pointerX;
  const dy = event.clientY - state.pointerY;
  if (Math.abs(dx) + Math.abs(dy) > 2) state.moved = true;
  state.azimuth -= dx * 0.004;
  state.elevation = THREE.MathUtils.clamp(state.elevation + dy * 0.003, 0.22, 1.16);
  state.pointerX = event.clientX;
  state.pointerY = event.clientY;
});
renderer.domElement.addEventListener('pointerup', (event) => {
  if (!state.moved) {
    const rectangle = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rectangle.left) / rectangle.width) * 2 - 1, -((event.clientY - rectangle.top) / rectangle.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitTargets);
    if (hits.length) focusLocation(hits[0].object.userData.location);
  }
  state.dragging = false;
});
renderer.domElement.addEventListener('pointercancel', () => { state.dragging = false; });
renderer.domElement.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.desiredDistance = THREE.MathUtils.clamp(state.desiredDistance + event.deltaY * 0.08, 38, 230);
}, { passive: false });

const pins = [
  { element: document.querySelector('#pin-palace'), point: new THREE.Vector3(0, 21, -33) },
  { element: document.querySelector('#pin-market'), point: new THREE.Vector3(-33, 4, 19) },
  { element: document.querySelector('#pin-gate'), point: new THREE.Vector3(0, 21, 45) },
];
const projected = new THREE.Vector3();
function updatePins() {
  for (const pin of pins) {
    projected.copy(pin.point).project(camera);
    const visible = projected.z < 1 && projected.z > -1 && projected.x > -0.93 && projected.x < 0.93 && projected.y > -0.88 && projected.y < 0.85;
    pin.element.style.display = visible ? 'flex' : 'none';
    if (!visible) continue;
    pin.element.style.left = `${(projected.x * 0.5 + 0.5) * host.clientWidth}px`;
    pin.element.style.top = `${(-projected.y * 0.5 + 0.5) * host.clientHeight}px`;
  }
}

function onResize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener('resize', onResize);

let previous = performance.now();
let firstFrameRendered = false;
function frame(now) {
  const delta = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  if (state.playing) {
    state.elapsed += delta * state.speed;
    if (state.elapsed >= 9) selectEvent((state.eventIndex + 1) % events.length);
  }
  state.target.lerp(state.desiredTarget, 1 - Math.exp(-delta * 2.7));
  state.distance = THREE.MathUtils.lerp(state.distance, state.desiredDistance, 1 - Math.exp(-delta * 2.7));
  const horizontal = Math.cos(state.elevation) * state.distance;
  camera.position.set(
    state.target.x + Math.sin(state.azimuth) * horizontal,
    state.target.y + Math.sin(state.elevation) * state.distance,
    state.target.z + Math.cos(state.azimuth) * horizontal,
  );
  camera.lookAt(state.target);
  for (const plume of smoke) {
    const time = now * 0.00035 + plume.userData.phase;
    plume.position.x += Math.sin(time) * delta * 0.17;
    plume.rotation.y += delta * 0.13;
  }
  eventHalo.material.opacity = 0.3 + Math.sin(now * 0.002) * 0.13;
  updatePins();
  renderer.render(scene, camera);
  if (!firstFrameRendered) {
    firstFrameRendered = true;
    window.__SCENE_READY = true;
  }
  requestAnimationFrame(frame);
}
window.__SCENE_READY = false;
window.__setView = (name) => {
  const view = {
    overview: { point: locations.city.point, distance: 170 },
    strategy: { point: locations.city.point, distance: 125 },
    close: { point: locations.gate.point, distance: 65 },
  }[name];
  if (!view) throw new Error(`Unknown view: ${name}`);
  state.desiredTarget.copy(view.point);
  state.desiredDistance = view.distance;
};
requestAnimationFrame(frame);
window.__rebootAudit = () => ({ houses: houseCount, locations: Object.keys(locations).length - 1, eventIndex: state.eventIndex, playing: state.playing, speed: state.speed });
window.__visualAudit = window.__rebootAudit;
