# DESIGN.md — Emperors: Land of Chaos

## 1. Product Vision

Tam Quốc Loạn Nhập là web game mô phỏng chiến cục cuối Đông Hán / tiền Tam Quốc trên một bản đồ chiến lược kiểu Civilization VI.

Bốn hoàng đế lịch sử xuyên không vào năm ~200, giữ nguyên tính cách, ưu điểm, nhược điểm và tham vọng lịch sử. Họ cạnh tranh trực tiếp với các quân phiệt Tam Quốc bản địa trong một mô phỏng chiến lược song song.

Game không phải turn-based. Game là một agent-based, event-driven grand strategy simulation.

## 2. North Star

Người xem nhìn vào bản đồ phải có cảm giác đang theo dõi một “thiên hạ sống”.

UI phải trả lời rõ:

* Ai đang mạnh lên?
* Ai đang suy yếu?
* Ai đang hành quân?
* Ai đang giao chiến?
* Ai đang liên minh hoặc phản bội?
* Sự kiện nào vừa làm đổi cục diện?

## 3. Product Principles

* Map là trung tâm, không phải panel phụ.
* Diễn biến phải nhìn thấy trên bản đồ, không chỉ nằm trong log.
* Agent hoạt động song song, không đứng chờ tới lượt.
* Mỗi nhân vật phải có cá tính lịch sử rõ.
* Kết quả mô phỏng phải hợp lý theo nguồn lực, địa hình, lương thảo, dân tâm và năng lực chỉ huy.
* Game phải đẹp khi quay video/chụp screenshot.

## 4. Setting

Bối cảnh bắt đầu khoảng năm 200, giai đoạn cuối Đông Hán.

Đây là thời kỳ triều đình Hán suy yếu, chư hầu cát cứ, các thế lực lớn như Tào Tháo, Lưu Bị, Tôn Quyền đang định hình cục diện.

Game không tái hiện lịch sử 1:1. Lịch sử là nền cho agent hiểu bối cảnh, nhưng diễn biến sau khi các hoàng đế xuyên không có thể rẽ nhánh hoàn toàn.

## 5. Fantasy Core

Giả định chính:

Bốn hoàng đế lịch sử xuyên không về cuối Đông Hán. Họ biết lịch sử, biết bản đồ, biết nhân vật Tam Quốc, nhưng vẫn bị giới hạn bởi nguồn lực, địa hình, lòng dân, chính trị, thời gian và tính cách của chính mình.

Câu hỏi trung tâm:

* Lý Thế Dân sẽ xử lý Tào Tháo ra sao?
* Tần Thủy Hoàng có thống nhất nhanh nhưng mất dân tâm không?
* Chu Nguyên Chương có thanh trừng công thần quá sớm không?
* Lưu Triệt có bành trướng quá mức rồi kiệt quệ quốc khố không?
* Lưu Bị có còn thu phục được lòng người khi gặp các hoàng đế mạnh hơn không?
* Tôn Quyền có thể biến Giang Đông thành pháo đài bất khả xâm phạm không?

## 6. Main Characters

### 6.1 Xuyên không

| Nhân vật          | Phong cách                                           | Điểm mạnh                                                  | Điểm yếu                                        | Màu      |
| ----------------- | ---------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- | -------- |
| Lý Thế Dân        | Minh quân dụng hiền, quyết đoán, giỏi chiến dịch lớn | Kỵ binh, dùng người, chỉ huy, chính trị thực dụng          | Vấn đề gia tộc, kế vị, chính danh               | Lam      |
| Tần Thủy Hoàng    | Pháp trị, tập quyền, thống nhất bằng quyền lực cứng  | Hành chính, công trình, kiểm soát lãnh thổ                 | Hà khắc, dễ mất dân tâm, chi phí cai trị cao    | Đen-vàng |
| Chu Nguyên Chương | Cẩn mật, đa nghi, tổ chức từ cơ sở                   | Du kích, phản gián, phục hồi nông nghiệp, kiểm soát nội bộ | Thanh trừng công thần, nghi kỵ                  | Đỏ thẫm  |
| Lưu Triệt         | Bành trướng, viễn chinh, trọng uy danh đế quốc       | Ngoại giao, viễn chinh, cải cách, mở rộng lãnh thổ         | Hao quốc khố, cực đoan, rủi ro mê tín cuối game | Tím      |

