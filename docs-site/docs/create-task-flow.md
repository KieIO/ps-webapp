---
sidebar_position: 1
sidebar_label: Tạo task
slug: /create-task
---

# Tạo task mới (PM)

Hướng dẫn này mô tả cách **PM tạo task mới** trên Pokeslide: nhập thông tin brief, phân loại độ khó và chọn hướng giao việc (Phòng Project hoặc Phòng Creative).

---

## 1. Sơ đồ tổng quan

```text
                    PM tạo task
                         │
           ┌─────────────┴─────────────┐
           │                           │
    Project Task                 Creative Task
    (PM viết brief + Level)      (chưa có brief)
           │                           │
     ┌─────┴─────┐                     │
     │           │                     │
 Phòng      Phòng Creative              │
 Project    (kèm brief)                 │
     │           │                     │
     │           └──────────┬──────────┘
     │                      │
     ▼                      ▼
 Project Staff         Creative Head
 (confirm)             (brief/Level nếu cần)
     │                      │
     ▼                      ▼
   Làm việc            Creative Manager
     │                 (giao / chia nhỏ)
     ▼                      │
 Đánh giá                   ▼
 (PM / quản lý)       Creative Staff
                            │
                            ▼
                      Đánh giá
                      (CH / CM / PM…)
```

---

## 2. Ví dụ

PM tạo task thiết kế slide Q3, chuyển sang Creative. Creative Head giao CM, CM chia thành 3 phần cho 3 designer.

---

## 3. Ai được tạo task?

Chỉ **Project Manager (PM)** và **Admin** có quyền tạo task.

| Vai trò                                      | Tạo task? |
| -------------------------------------------- | --------- |
| PM / Admin                                   | Có        |
| Head, Creative Head, Creative Manager, Staff | Không     |

Mọi task trong hệ thống đều **bắt đầu từ PM**, kể cả task sau này do Creative xử lý.

---

## 4. Vào đâu để tạo task?

| Chỗ                                 | Cách tạo                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------- |
| **Task management → Project Tasks** | Bấm **Tạo task** → drawer **Tạo task mới**                                        |
| **Chi tiết dự án** → tab Tasks      | Bấm **Tạo task** (project đã chọn sẵn; project đã archive thì không tạo)          |
| **Overtime** → gắn task OT          | Có thể **Tạo task mới** rồi gắn vào request (form riêng, khóa project / Staff OT) |

Hệ thống mở drawer **“Tạo task mới”** bên phải màn hình (luồng chính bên dưới).

---

## 5. Chọn loại task (bước đầu)

PM chọn một trong hai loại:

### A. Project Task

- PM **viết brief** và **phân loại độ khó (Level 1 đến 5)**.
- Sau đó chọn giao cho **Phòng Project** hoặc **chuyển sang Phòng Creative**.

### B. Creative Task

- PM **không cần viết brief** lúc tạo.
- Task chuyển thẳng cho **Creative Head (CH)**.
- CH sẽ bổ sung brief, phân loại Level và giao **Creative Manager (CM)**.

---

## 6. Luồng chi tiết

### 6.1. Project Task: 3 bước

#### Bước 1: Brief

PM nhập:

| Trường           | Mô tả                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên dự án        | Chọn project có sẵn; hoặc (Admin/Head) **Add "…"** mở Create project rồi gắn lại. Free-text không tạo project mới — chỉ label, không link xanh |
| PM               | Người quản lý dự án                                                                                                                            |
| Tên task         | Chọn từ danh mục task (catalog)                                                                                                                |
| Số lượng         | Số slide / đơn vị công việc                                                                                                                    |
| Deadline         | Ngày và giờ hoàn thành; project trong catalog → chỉ chọn trong `startDate`–`endDate`                                                           |
| Urgency          | Mức ưu tiên — mặc định **Low priority**; có thể đổi sang Auto theo deadline hoặc mức khác                                                      |
| Brief            | Mô tả công việc, yêu cầu kỹ thuật                                                                                                              |
| Phân loại độ khó | 3 tiêu chí, mỗi tiêu chí chọn mức 1 đến 5                                                                                                      |

**3 tiêu chí phân loại:**

1. **Tư duy thiết kế**
2. **Kỹ thuật**
3. **Xử lý nội dung**

Hệ thống tự tính **Level task (1 đến 5)** từ trung bình 3 tiêu chí (làm tròn).

#### Bước 2: Hướng giao

PM chọn một trong hai hướng:

**Hướng 1: Phòng Project**

