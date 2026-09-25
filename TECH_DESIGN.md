# TECH_DESIGN.md — Emperors: Land of Chaos

> ⚠️ **Consistency note (2026-06-20):** parts of this file predate the current build and may reference removed pieces (`index.html`, `scripts/server.js`, `localhost:3000`, `160×120`, KayKit hex ground, `hexSurface`). Authoritative now: `VISUAL_SOT.md`, `DESIGN.md`, `HANDOFF.md`, `PLAN_TERRAIN_C1C5.md`, `assets/README.md`. Current stack: Vite + Three.js, `terrain.html` → `src/main.js`, `npm run dev`, grid pointy-top 140×150.

## 1. Purpose

`TECH_DESIGN.md` là source of truth cho kiến trúc kỹ thuật.

File này định nghĩa:

* frontend/backend hiện tại;
* cách chạy app;
* API contract;
* simulation engine module;
* asset pipeline;
* rendering pipeline;
* verification;
* giới hạn kỹ thuật MVP.

File này không định nghĩa product vision. Product vision nằm ở `DESIGN.md`.

File này không định nghĩa luật mô phỏng. Luật mô phỏng nằm ở `SIMULATION_SOT.md`.

File này không định nghĩa visual/art direction. Visual nằm ở `VISUAL_SOT.md`.

---

## 2. Technical North Star

MVP phải chạy đơn giản:

```bash
docker compose up
```

Sau đó mở:

```text
http://localhost:3000/
```

Mục tiêu kỹ thuật phase đầu:

* không cần build step;
* không cần API key để demo;
* không dùng bundler;
* không dùng frontend framework nặng;
* map 3D chạy được bằng Three.js;
* simulation event-driven chạy được bằng MOCK mode;
* asset load rõ ràng, không 404;
* console sạch lỗi nghiêm trọng.

---

## 3. Current Stack

### Frontend

* `index.html`
* Tailwind CDN
* Vanilla JavaScript
* Three.js r128
* GLTFLoader từ Three.js examples
* Không bundler
* Không Vite/Webpack
* Không React

### Backend

* Node.js
* Express
* `scripts/server.js`
* `scripts/simulation.js`

### Assets

* Asset đặt dưới `assets/`
* Manifest bắt buộc: `assets/manifest.json`
* Nguồn/license: `assets/SOURCE.md`
* Chỉ dùng asset hợp lệ, ưu tiên CC0
* Không dùng asset Civilization VI thật

---

## 4. Repository Layout

Layout mục tiêu:

```text
.
├── AGENTS.md
├── DESIGN.md
├── VISUAL_SOT.md
├── SIMULATION_SOT.md
├── TECH_DESIGN.md
├── HANDOFF.md
├── index.html
├── docker-compose.yml
├── package.json
├── scripts
│   ├── server.js
│   └── simulation.js
├── assets
│   ├── manifest.json
│   ├── SOURCE.md
│   ├── terrain
│   ├── features
│   ├── settlements
│   ├── units
│   └── icons
└── tools
    └── extract-index-js.js
```

`tools/extract-index-js.js` là optional nhưng nên có để verify JS trong `index.html`.

---

## 5. Frontend Architecture

Frontend chia thành các layer logic, dù vẫn nằm trong `index.html`.

```text
App State
↓
Simulation Client
↓
Map Renderer
↓
UI Panels
↓
Event Replay / Camera Controller
```

### 5.1 App State

Frontend giữ state mới nhất từ backend:

```js
const appState = {
  running: false,
  speed: 1,
  currentTime: null,
  world: null,
  factions: [],
  agents: [],
  armies: [],
  cities: [],
  activeActions: [],
  eventQueue: [],
  visibleEvents: [],
  selectedObject: null
};
```

Frontend không tự resolve simulation logic phức tạp.

Frontend chỉ:

* gọi API;
* nhận state;
* render map;
* render UI;
* chạy animation/presentation.

### 5.2 Simulation Client

Các hàm chính:

```js
async function fetchState()
async function simulateStep(mode)
async function resetSimulation()
async function requestAgentPlan(agentId)
```

Không gọi API bằng logic rải rác trong UI handler. Mọi network call đi qua simulation client.

### 5.3 Map Renderer

Map renderer chịu trách nhiệm:

* init Three.js scene;
* load assets;
* render terrain;
* render features;
* render cities;
* render armies;
* render borders;
* render action arrows;
* render event markers;
* update camera.

Các function mục tiêu:

```js
function initScene()
function loadAssets(manifest)
function renderWorld(world)
function renderCities(cities)
function renderArmies(armies)
function renderBorders(factions)
function renderActions(activeActions)
function renderEvents(events)
function focusCamera(cameraFocus)
function animate()
```

### 5.4 UI Panels

UI panels không xử lý simulation.

UI panels chỉ đọc state và render:

* top bar;
* event feed;
* selected object inspector;
* faction panel;
* controls.

Các function mục tiêu:

```js
function renderTopBar(state)
function renderEventFeed(events)
function renderInspector(selectedObject)
function renderFactionPanel(factions)
function renderControls(state)
```

---

## 6. Backend Architecture

Backend có 2 vai trò:

```text
Static Web Server
Simulation API
```

### 6.1 server.js

`server.js` chịu trách nhiệm:

* serve `index.html`;
* serve `assets/`;
* expose API;
* parse JSON body;
* call simulation module;
* return JSON.

Route chính:

```text
GET /
GET /assets/*
GET /state
POST /simulate
POST /reset
POST /agent/:id/plan
POST /resolve-conflict
```

### 6.2 simulation.js

`simulation.js` chịu trách nhiệm:

* tạo initial state;
* giữ current state;
* advance simulation time;
* process event queue;
* update active actions;
* detect conflicts;
* resolve conflicts;
* update faction/city/army state;
* generate MOCK events;
* validate action/order.

Không để simulation logic nằm trong `server.js`.

---

## 7. API Contract

### GET /state

Trả state hiện tại.

Response:

```json
{
  "ok": true,
  "state": {}
}
```

### POST /simulate

Advance simulation.

Request:

```json
{
  "mode": "next_event",
  "speed": 1
}
```

`mode` hợp lệ:

```text
tick
next_event
next_major_event
```

Response:

```json
{
  "ok": true,
  "state": {},
  "newEvents": [],
  "cameraFocus": null,
  "winner": null
}
```

### POST /reset

Reset simulation.

Response:

```json
{
  "ok": true,
  "state": {}
}
```

### POST /agent/:id/plan

Yêu cầu một agent lập plan.

Phase đầu có thể MOCK.

Response:

```json
{
  "ok": true,
  "agentId": "li_shimin",
  "plan": {}
}
```

### POST /resolve-conflict

Resolve một conflict cụ thể.

Phase đầu có thể private/internal, chưa cần UI gọi trực tiếp.

Response:

```json
{
  "ok": true,
  "conflict": {},
  "events": [],
  "stateDeltas": []
}
```

---

## 8. Simulation Engine Design

Engine vận hành theo event-driven model.

Core functions:

```js
function createInitialState()
function getState()
function resetState()
function simulate({ mode, speed })
function advanceTick(days)
function advanceToNextEvent()
function advanceToNextMajorEvent()
function processDueEvents()
function updateActiveActions()
function detectConflicts()
function resolveConflict(conflict)
function applyStateDeltas(deltas)
function validateOrder(order, state)
```

### Event Queue

Event queue sắp xếp theo time tăng dần.

```js
eventQueue.sort((a, b) => compareTime(a.time, b.time));
```

Không xử lý theo thứ tự faction cố định.

### Active Actions

`activeActions` chứa các action đang diễn ra.

Mỗi simulate step phải:

1. advance time;
2. update progress;
3. check completed actions;
4. detect conflicts;
5. resolve pending conflicts;
6. emit new events;
7. apply deltas;
8. return state mới.

---

## 9. MOCK Mode

MOCK mode là bắt buộc.

Mục tiêu:

* demo không cần API key;
* test UI liên tục;
* test map/event/camera;
* tạo diễn biến đủ hợp lý.

MOCK mode không cần AI thật, nhưng phải giữ đúng mô hình:

* không turn-based;
* có active actions song song;
* có event queue;
* có army movement;
* có conflict;
* có faction stat changes;
* có major events;
* có winner condition.

### MOCK Event Examples

* Lý Thế Dân hành quân về Hà Đông.
* Tào Tháo điều quân chặn.
* Lưu Bị cầu minh Tôn Quyền.
* Tần Thủy Hoàng cải cách pháp trị làm tăng lương nhưng giảm dân tâm.
* Chu Nguyên Chương phát hiện nội gián.
* Lưu Triệt mở chiến dịch xa làm hao lương.
* Tôn Quyền củng cố phòng tuyến Giang Đông.

---

## 10. LLM Mode

LLM mode là optional.

Không được làm UI phụ thuộc API key.