### 6.2 Đối thủ bản địa

| Nhân vật  | Phong cách                                 | Điểm mạnh                                 | Điểm yếu                           | Màu      |
| --------- | ------------------------------------------ | ----------------------------------------- | ---------------------------------- | -------- |
| Tào Tháo  | Quyền biến, thực dụng, trọng nhân tài      | Nội chính, quân sự, mưu lược              | Chính danh yếu, dễ bị nghi ngờ     | Xanh rêu |
| Lưu Bị    | Nhân nghĩa, kiên nhẫn, thu phục lòng người | Dân tâm, liên minh, chính danh Hán thất   | Khởi đầu yếu, thiếu căn cứ ổn định | Xanh lá  |
| Tôn Quyền | Linh hoạt, thủ thành, giữ cân bằng         | Thủy quân, phòng thủ, ngoại giao, địa lợi | Khó bứt phá nếu bị cô lập          | Cam      |

## 7. Core Experience

Người dùng không điều khiển một phe.

Người dùng quan sát, tua, dừng, replay và phân tích chiến cục.

Các thao tác chính:

* Play / Pause simulation.
* Tăng giảm tốc độ.
* Jump to next major event.
* Click vào thành/quân/nhân vật để xem chi tiết.
* Replay sự kiện lớn.
* Chụp screenshot hoặc quay video diễn biến.

## 8. Simulation Experience

Simulation không có “lượt A đi rồi B đi”.

Thay vào đó:

* Mỗi agent có decision loop riêng.
* Hành động có thời gian bắt đầu, thời gian diễn ra và thời gian kết thúc.
* Nhiều hành động có thể diễn ra cùng lúc.
* Conflict phát sinh khi các hành động va chạm.
* Event timeline ghi lại các biến động quan trọng.
* Map luôn thể hiện trạng thái hiện tại của thiên hạ.

Chi tiết luật mô phỏng nằm ở `SIMULATION_SOT.md`.

## 9. Map-First UX

> **Locked render decision (chi tiết & SOT đầy đủ ở `VISUAL_SOT.md`):**
> - **Look = Civilization VI** (theo `images/`): diorama 3D, ground liền có hex outline mờ + biome/elevation, núi dãy có chỏm tuyết, rừng tán dày, màu bão hòa, relief mạnh.
> - **Địa lý = Total War: Three Kingdoms** (`IMRZ/twtk-interactive-map`, anchor ở `tools/twtk_ref/`): bờ biển, Hoàng Hà/Trường Giang, 13 châu, 42 quận, 7 ải.
> - Stack thực tế: Vite + Three.js, entry `terrain.html` → `src/main.js`, grid pointy-top **140×150**, render qua `src/render/*` + `src/vegetation.js`.
> - **Không** dùng: hex prism rời/side-wall/plinth, hex-tile KayKit làm nền, map 2D phẳng, asset photoscan nặng, asset trong `assets/archive/**`.
> - Cả hai yêu cầu (đúng địa lý + chất lượng Civ 6) đều là **hard gate**, không hi sinh cái nào.

Map là bề mặt chính của sản phẩm.

Map phải thể hiện:

* địa hình;
* núi;
* sông;
* rừng;
* biển;
* thành trì;
* biên giới;
* đạo quân;
* đường hành quân;
* chiến trường;
* vùng nổi loạn;
* tuyến tiếp tế;
* event marker.

Chi tiết visual nằm ở `VISUAL_SOT.md`.

## 10. UI Requirements

UI phải có:

* Top bar: thời gian, tốc độ mô phỏng, trạng thái running/paused.
* Center map: chiến trường chính.
* Event feed: timeline sự kiện.
* Inspector panel: chi tiết object đang chọn.
* Faction panel: sức mạnh các phe.
* Camera focus cho major event.
* Replay ngắn cho battle hoặc biến cố lớn.

### 10.1 Target UI Experience

Target UI là một **grand strategy spectator HUD**, không phải landing page, dashboard card UI, hay debug map.

Màn hình đầu tiên phải là map đang sống. Người xem phải cảm thấy mình đang nhìn xuống bàn sa bàn chiến tranh:

* Map chiếm phần lớn viewport và là nơi diễn biến chính xảy ra.
* Top bar mỏng, dày thông tin, ghim sát mép trên.
* Panel trái/phải/bottom là overlay phụ, không được biến map thành nền trang trí.
* Event feed phải giải thích diễn biến, nhưng diễn biến chính vẫn phải có cue trên map.
* Khi không có object được chọn, UI phải ưu tiên overview chiến cục hơn là panel trống.
* Khi có object được chọn, inspector phải làm rõ thành/quân/nhân vật/action đang chọn mà không che mất vùng map liên quan.

**Phase hiện tại: TERRAIN BASE.** Ưu tiên dựng nền địa hình (tile, độ cao, núi, sông, biển, coast, rừng) đạt chuẩn Civ 6 + đúng địa lý ở cả 3 view preset trước. Các lớp chiến lược (thành trì footprint, biên giới, quân, nhãn, event) làm ở phase sau, nhưng kiến trúc scene-graph phải chừa sẵn group cho chúng ngay từ bây giờ.

Reference target từ `images/` cho thấy 3 mức trải nghiệm:

1. **Overview strategy view**
   - Người xem nhìn thấy lãnh thổ, biển, núi, sông, rừng, thành, tuyến quân.
   - Vùng đang kiểm soát có màu bão hòa và chi tiết.
   - Vùng chưa biết/chưa kiểm soát có thể dùng parchment/desaturated fog-of-war, nhưng vẫn phải đọc được địa hình lớn.
   - Chỉ hiện label quan trọng: châu, thành lớn, faction/city banner.

2. **Operational view**
   - Người xem thấy đường hành quân, quân đội, biên giới, công trình, tài nguyên, battle/diplomacy marker.
   - Unit/action marker phải đủ lớn để quay video và đọc ở 1080p.
   - Border và route phải rõ nhưng không che terrain.

3. **Close cinematic view**
   - Thành phố và wonder/công trình đặc biệt là cụm kiến trúc có footprint thật: tường, nhà, đường, ruộng, công trình phụ, bóng đổ.
   - Forest/jungle là mảng canopy dày ở hậu cảnh, không phải các chấm cây rải đều.
   - Camera có thể focus major event hoặc công trình mà vẫn giữ cảm giác map chiến lược.

### 10.2 UI Style Target

UI frame dùng phong cách **war room / sảnh chầu Tam Quốc**:

* Panel tối, bán trong suốt vừa đủ, có viền vàng đồng hoặc kim loại cũ.
* Typography: title có thể dùng serif/imperial feel; body phải dễ đọc ở kích thước nhỏ.
* Icon tròn/huân chương/dấu ấn phù hợp cho tài nguyên, nhân vật, event và action.
* Không dùng card nổi lớn kiểu SaaS.
* Không dùng hero section, marketing copy, hoặc text hướng dẫn trong màn hình chính.
* Không dùng layout trắng/sáng chiếm panel phụ; map cần là điểm sáng chính.

## 11. Success Criteria

Một bản build đạt hướng sản phẩm khi:

* Map là trung tâm.
* Không còn cảm giác turn-based.
* Agent hoạt động đồng thời.
* Event xảy ra theo thời gian.
* Hành quân, giao chiến, ngoại giao, mưu kế đều có visual cue.
* Người xem nhìn map vẫn hiểu chiến cục dù không đọc log.
* Diễn biến đủ hấp dẫn để quay video.
* Nhân vật có hành vi đúng chất lịch sử.
* Kết quả không phi lý so với tài nguyên, địa hình và thế cục.

## 12. Non-goals

DESIGN.md không định nghĩa:

* frontend framework;
* backend endpoint;
* database;
* API schema;
* renderer implementation;
* asset loading pipeline;
* Docker setup;
* performance implementation detail.

Các phần đó nằm ở `TECH_DESIGN.md`.

## 13. Related Docs

* `VISUAL_SOT.md`: visual map, terrain, asset, label, border, camera, UI frame.
* `SIMULATION_SOT.md`: agent model, event queue, time model, conflict resolution, state model.
* `TECH_DESIGN.md`: architecture, API, frontend/backend, renderer, data contracts.
* `PLAN.md`: implementation phases.
* `adr/`: architecture decision records.