- Giao trực tiếp cho **Project Staff**.
- Chọn người nhận (có hiển thị trạng thái workload).
- Brief và Level đã nhập ở bước 1 đi kèm task.
- Staff được nhắc **confirm** sau khi nhận (UI hiện thông báo khung thời gian 15 phút; chưa có timer tự khóa).

**Hướng 2: Phòng Creative**

- Chuyển task sang Creative **kèm brief đã viết**.
- **Không** chọn Staff lúc này.
- Mọi **Creative Head** nhận thông báo.
- CH vào **Creative queue** để giao CM (không cần viết lại brief).
- Ai giao CM trước sẽ khóa task cho CM đó.

#### Bước 3: Xác nhận

PM xem lại tóm tắt: loại task, dự án, PM, tên task, brief, Level, số lượng, deadline, hướng giao.

- Giao Project Staff → bấm **“Giao task”**
- Chuyển Creative → bấm **“Gửi Creative”**

---

### 6.2. Creative Task: 3 bước trên UI

UI drawer hiện **3 bước**: **Tạo task** → **Xác nhận** → **Hoàn tất**.

#### Bước 1: Tạo task

PM nhập:

- Tên dự án, PM, tên task (catalog)
- Deadline, Urgency

**Không** nhập brief, **không** nhập số lượng và **không** phân loại Level.

#### Bước 2: Xác nhận

Hệ thống nhắc: chưa cần brief; CH sẽ bổ sung brief, phân loại Level và giao CM. Mọi CH nhận thông báo.

#### Bước 3: Hoàn tất

PM xem lại tóm tắt và bấm **“Gửi Creative”**.

Task vào hàng chờ Creative; CH nhận thông báo và xử lý tiếp.

---

## 7. Sau khi PM tạo xong: ai làm gì?

### Trường hợp giao Project Staff

```text
PM tạo task → Project Staff nhận → Confirm → Làm việc → Hoàn thành → Đánh giá (PM / quản lý)
```

### Trường hợp chuyển Creative (từ Project Task hoặc Creative Task)

**Nếu PM đã viết brief (Project Task chuyển Creative):**

```text
PM → Creative Head (brief sẵn) → giao CM → CM giao Staff → Staff làm → Đánh giá
```

**Nếu PM chưa viết brief (Creative Task):**

```text
PM → Creative Head (bổ sung brief + Level) → giao CM → CM giao Staff → Staff làm → Đánh giá
```

### Creative Head: Creative queue

- Vào **Task management → Creative queue**
- Task thiếu brief: **“Bổ sung brief & giao CM”** (nút lưu: **“Lưu & giao CM”**)
- Task đủ brief: **“Giao cho CM”**
- **Chỉ khi task thiếu brief**, CH được chỉnh **urgency** (CH **không** set Deadline Creative khi giao CM — CM/Staff set sau)
- Có thể thêm ghi chú cho CM

### Creative Manager: Creative queue

- Nhận task từ CH (tab **Nhận từ CH / PM**)
- Tab **Giao Staff**: chờ giao + đã giao Staff — chỉ hiện **task cha**; cột **TT hoàn thành** / **SL hoàn thành**; pills **Tổng · Cần giao · Đã giao · Hoàn thành** (bấm để lọc); **không** hiện từng task nhỏ trên list
- Drawer **Sửa / Đổi giao**: nếu đã chia nhỏ, mỗi task con hiện badge trạng thái hoàn thành (Chưa xác nhận / Đang làm / Hoàn thành…); đổi SL task con → ô **Lý do đổi SL** ngay dưới dòng đó (bắt buộc; ẩn khi SL về đúng giá trị cũ); **Thêm task con** có ô **Creative deadline** (bỏ trống = dùng deadline task cha)
- **Chia task con** (ít nhất 1 phần; 1 Staff nhận cả gói → 1 child) rồi giao Staff
- Status **task cha** (kể cả đã chia): CM phụ trách dùng **Cập nhật trạng thái** — xem [Trạng thái Task](/tasks/status)
- **Không** phân loại lại Level (chỉ Admin / CH được đổi Level, và trước khi Staff confirm)

Chi tiết điều kiện, mã `…-S1`, đánh giá và rule: xem [Luồng chia task con](/split-task).

### Ai thấy Creative Queue

| Role                                         | Creative Queue                                                                                                                                                                                        |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Creative Head / Creative Manager / Admin** | Có — menu **Task management → Creative Queue**                                                                                                                                                        |
| **PM**                                       | **Không** — menu ẩn; vào URL trực tiếp cũng bị chặn. Theo dõi task Creative qua **Project Tasks** / **chi tiết task**. Khi CH từ chối, PM **Đưa lại CH** trên chi tiết task (không cần vào hàng chờ). |

