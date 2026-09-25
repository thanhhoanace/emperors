# SIMULATION_SOT.md — Emperors: Land of Chaos

## 1. Purpose

`SIMULATION_SOT.md` là source of truth cho cách thế giới vận hành.

File này định nghĩa:

* agent hoạt động ra sao;
* thời gian mô phỏng chạy như nào;
* event được tạo và xử lý ra sao;
* conflict được resolve theo luật gì;
* state game gồm những lớp nào;
* LLM được phép làm gì và không được phép làm gì.

File này không định nghĩa visual/render. Visual nằm ở `VISUAL_SOT.md`.

File này không định nghĩa endpoint, folder, asset loader, Docker hoặc implementation detail. Kỹ thuật nằm ở `TECH_DESIGN.md`.

---

## 2. Core Simulation Principle

Tam Quốc Loạn Nhập không phải turn-based game.

Không có mô hình:

```text
A đi → B đi → C đi → D đi
```

Thay vào đó, game là:

```text
Agent-based, event-driven grand strategy simulation
```

Tức là:

* nhiều agent cùng tồn tại trên một bản đồ;
* mỗi agent có mục tiêu, ký ức, tính cách và hiểu biết riêng;
* agent ra quyết định khi có trigger;
* hành động có thời gian bắt đầu, thời gian diễn ra và thời gian kết thúc;
* nhiều hành động có thể xảy ra đồng thời;
* conflict phát sinh khi hành động của nhiều agent va chạm;
* engine resolve conflict theo state, địa hình, quân số, lương thảo, sĩ khí, năng lực và yếu tố bất định nhỏ.

---

## 3. Simulation Time

Game dùng simulation time, không dùng lượt.

Thời gian hiển thị có thể là:

```text
Năm 200 — Tháng 5 — Mùa hạ
```

Engine có thể biểu diễn thời gian nội bộ bằng:

```json
{
  "year": 200,
  "month": 5,
  "day": 12,
  "season": "summer",
  "tick": 132
}
```

### Time Progression

Engine có 2 chế độ tiến thời gian:

| Mode               | Mục đích                     |
| ------------------ | ---------------------------- |
| `continuous_tick`  | UI chạy mượt theo ngày/tick  |
| `next_event`       | Nhảy tới event tiếp theo     |
| `next_major_event` | Nhảy tới event lớn tiếp theo |

Không được dùng khái niệm “next turn”.

UI control hợp lệ:

```text
Play
Pause
Speed x1 / x2 / x4
Next Event
Next Major Event
Replay Last Event
Restart
```

---

## 4. Agent Model

Mỗi nhân vật chính là một agent độc lập.

Agent gồm 5 lớp:

```text
Historical Persona
Strategic Brain
Memory
Perception
Orders
```

### 4.1 Historical Persona

Định nghĩa tính cách cố hữu theo lịch sử.

Ví dụ:

| Agent             | Traits                                                            |
| ----------------- | ----------------------------------------------------------------- |
| Lý Thế Dân        | quyết đoán, trọng người tài, giỏi chiến dịch, thực dụng chính trị |
| Tần Thủy Hoàng    | pháp trị, tập quyền, kỷ luật, ám ảnh thống nhất                   |
| Chu Nguyên Chương | xuất thân thấp, cẩn mật, đa nghi, giỏi tổ chức cơ sở              |
| Lưu Triệt         | bành trướng, trọng uy danh, thích viễn chinh, ngoại giao mạnh     |
| Tào Tháo          | quyền biến, thực dụng, trọng nhân tài, giỏi cơ hội                |
| Lưu Bị            | nhân nghĩa, kiên nhẫn, thu phục lòng người                        |
| Tôn Quyền         | thủ thành, cân bằng quyền lực, mạnh thủy quân                     |

### 4.2 Strategic Brain

Agent đánh giá:

* mình đang mạnh/yếu ở đâu;
* đối thủ nào nguy hiểm nhất;
* vùng nào có giá trị chiến lược;
* có nên đánh, thủ, liên minh, phản bội hay tích lũy;
* có nên ưu tiên ngắn hạn hay dài hạn;
* rủi ro nội bộ có đáng lo hơn chiến tranh ngoài biên không.