Env var gợi ý:

```text
SIM_MODE=mock
LLM_ENABLED=false
OPENAI_API_KEY=
```

Khi bật LLM mode:

* LLM chỉ sinh plan/narrative/dialogue;
* engine vẫn validate;
* output phải parse được;
* nếu LLM lỗi, fallback MOCK hoặc deterministic rule.

Không để LLM tự mutate state.

---

## 11. Asset Pipeline

### Manifest

`assets/manifest.json` là source of truth cho asset runtime.

Ví dụ:

```json
{
  "terrain": {
    "grass": "assets/terrain/grass.glb",
    "hill": "assets/terrain/hill.glb",
    "mountain": "assets/terrain/mountain.glb",
    "forest": "assets/terrain/forest.glb",
    "river": "assets/terrain/river.glb",
    "coast": "assets/terrain/coast.glb"
  },
  "features": {
    "tree_a": "assets/features/tree_a.glb",
    "rock_a": "assets/features/rock_a.glb"
  },
  "settlements": {
    "city_small": "assets/settlements/city_small.glb",
    "city_large": "assets/settlements/city_large.glb"
  },
  "units": {
    "army_banner": "assets/units/army_banner.glb"
  },
  "icons": {
    "battle": "assets/icons/battle.svg",
    "diplomacy": "assets/icons/diplomacy.svg"
  }
}
```

### SOURCE.md

Mỗi asset phải ghi:

```text
Asset name:
Source:
License:
Author:
Modified:
Notes:
```

Không merge asset mới nếu thiếu source/license.

---

## 12. Rendering Pipeline

Render order:

```text
terrain base
→ terrain features
→ cities
→ roads/rivers
→ borders
→ armies
→ action arrows
→ event markers
→ labels
→ UI overlay
```

The renderer exists to implement `VISUAL_SOT.md`. Do not treat the 3D map as a debug visualization of simulation data. The required target is a stylized strategy diorama with readable terrain, ownership, settlements, units, and event cues.

Implementation agents must read the relevant `visual_specs/**` shard before changing a renderer domain. The shard defines the technical target, expected data inputs, anti-patterns, audit fields, and screenshot evidence for that domain.

Recommended stable scene graph groups:

```text
terrainGroup
waterGroup
mountainGroup
forestGroup
settlementGroup
roadGroup
borderGroup
unitGroup
actionGroup
eventMarkerGroup
labelGroup
uiOverlay
```

Keep group names stable where possible so `window.__visualAudit()` can inspect the scene without fragile DOM or text heuristics.

### Terrain

* không dùng flat beige map làm base cuối;
* mỗi region/hex phải có biome;
* terrain phải support elevation;
* mountains/forests/rivers theo `VISUAL_SOT.md`.
* support active/known saturated terrain and optional unknown/neutral desaturated parchment treatment;
* keep hex/grid as a faint logic overlay, not the primary visual layer.

### Cities

City render gồm:

* marker;
* label;
* ownership color;
* optional settlement model;
* event pulse khi có biến.
* final target must render settlement footprint: core, walls/gates, houses, roads, farms/district base, and faction banner;
* city/wonder meshes must touch terrain and cast/read as shadows, not float as icons.

### Armies

Army render gồm:

* marker hoặc miniature;
* faction banner;
* direction/path;
* status icon nếu thiếu lương, retreat, fighting.
* marker must expose faction, facing, and current state at strategy zoom;
* action path/arrow must remain visible on any terrain.

### Action Arrows

Action đang diễn ra phải thấy được.

* move army: arrow/path;
* retreat: dashed arrow;
* diplomacy: soft line;
* intrigue: hidden/partial marker;
* siege: ring around city.

### Camera

Camera controller nhận `cameraFocus` từ backend/event.

```json
{
  "target": "hedong",
  "zoom": "close",
  "reason": "battle_started"
}
```

Camera/view presets required for visual verification:

```text
overview
strategy
close
```

The app must expose:

```js
window.__SCENE_READY
window.__setView(name)
```

`window.__SCENE_READY` becomes `true` only after assets needed for the current map are loaded enough to render one visible frame. `window.__setView(name)` must switch camera/UI state deterministically for screenshot capture.

### Target UI Renderer Requirements

The UI renderer must support the target HUD described in `DESIGN.md` and `VISUAL_SOT.md`:

* edge-docked top/left/right/bottom overlays;
* compact dark panels with old-gold/bronze trim;
* top bar for time, speed, running/paused state, and key resources;
* left panel for world tracker and event feed;
* right panel for faction/character/object status;
* bottom panel for selected action, controls, replay, and timeline;
* optional small minimap in a corner;
* no large central cards except temporary major-event banners.

UI must not own simulation logic. It reads `appState` and emits user intents only.

### Visual Audit Contract

For visual sprint verification, expose a structured audit function:

```js
window.__visualAudit()
```

Minimum recommended fields:

```json
{
  "sceneReady": true,
  "view": "overview",
  "terrain": {
    "biomeCount": 0,
    "heightVariation": 0,
    "paleOrGrayDominanceRatio": 0
  },
  "mountains": {
    "ridgeCount": 0,
    "standalonePeakCount": 0,
    "pureBlackMaterialCount": 0,
    "giantBasePlateCount": 0
  },
  "forests": {
    "clusterCount": 0,
    "evenGridPatternCount": 0,
    "oversizedTreeCount": 0
  },
  "water": {
    "riverSegmentCount": 0,
    "brokenRiverCount": 0,
    "coastTransitionCount": 0
  },
  "settlements": {
    "cityCount": 0,
    "clusteredCityCount": 0,
    "singleIconCityCount": 0,
    "placeholderBlockCount": 0
  },
  "overlays": {
    "visibleBorderCount": 0,
    "dominantBorderCount": 0,
    "labelCount": 0,
    "labelOverlapCount": 0
  },
  "actions": {
    "activeActionCount": 0,
    "visibleActionCueCount": 0
  },
  "assets": {
    "missingCount": 0,
    "failedLoadCount": 0
  }
}
```

The audit is not a replacement for human art approval, but it prevents regressions that agents can verify mechanically.

Audit field definitions live in the matching `visual_specs/**` shard. Do not hardcode passing audit values. If a field cannot be measured yet, omit it or return an explicit unknown/null value and explain the gap in `HANDOFF.md`.

---

## 13. Performance Rules

Vì frontend không dùng bundler/framework, cần giữ scene nhẹ.

Rule:

* reuse geometry/material;
* ưu tiên instancing cho cây/đá/nhà lặp;
* không tạo mesh mới mỗi frame;
* dispose asset khi reset nếu cần;
* hạn chế texture quá lớn;
* không render label DOM quá dày;
* không log spam mỗi animation frame.

Budget phase đầu:

```text
Default map: 30+ FPS trên laptop phổ thông
Console: không error đỏ
Asset load: không 404
```

---

## 14. Error Handling

Frontend phải hiển thị lỗi thân thiện nếu:

* backend không chạy;
* asset 404;
* GLTF parse lỗi;
* API trả JSON lỗi;
* simulation response thiếu field.

Không để màn hình trắng.

Minimum UI fallback:

```text
Simulation failed. Check backend console and browser console.
```

---

## 15. Verification

### Manual

Chạy:

```bash
docker compose up
```

Mở:

```text
http://localhost:3000/
```

Kiểm tra:

* map hiện;
* controls hoạt động;
* Play/Pause chạy;
* Next Event chạy;
* Event Feed cập nhật;
* Faction Panel cập nhật;
* camera focus major event;
* console không có lỗi nghiêm trọng;
* không asset 404.

### Node syntax

Chạy:

```bash
node --check scripts/server.js
node --check scripts/simulation.js
```

Nếu có tool extract JS từ `index.html`:

```bash
node tools/extract-index-js.js > /tmp/index.extracted.js
node --check /tmp/index.extracted.js
```

### API smoke test

```bash
curl http://localhost:3000/state
curl -X POST http://localhost:3000/simulate \
  -H "Content-Type: application/json" \
  -d '{"mode":"next_event","speed":1}'
```

---

## 16. Non-goals

Không làm trong phase đầu:

* không database;
* không multiplayer;
* không auth;
* không frontend build system;
* không React/Vite nếu chưa có ADR;
* không procedural terrain phức tạp;
* không combat tactical riêng;
* không LLM bắt buộc;
* không asset pipeline nặng.

---

## 17. Upgrade Path

Chỉ cân nhắc nâng stack khi MVP chạm trần.

Possible future ADR:

* chuyển từ single `index.html` sang Vite;
* tách renderer thành modules;
* thêm Zustand/Redux-like store;
* thêm Web Worker cho simulation;
* thêm IndexedDB cho replay;
* thêm LLM provider abstraction;
* thêm binary asset compression.

Không đổi stack lớn nếu chưa có vấn đề thực tế.