**Chỉ Creative Head** nhận task từ hàng chờ CH rồi giao CM. **Admin** làm được cùng bước giao CM này. Sau khi đã giao, đổi CM vẫn là Creative Head hoặc Admin, khi task còn chờ CM.

Sau khi task đã **chia nhỏ**, **CM** hoặc **Admin** có thể **Thêm task con** trên form sửa (kể cả task **QA** để Staff kiểm lại phần của người khác). **PM không** thêm task con ở bước này. Chi tiết: [Luồng chia task con](/split-task#task-con-qa).

Người tạo task hoặc **Admin** có thể sửa **SL tổng** trên form **Sửa / Đổi giao** (kể cả khi task còn chờ CM giao Staff). **Đổi SL từng phần** (task con còn mở): mọi role trừ **Nhân viên** — nhập **Lý do đổi SL** ngay dưới ô SL đó. Đổi SL tổng, thêm task con, hoặc đổi Staff / CM → điền **Lý do thay đổi** ở cuối form. Chi tiết: [FAQ câu 6–7](/faq) và [Luồng chia task con — quy tắc](/split-task).

### Đánh giá sau khi hoàn thành

Người có quyền đánh giá task gồm **PM, Creative Head, Creative Manager, Head, Admin** — không chỉ riêng CH.

Nhãn tab Evaluation / modal Evaluate: [Đánh giá task](/tasks/evaluation) (`Đánh giá … (bởi …)`).

---

## 8. So sánh nhanh hai loại task

|                                       | Project Task                | Creative Task       |
| ------------------------------------- | --------------------------- | ------------------- |
| PM viết brief?                        | Có                          | Không               |
| PM phân loại Level?                   | Có                          | Không               |
| PM nhập số lượng?                     | Có                          | Không               |
| Hướng giao sau khi tạo                | Project Staff hoặc Creative | Luôn sang Creative  |
| CH cần viết brief?                    | Không (nếu PM đã viết)      | Có                  |
| CH phân loại Level?                   | Không (PM đã phân loại)     | Có                  |
| CH chỉnh urgency khi giao CM?         | Không (brief đã sẵn)        | Có (vì thiếu brief) |
| CH set Deadline Creative khi giao CM? | Không                       | Không               |
| CM có thể chia task nhỏ?              | Có                          | Có                  |

---

## 9. Quy tắc hệ thống cần biết

### Khi giao người nhận

- **Không** chọn Staff **đang nghỉ phép** (On leave / Off)
- Staff **Overloaded** (capacity ≥ **80%**) vẫn chọn được — chỉ là nhãn cảnh báo workload
- Dropdown chọn Staff hiện **số task đang làm + % capacity + trạng thái** (giống Creative Queue _Giao task cho Staff_) — áp dụng **Tạo task mới**, Edit / Assign task, và drawer Creative; capacity theo ngày deadline (hoặc hôm nay)

### Thông báo

- Giao Project Staff → Staff nhận thông báo
- Chuyển Creative → **tất cả Creative Head** nhận thông báo
- CH giao CM → CM nhận thông báo

### Xác nhận / trạng thái task

- Sau khi được giao: **Staff assignee** cập nhật phần mình; **CM phụ trách** đổi được status task Creative / task cha; **Cancelled** chỉ **Admin** mở lại. **PM chỉ xem** (trừ khi là assignee) — [Trạng thái Task](/tasks/status)
- UI nhắc khung 15 phút; hiện chưa có timer tự động khóa task
- Task còn **chưa xác nhận (`not_updated`)** xuất hiện trên hàng chờ hành động của quản lý (Home); quản lý có thể **remind** thủ công
- Chưa có cảnh báo tự động riêng theo đúng mốc 15 phút cho PM/CM

### Đóng form giữa chừng

- Nếu đã nhập dữ liệu mà đóng drawer, hệ thống hỏi xác nhận hủy. Dữ liệu chưa lưu sẽ mất.

### Sửa task đã Hoàn thành hoặc Hủy

PM, Head, Creative Head, Creative Manager và người tạo task mở form sửa ở chế độ chỉ xem. Drawer hiện **“Task đã Hoàn thành — không thể chỉnh sửa.”** (hoặc câu tương ứng khi task đã Hủy).

**Admin** vẫn sửa được task đã Hoàn thành hoặc Hủy: số lượng, brief, yêu cầu bổ sung, ghi chú, deadline, urgency, và Staff khi task đã giao Staff. Level vẫn khóa sau khi Hoàn thành. Số lượng từng phần Finished / Cancelled trong task đã chia vẫn khóa.
