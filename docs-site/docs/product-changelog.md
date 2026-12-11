---
sidebar_position: 1
sidebar_label: Product changelog
slug: /changelog
---

# Product changelog

Trang này ghi lại các thay đổi sản phẩm đã đưa vào hệ thống.

---

## 2026-12-11

**Projects — lý do khi đổi status:** Bắt buộc nhập **Lý do thay đổi** cho **mọi role** khi đổi sang **Hủy** (từ bất kỳ status nào) hoặc đổi **Hoàn thành → Đang làm**. Các trường hợp khác không bắt buộc. Chi tiết: [PM chỉnh sửa project](/projects/pm-edit).

**Projects — members không trùng:** Danh sách Members gộp theo user; cùng một người có nhiều mã staff không còn hiện 2 lần.

**Project Tracker — tooltip PM/CM:** Hover avatar PM/CM hiện tên như trang Projects và Tasks.

**Thông báo đánh giá — mở đúng tab:** Noti «Task của bạn đã được đánh giá» (CM, Staff, CH) mở thẳng tab **Evaluation** trên task detail, kể cả khi đang mở sẵn một task khác.

**Task cha đã chia — trạng thái Hoàn thành:** Khi CH đã chấm **gói CM**, task cha hiện **Hoàn thành** thay vì **Cần đánh giá** (ở badge, list, bộ lọc và chi tiết project).

## 2026-11-30

**Projects (Employee) — cột list:** Ẩn **Khối Lượng / Tính Chất / Thời Gian / Yếu Tố Bổ Sung** (và Level / Đánh giá như trước). Thêm cột **Client notes** (ghi chú Client Knowledge gắn project hoặc chung client).

**Project Tasks (Employee) — chỉ task được assign:** List quản lý tasks và tab Tasks trên chi tiết project chỉ hiện task nhân viên đó nằm trong **Staff** (hoặc là `creativeManager` trên task).

**Creative — status sau khi giao Staff:** **assignee** / **Admin**; **CM phụ trách** đổi được status **task cha** (không gồm task con). Chi tiết: [Trạng thái Task](/tasks/status).

**Tạo / giao task Project — ẩn Department Head khỏi picker Giao cho:** Khi chọn **Phòng Project**, dropdown **Giao cho** (Tạo task mới, Assign / Edit cùng pool) không còn hiện role **Department Head**. Vẫn hiện Employee / PM (và user project-dept khác không phải Head).

## 2026-11-26

**Edit task — hết 422 giả khi PM sửa Quantity:** Modal **Edit task** của PM/Admin/Head không còn gửi PATCH đánh giá kèm lúc Save meta (Quantity…). Trước đó, khi PM chưa được Evaluate (vd. Creative `returned_to_pm` / chờ CH→CM), Save vẫn gọi evaluation → toast **Task updated successfully** + lỗi **422**.

**Project Tasks — Evaluate disabled + tooltip:** Role có quyền Evaluate vẫn thấy icon ★ khi chưa chấm được; icon **disabled** kèm tooltip ngắn giải thích (vd. PM chờ CH giao CM; CH chờ chia task con; CM chấm trên task nhỏ).

## 2026-11-25