### 4.3 Memory

Agent nhớ:

* event lớn đã xảy ra;
* ai từng phản bội;
* ai từng giúp mình;
* ai đang yếu;
* thỏa thuận ngoại giao;
* chiến thắng/thất bại gần đây;
* thiệt hại chiến tranh;
* thay đổi dân tâm và uy tín.

Memory không cần lưu mọi event nhỏ. Chỉ lưu event có ảnh hưởng chiến lược.

### 4.4 Perception

Agent không toàn tri tuyệt đối.

Agent biết:

* bản đồ đã biết;
* lãnh thổ của mình;
* vùng biên giới;
* thông tin tình báo;
* quan hệ ngoại giao công khai;
* sự kiện lớn đã được phát hiện.

Agent không chắc chắn về:

* ý định bí mật của đối thủ;
* phục kích chưa bị phát hiện;
* thỏa thuận ngầm;
* mức trung thành thật của tướng lĩnh;
* kế hoạch đang chuẩn bị nhưng chưa lộ.

### 4.5 Orders

Agent không trả “hành động lượt này”.

Agent trả:

```text
intent → plan → orders
```

Ví dụ:

```json
{
  "agentId": "li_shimin",
  "intent": "secure_he_dong_corridor",
  "reasoningSummary": "Hà Đông là cửa ngõ để khống chế Bắc phương và ngăn Tào Tháo mở rộng.",
  "orders": [
    {
      "type": "move_army",
      "armyId": "army_li_01",
      "from": "taiyuan",
      "to": "hedong",
      "estimatedDays": 9
    },
    {
      "type": "send_envoy",
      "targetFactionId": "liu_bei",
      "goal": "temporary_non_aggression"
    }
  ],
  "publicStatement": "Giữ Hà Đông, thiên hạ phương Bắc mới có thể định."
}
```

---

## 5. Agent Decision Triggers

Agent ra quyết định khi có trigger.

### Time Trigger

Mỗi agent có chu kỳ đánh giá riêng.

Ví dụ:

| Agent             | Strategic Review                        |
| ----------------- | --------------------------------------- |
| Lý Thế Dân        | mỗi 3–5 ngày                            |
| Tần Thủy Hoàng    | mỗi 4–7 ngày                            |
| Chu Nguyên Chương | mỗi 2–4 ngày khi bất ổn nội bộ cao      |
| Lưu Triệt         | mỗi 4–6 ngày, ưu tiên mặt trận xa       |
| Tào Tháo          | mỗi 2–4 ngày                            |
| Lưu Bị            | mỗi 5–8 ngày, ưu tiên ngoại giao        |
| Tôn Quyền         | mỗi 4–7 ngày, ưu tiên phòng thủ/địa lợi |

### Event Trigger

Agent phản ứng ngay khi:

* bị tấn công;
* quân địch áp sát thành quan trọng;
* đồng minh phản bội;
* phát hiện cơ hội đánh phe yếu;
* mất tuyến tiếp tế;
* dân tâm tụt mạnh;
* lương thảo dưới ngưỡng;
* tướng quan trọng tử trận;
* thành lớn bị vây;
* đối thủ chiếm vùng chiến lược;
* liên minh mới hình thành gần biên giới.

---

## 6. Action Model

Action là hành động đang diễn ra trong thế giới.

Mỗi action có:

```json
{
  "actionId": "action_001",
  "type": "move_army",
  "actorFactionId": "li_shimin",
  "startTime": "200-05-12",
  "endTime": "200-05-21",
  "status": "in_progress",
  "location": "hedong_corridor",
  "target": "hedong",
  "dependencies": [],
  "cancelConditions": [],
  "visibility": "public"
}
```

### Action Status

| Status                  | Ý nghĩa                       |
| ----------------------- | ----------------------------- |
| `planned`               | đã lên kế hoạch, chưa bắt đầu |
| `in_progress`           | đang diễn ra                  |
| `blocked`               | bị điều kiện khác cản         |
| `cancelled`             | bị hủy                        |
| `completed`             | hoàn thành                    |
| `failed`                | thất bại                      |
| `converted_to_conflict` | chuyển thành conflict         |