**Tracker — modal Thêm / Sửa Sales:** Title chỉ còn **Thêm Sales** / **Sửa Sales** (bỏ dấu — + tên project trên title); tên project hiện riêng dưới title. Bỏ dòng gợi ý «Tên người Sales phụ trách project (text tự do)». Chi tiết: [Thông tin Sale, PM, CM](/tracker/team#2-thêm--sửa--xóa-sales).

**Project Tasks — Creative Head thấy CM, không thấy Staff execution:** Trên `/tasks/project`, role **Creative Head** vẫn chỉ list task phòng **Creative** (`creative` / `creative_*`). Cột **Staff Name** / Assignee: chờ nhận (`awaiting_ch`) → tên phòng; sau khi CH giao CM (`awaiting_cm` / `split`…) → **tên Creative Manager** — không còn lộ tên Staff sau khi CM chia (tránh nhầm với task phòng khác). Chi tiết: [Assignee & Assigned by](/tasks/assignee-display) · [Task trên project / Tracker](/project-task-views).

**Projects — bỏ Tổng số lượng trên chi tiết project:** Trang project detail không còn block **Tổng số lượng** trên summary và dòng **Tổng số lượng** cuối bảng task (mọi role). Vẫn giữ Tasks, qty theo loại (Slides / DA / …) và % Hoàn thành.

**Projects — Evaluate project (Head):** Modal **Evaluate project** với role **Department Head** không còn ô **% Hoàn thành** — chỉ **Đánh giá** + **Ghi chú**; Save không ghi đè %. **Admin** vẫn thấy và chỉnh được %. Chi tiết: [PM chỉnh sửa project](/projects/pm-edit#5-evaluate-project-head--admin).

**Creative — gỡ read-path giao nguyên (sau wipe prod):** Badge/filter **Giao nguyên**, dual-eval trên parent `assigned_staff`, và `isCreativeWholeAssigned` đã gỡ. **CH** chỉ đánh giá **gói CM** trên task cha đã chia; **CM** chỉ đánh giá Staff trên task nhỏ. Admin Evaluate trên split parent không còn lớp Staff.

## 2026-11-24

**Creative Queue — bỏ giao nguyên; chỉ chia task con:** Form **Giao Staff** không còn toggle Giao nguyên / Chia nhỏ. CM luôn **chia task con** (tối thiểu **1** phần — 1 Staff nhận cả gói vẫn dùng 1 child). API `mode=whole` bị từ chối; dead write-path `assignCreativeManagerWhole` đã gỡ. **Creative Head** đánh giá **gói CM (handoff)** trên task cha đã chia. Chi tiết: [Luồng chia task con](/split-task) · [Đánh giá](/tasks/evaluation).

**Creative Queue (CH) — bỏ Deadline Creative khi giao CM:** Modal **Giao cho CM** / **Bổ sung brief & giao CM** không còn ô **Deadline Creative**. CH chỉ xem Deadline gốc; Deadline Creative do CM/Staff set ở bước sau. Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue).

**Projects — ẩn Level / Đánh giá với Nhân viên:** Role **Nhân viên** trên `/projects` không còn thấy cột **Level** và **Đánh giá**. Role khác giữ nguyên.

**Tạo task mới — urgency mặc định Low priority:** Form **Tạo task mới** (Project Tasks) chọn sẵn urgency **Low priority** (green) thay vì Auto.

**Projects — Head khóa sau Hoàn thành; PM đổi status cần lý do:** Sau khi project **Hoàn thành** (hoặc **Hủy**), **Head** không edit được nữa. **PM** vẫn edit (field allowlist) và đổi status được — khi đổi status phải nhập **Lý do thay đổi** (bắt buộc, ghi audit). Admin vẫn break-glass. Chi tiết: [PM chỉnh sửa project](/projects/pm-edit).

**Giao Staff — hiện capacity trong picker:** Các form chọn Staff (**Tạo task mới**, **Edit task**, **Assign task**, và các drawer Creative) hiện **số task đang làm + % capacity + trạng thái** giống Creative Queue _Giao task cho Staff_. Capacity theo ngày deadline (hoặc hôm nay nếu chưa có).

**Creative Queue — sửa SL task con (mọi role trừ Nhân viên):** Trong drawer **Sửa / Đổi giao**, khi đã có task con: **Admin / PM / Head / CH / CM** đều sửa được SL các phần còn mở (finished/huỷ vẫn khóa). **Nhân viên** không sửa. SL tổng vẫn chỉ người tạo hoặc Admin. Chi tiết: [FAQ câu 7](/faq#7-sửa-lại-scope-các-task-nhỏ-được-không) · [Luồng chia task con](/split-task).

**Creative Queue (CM) — Creative deadline khi thêm task con:** Trong drawer **Sửa / Đổi giao**, form **Thêm task con** có ô **Creative deadline** (giống lúc chia nhỏ lần đầu; bỏ trống = dùng deadline task cha). Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue).

**Creative Queue (CM) — lý do đổi SL task con:** Trong drawer **Sửa / Đổi giao**, khi chỉnh SL một task con khác giá trị đang lưu → hiện ô **Lý do đổi SL** ngay dưới dòng đó (bắt buộc). Đưa SL về đúng giá trị cũ → ô lý do ẩn. Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue).

**Creative Queue (CM) — drawer Sửa/Đổi giao:** Mỗi **task con** hiện badge trạng thái hoàn thành (Chưa xác nhận / Đang làm / Hoàn thành…). Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue).

**Creative Queue (CM) — Giao Staff:** Thêm cột **TT hoàn thành** + **SL hoàn thành**; pills phân loại **Tổng · Cần giao · Đã giao · Hoàn thành** (bấm/bỏ bấm để lọc). Tab gồm cả task chờ giao Staff. Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue).

**Tracker — Sales qua modal + sort A→Z:** Thêm/sửa Sales trên hàng project mở **modal** (không còn input inline). Trong modal: nhập Sales name, **Xóa Sales**, và bật/tắt **Sắp xếp Tracker theo Sales** (A→Z, lưu trên trình duyệt; project chưa có Sales ở cuối). Chi tiết: [Thông tin Sale, PM, CM](/tracker/team#2-thêm--sửa--xóa-sales).

**Project Tasks — Creative Head chỉ thấy task Creative:** Role **Creative Head** trên `/tasks/project` (và list liên quan) chỉ còn task phòng **Creative** (`department = creative` / `creative_*`) — không còn thấy task Project Staff / phòng khác. Head / Admin vẫn org-wide; PM vẫn theo project của mình.

**Project Tasks — ẩn Assign staff với Creative Head:** Role **Creative Head** không còn nút **Assign staff** trên `/tasks/project` (giao Staff là PM / CM / Head / Admin). CH giao CM qua **Creative Queue**.

**Assignee / Assigned by (PM) — task Creative:** Role **PM** trên task phòng Creative: Assignee / Staff Name = **`Creative Department`** (không hiện QUÝ NGỌC / THANH VINH…); **Assigned by** = **PM project** (vd. Anh Kiệt) — kể cả đã giao Staff / đã chia nhỏ. Task Project Staff vẫn hiện tên người. Role khác vẫn thấy tên Staff + last handoff sau khi giao. Chi tiết: [Assignee & Assigned by](/tasks/assignee-display).

**Tracker — gộp ô task mọi role:** Mọi role xem ô timeline giống Admin — cùng ngày + cùng tên → một ô qty cộng (`39 Slides`). Chi tiết: [Khối lượng theo ngày](/tracker/workload).

**Evaluate — nhập SL đạt cho gói CM / CH:** Modal **Đánh giá gói CM** (Creative Head / Head) và **Đánh giá Creative Head** (PM) dùng cùng nghiệp vụ với đánh giá Staff: nhập số lượng đạt → tự tính % hoàn thành + tóm tắt `Đạt x / y · Còn z`. Chi tiết: [Đánh giá task](/tasks/evaluation).

**Task status — bổ sung Chưa xác nhận:** List / badge / filter dùng **6 nhóm** — **Chưa xác nhận · Đang làm · Cần đánh giá · Đã từ chối · Hủy · Hoàn thành**. `not_updated` = Chưa xác nhận; Staff **Confirm** hoặc chọn **Đang làm** → `confirmed`. Picker: Chưa xác nhận · Đang làm · Hủy · Hoàn thành (Staff không thấy Hủy — từ chối qua CTA). Tracker legend task: **Chưa xác nhận · Đang làm · Hoàn thành**. Chi tiết: [Trạng thái Task](/tasks/status#0-trạng-thái-hiển-thị-list-vs-modal).

**Tracker — ô task theo Deadline Creative:** Có `creativeDeadline` → đặt ô trên ngày đó (không theo ngày task / Deadline PM). Chi tiết: [Khối lượng theo ngày](/tracker/workload).

## 2026-11-23

**CH Evaluate:** Chỉ **giao nguyên** sau khi CM đã giao Staff (ghi **gói CM**, không ghi ô Staff). Chặn khi còn `awaiting_cm` hoặc task cha đã chia (handoff trên split hỏi lại sau). Chi tiết: [Đánh giá task](/tasks/evaluation).

**Creative Queue (CM) — Giao Staff:** Chỉ hiện **task cha**; ẩn dòng **Task nhỏ**. Chi tiết: [Creative Manager: Creative queue](/create-task#creative-manager-creative-queue) · [Luồng chia task con](/split-task#4-vào-đâu-để-chia).

**List badge đánh giá:** Đổi **Đã đánh giá / CH đã đánh giá** → **Đã ĐG CH · Đã ĐG gói CM · Đã ĐG Staff**; tooltip = nhãn tab Evaluation. Chi tiết: [Đánh giá task](/tasks/evaluation#badge-trên-list-project-tasks).

**Project Tasks (Employee) — Assigned by:** List Staff đổi cột **PM Name** → **Assigned by** (người giao trực tiếp; chỉ tên clickable). Role khác giữ PM Name. Chi tiết: [Assignee & Assigned by](/tasks/assignee-display#3-list-project-tasks--role-employee).

**Đánh giá task — nhãn + Details:** Tab Evaluation / modal dùng **`Đánh giá [đối tượng] (bởi [người chấm])`**. Bỏ alert «Note from PM» trên Details. Chi tiết: [Đánh giá task](/tasks/evaluation).

**Task status — tách Đã từ chối / Hủy:** (đã bổ sung **Chưa xác nhận** ngày 24/11 — xem mục trên). Lúc này list dùng 5 nhóm (**Đang làm · Cần đánh giá · Đã từ chối · Hủy · Hoàn thành**); `not_updated` tạm gộp vào Đang làm. Chi tiết: [Trạng thái Task](/tasks/status#0-trạng-thái-hiển-thị-list-vs-modal).

**Creative Queue — ẩn với PM:** Role **PM** không còn thấy menu / trang **Creative Queue** (chỉ CH, CM, Admin). PM theo dõi Creative qua Project Tasks / chi tiết task. Chi tiết: [Tạo task — Ai thấy Creative Queue](/create-task#ai-thấy-creative-queue).

**Assignee / Assigned by (chi tiết Task):** (đã bổ sung rule PM ngày 24/11 — xem mục trên). Lúc này: handoff khác phòng → Assignee = **tên phòng ban**, Assigned by = **PM**; trong phòng / đã giao Staff → Assignee = **tên staff**, Assigned by = người giao gần nhất. Chi tiết: [Assignee & Assigned by](/tasks/assignee-display).

**Task status:** Task đã giao Staff → **chỉ assignee** đổi trạng thái; **PM chỉ xem**. Chi tiết: [Trạng thái Task](/tasks/status).

**Client Note (Knowledge):** Thêm / sửa ghi chú client = **PM, CM, CH, Head** (+ Admin). **Xem** = mọi role mở được client / project. Chi tiết: [Ghi chú client](/clients/knowledge).

**Projects — quyền PM Edit:** PM **không** chỉnh độ khó (Volume / Nature / Time → Level). PM được sửa: ngày kết thúc, planned slides, status, mốc bàn giao, note. Chi tiết: [PM chỉnh sửa project](/projects/pm-edit).

---

## 2026-11-21

**Project Tasks:** PM chỉ thấy task thuộc project mình là PM hoặc handover PM (khớp trang Projects). Head / Admin org-wide; Creative Head chỉ task phòng Creative (xem mục 2026-11-24).