---

## 7. Action Types

### Military

* `move_army`
* `intercept_army`
* `attack_city`
* `defend_city`
* `raid_supply`
* `ambush`
* `retreat`
* `reinforce`
* `siege`
* `naval_blockade`

### Diplomacy

* `send_envoy`
* `propose_alliance`
* `propose_truce`
* `threaten`
* `promise_territory`
* `break_alliance`
* `secret_pact`
* `marriage_pact`

### Domestic

* `raise_tax`
* `relief_grain`
* `recruit_troops`
* `build_granary`
* `repair_road`
* `fortify_city`
* `administrative_reform`
* `legalist_reform`
* `appease_local_elites`

### Intrigue

* `spy_network`
* `sabotage_grain`
* `spread_rumor`
* `bribe_general`
* `incite_rebellion`
* `assassination_attempt`
* `counterintelligence`
* `frame_rival`

### Long Strategy

* `move_capital`
* `secure_chokepoint`
* `build_defense_line`
* `prepare_campaign`
* `economic_recovery`
* `coalition_building`
* `divide_enemy_alliance`

---

## 8. Event Model

Event là thứ đã xảy ra hoặc vừa được phát hiện.

Event dùng cho:

* update state;
* hiển thị trên map;
* ghi timeline;
* trigger agent khác;
* replay/camera focus.

Schema chuẩn:

```json
{
  "eventId": "event_001",
  "time": "200-05-12",
  "type": "battle_started",
  "priority": "major",
  "actors": ["li_shimin", "cao_cao"],
  "location": "hedong_crossing",
  "summary": "Lý Thế Dân vượt Hoàng Hà, Tào Tháo điều quân chặn tại bến Hà Đông.",
  "visibleOnMap": true,
  "cameraFocus": {
    "target": "hedong_crossing",
    "zoom": "close"
  },
  "stateDeltas": [],
  "followUpTriggers": []
}
```

### Event Priority

| Priority   | UI behavior                                 |
| ---------- | ------------------------------------------- |
| `minor`    | chỉ vào event feed                          |
| `normal`   | event feed + icon nhỏ trên map              |
| `major`    | map marker + camera focus                   |
| `critical` | pause simulation ngắn + banner + replayable |

---

## 9. Event Types

### Military Events

* `army_departed`
* `army_arrived`
* `army_intercepted`
* `battle_started`
* `battle_resolved`
* `siege_started`
* `siege_resolved`
* `supply_cut`
* `army_retreating`
* `general_killed`

### Diplomacy Events

* `envoy_sent`
* `alliance_proposed`
* `alliance_accepted`
* `alliance_rejected`
* `truce_signed`
* `betrayal_revealed`
* `coalition_formed`
* `vassalage_proposed`

### Domestic Events

* `tax_increased`
* `famine_started`
* `relief_success`
* `reform_started`
* `reform_completed`
* `city_unrest`
* `city_defected`
* `rebellion_started`

### Intrigue Events

* `spy_discovered`
* `rumor_spread`
* `sabotage_success`
* `sabotage_failed`
* `assassination_attempted`
* `general_bribed`
* `counterspy_success`

### Strategic Events

* `capital_moved`
* `chokepoint_secured`
* `supply_route_opened`
* `supply_route_blocked`
* `major_power_shift`
* `faction_eliminated`
* `unification_declared`

---

## 10. Conflict Model

Conflict phát sinh khi nhiều action va chạm.

Ví dụ:

* hai đạo quân gặp nhau trên cùng tuyến đường;
* một đạo quân công thành trong lúc viện binh sắp tới;
* một phe ký hòa ước trong khi tướng tiền tuyến vẫn tấn công;
* cải cách tăng thuế xảy ra trong lúc dân đang đói;
* gián điệp bị phát hiện trước khi phá kho lương;
* liên minh bí mật bị lộ.

Conflict schema:

```json
{
  "conflictId": "conflict_001",
  "type": "field_battle",
  "time": "200-05-18",
  "location": "hedong_crossing",
  "participants": ["army_li_01", "army_cao_02"],
  "causedByActions": ["action_001", "action_004"],
  "status": "pending_resolution"
}
```

---

## 11. Conflict Resolution Principles

Conflict không resolve bằng “ai tới lượt trước”.

Conflict resolve theo:

* quân số;
* chất lượng quân;
* sĩ khí;
* tướng chỉ huy;
* địa hình;
* thời tiết nếu có;
* lương thảo;
* tuyến tiếp tế;
* trạng thái mệt mỏi;
* thông tin tình báo;
* phục kích hoặc chuẩn bị trước;
* năng lực chiến lược của agent;
* mức rủi ro của kế hoạch;
* random nhẹ.

### Hard Rule

Không cho kết quả phi lý.

Ví dụ không hợp lệ:

* 100 quân đánh bại 10.000 quân ngoài đồng trống mà không có phục kích, bệnh dịch, phản bội hoặc thiên tai.
* Phe hết lương vẫn viễn chinh dài ngày.
* Tướng đang bị vây vẫn teleport sang mặt trận khác.
* Thành mất dân tâm nghiêm trọng nhưng không có rủi ro nổi loạn.
* Agent đa nghi tin ngay một thỏa thuận quá có lợi từ kẻ vừa phản bội.

### Randomness

Random chỉ được làm lệch kết quả trong biên hợp lý.

Random có thể tạo:

* thắng sát nút;
* tổn thất cao hơn dự kiến;
* delay;
* phát hiện tình báo;
* sai lầm chỉ huy;
* thời tiết xấu;
* morale swing.

Random không được phá logic nền.

---

## 12. State Model

### World State

```json
{
  "currentTime": "200-05-12",
  "season": "summer",
  "regions": [],
  "cities": [],
  "roads": [],
  "rivers": [],
  "terrain": [],
  "weather": null
}
```

### Faction State

```json
{
  "factionId": "li_shimin",
  "name": "Lý Thế Dân",
  "color": "blue",
  "status": "alive",
  "territoryIds": [],
  "armyIds": [],
  "food": 7200,
  "treasury": 5000,
  "manpower": 18000,
  "morale": 72,
  "popularSupport": 65,
  "prestige": 70,
  "legitimacy": 58,
  "internalStability": 68,
  "spyNetwork": 30
}
```

### Agent State

```json
{
  "agentId": "li_shimin",
  "factionId": "li_shimin",
  "longTermGoal": "unify_north_then_push_south",
  "shortTermGoals": [],
  "personality": [],
  "memory": [],
  "relations": {},
  "riskTolerance": 72,
  "ambition": 85,
  "paranoia": 35,
  "honor": 60,
  "pragmatism": 80,
  "lastStrategicReview": "200-05-09"
}
```

### Army State

```json
{
  "armyId": "army_li_01",
  "factionId": "li_shimin",
  "name": "Huyền Giáp Quân",
  "location": "taiyuan",
  "destination": "hedong",
  "status": "moving",
  "troops": 8000,
  "cavalryRatio": 0.45,
  "morale": 82,
  "supplies": 12,
  "commander": "li_shimin",
  "route": ["taiyuan", "fen_river", "hedong"],
  "currentActionId": "action_001"
}
```

### City / Province State

```json
{
  "cityId": "hedong",
  "name": "Hà Đông",
  "ownerFactionId": "cao_cao",
  "population": 120000,
  "defense": 64,
  "foodStore": 3000,
  "popularSupport": 55,
  "unrest": 20,
  "strategicValue": 80,
  "terrain": "river_crossing",
  "connectedCities": ["taiyuan", "luoyang"]
}
```

---

## 13. Agent Knowledge & Historical Awareness

Các agent xuyên không biết lịch sử ở mức chiến lược.

Họ có thể biết:

* cuối Đông Hán sẽ dẫn tới cục diện Tam Quốc;
* Tào Tháo là đối thủ cực nguy hiểm;
* Lưu Bị có năng lực thu phục lòng người;
* Tôn Quyền mạnh ở Giang Đông và thủy quân;
* các vùng chiến lược như Hà Bắc, Trung Nguyên, Kinh Châu, Ích Châu, Giang Đông;
* những pattern lịch sử như liên minh, chia rẽ, chính danh Hán thất.

Nhưng biết lịch sử không có nghĩa là thắng chắc.

Lý do:

* họ xuất hiện trong timeline đã bị thay đổi;
* tài nguyên ban đầu bị giới hạn;
* người bản địa phản ứng lại;
* agent khác cũng có hiểu biết và tham vọng;
* lòng dân và chính danh không tự động đi theo họ;
* địa hình, hậu cần, thời gian vẫn là ràng buộc cứng.

---

## 14. LLM Contract

LLM được dùng cho:

* agent planning;
* reasoning summary;
* dialogue;
* narrative explanation;
* hỗ trợ adjudication khi conflict cần định tính.

LLM không được tự ý thay đổi state.

LLM output phải là JSON parse được hoặc text ngắn dùng cho narration.

### Agent Planning Output

```json
{
  "agentId": "cao_cao",
  "intent": "contain_li_shimin_north",
  "orders": [],
  "reasoningSummary": "Lý Thế Dân đang chiếm cửa ngõ phía Bắc, cần chặn trước khi hắn ổn định tuyến tiếp tế.",
  "publicStatement": "Kẻ mới đến tưởng hiểu thiên hạ, nhưng Trung Nguyên không dễ nuốt."
}
```

### Dialogue Output

```json
{
  "agentId": "qin_shihuang",
  "tone": "legalist_imperial",
  "line": "Thiên hạ loạn vì luật không quy về một mối."
}
```

### Forbidden LLM Behavior

LLM không được:

* tự tăng quân/lương nếu engine không cho;
* bỏ qua quãng đường di chuyển;
* cho hành động không thể xảy ra theo map;
* tạo chiến thắng phi lý;
* phá personality lịch sử;
* trả output không parse được ở endpoint kỹ thuật;
* thay đổi visual spec.

---

## 15. Engine Contract

Engine là nguồn sự thật về state.

Engine chịu trách nhiệm:

* simulation clock;
* event queue;
* action lifecycle;
* movement;
* supply;
* ownership;
* battle preconditions;
* conflict detection;
* numerical constraints;
* validation;
* replay log;
* winner detection.

LLM chỉ đề xuất. Engine validate.

Nếu LLM đề xuất action không hợp lệ, engine phải:

* reject;
* clamp;
* convert thành action hợp lệ gần nhất;
* hoặc yêu cầu agent replan.

---

## 16. Winner / End Conditions

Game có thể kết thúc khi:

* một phe kiểm soát phần lớn lãnh thổ trọng yếu;
* mọi phe khác bị diệt hoặc quy phục;
* một phe đạt đủ uy tín/chính danh để tuyên bố thống nhất;
* coalition thắng và lập trật tự mới;
* simulation đạt mốc thời gian giới hạn.

End condition không nhất thiết chỉ là “chiếm toàn bộ map”.

Ví dụ thắng hợp lệ:

```text
Tần Thủy Hoàng kiểm soát Trung Nguyên, Hà Bắc, Quan Trung, có uy tín áp đảo và buộc các phe còn lại thần phục.
```

---

## 17. Acceptance Criteria

Simulation đạt chuẩn khi:

* không còn cấu trúc turn-based;
* nhiều action có thể diễn ra cùng lúc;
* agent có decision trigger riêng;
* event timeline thay thế nhật ký lượt;
* battle/conflict phát sinh từ va chạm hành động;
* engine validate mọi state change;
* LLM không được tự quyết kết quả phi lý;
* agent hành xử đúng tính cách lịch sử;
* người xem nhìn map thấy thế giới đang vận động;
* MOCK mode vẫn mô phỏng được event-driven flow không cần API key.

---

## 18. Forbidden

Không được implement:

* `nextTurn()` làm core loop chính;
* mỗi phe ra đúng 1 action cố định mỗi lượt;
* update tất cả phe sau khi “kết thúc lượt”;
* agent đứng yên chờ tới lượt;
* battle resolve chỉ bằng random;
* log-only event không có map cue cho event lớn;
* LLM tự sửa state ngoài engine validator;
* visual rule trong file này.
