---
sidebar_position: 1
sidebar_label: PM chỉnh sửa project
slug: /projects/pm-edit
---

# PM chỉnh sửa thông tin project

Quyền **Edit Project** của role **PM** (permission `EDIT_TRACKER_PROJECT`): PM **không** chỉnh độ khó; chỉ một số field vận hành.

Head / Admin dùng `EDIT_PROJECT` — chỉnh đủ field registry (kể cả độ khó).

---

## 1. Độ khó (Level)

**Độ khó project** = **Level 1–5**, tính từ **Volume / Nature / Time** (trung bình làm tròn).

| Ai              | Volume / Nature / Time |      Level      |
| --------------- | :--------------------: | :-------------: |
| **Head, Admin** |           ✓            | Tự tính khi lưu |
| **PM**          |           ✗            |     Chỉ xem     |

Server **không** nhận Level do client gửi; luôn tính lại từ 3 tiêu chí. PM gửi Volume/Nature/Time khác → backend **giữ giá trị cũ**.

---

## 2. PM được sửa gì?

Trên form **Edit project** (Projects / Tracker):

| Field                                                                              | PM  | Ghi chú                                                     |
| ---------------------------------------------------------------------------------- | :-: | ----------------------------------------------------------- |
| **Ngày kết thúc** (`endDate`)                                                      |  ✓  | Ngày bắt đầu khóa với PM                                    |
| **Số lượng slide** (`plannedSlides`)                                               |  ✓  | Planned slides trên Tracker Total                           |
| **Status**                                                                         |  ✓  | Kể cả project **Hoàn thành / Hủy**; quy tắc lý do xem mục 3 |
| **Mốc bàn giao** (milestones)                                                      |  ✓  | Cùng quyền PM/Head/Admin trên Tracker                       |
| **Note**                                                                           |  ✓  |                                                             |
| Độ khó (Volume / Nature / Time)                                                    |  ✗  | Chỉ Head / Admin                                            |
| Tên, client, brief, người, Sales trên form, đánh giá chất lượng, urgency trên form |  ✗  | Registry / đánh giá: Head–Admin                             |

**Ngoài form Edit** (Tracker):

- Đổi **urgency** (chấm ưu tiên) — endpoint riêng.
- Sửa **Sales** trên Tracker qua modal (hover `+ Sales` / click `Sales: …`) — endpoint riêng; có tùy chọn sắp xếp hàng theo Sales.

Xem thêm: [FAQ — PM trên Tracker](/faq) · [Mốc giao](/milestone) · [Timeline](/tracker)

---

## 3. Thay đổi trạng thái project & lý do thay đổi

**Ai được đổi status** (không áp dụng cho project đã **Archived**):

| Role                   | Đổi status? | Ghi chú                                        |
| ---------------------- | :---------: | ---------------------------------------------- |
| **Admin**              |      ✓      | Mọi trạng thái (kể cả mở lại Hoàn thành / Hủy) |
| **PM**                 |      ✓      | Mọi trạng thái (kể cả mở lại Hoàn thành / Hủy) |
| **Head**               |      ✓      | Chỉ khi project chưa Hoàn thành / Hủy          |
| **CH / CM / Employee** |      ✗      | Chỉ xem                                        |

**Quy tắc nhập lý do thay đổi** (áp dụng cho **mọi role** đổi status, không riêng PM):

- **Bắt buộc nhập lý do:**
  1. Từ **bất kỳ trạng thái nào → `Cancelled` (Hủy)**.
  2. Từ **`Completed / Finished` (Hoàn thành) → `In progress` (Đang làm)**.
- **Không bắt buộc nhập lý do:** các chuyển đổi trạng thái còn lại (ví dụ `Not updated → In progress`, `In progress → Completed`, …) hoặc khi sửa thông tin khác mà không đổi trạng thái.

---

## 4. Test coverage

API **PM-54 / PM-55**, unit allowlist, e2e **PM-54** — xem `ps-webapp/docs/project-pm-edit-test-coverage.md`.

---

## 5. Tóm tắt

1. PM **không** sửa độ khó project.
2. PM sửa: **end date**, **planned slides**, **status**, **milestones**, **note**.
3. Project **Hoàn thành / Hủy**: **Head không** edit nữa; **PM** và **Admin** vẫn đổi status được.
4. **Mọi role** đổi status sang **Cancelled** hoặc mở lại từ **Finished → In progress** đều **bắt buộc nhập lý do**; các trường hợp còn lại không bắt buộc.
5. Head / Admin sửa full trên project đang mở (gồm Evaluation criteria → Level).

---

## 6. Evaluate project (Head / Admin)

Trên `/projects`, nút **Evaluate project** chỉ hiện với permission **`EVALUATE_PROJECT`** (mặc định: **Head**, **Admin** — **không** gồm PM). Modal đánh giá chất lượng project:

| Field              | Head | Admin | Ghi chú                                      |
| ------------------ | :--: | :---: | -------------------------------------------- |
| **% Hoàn thành**   |  ✗   |   ✓   | Override thủ công; Head Save không gửi field |
| **Đánh giá** (1–5) |  ✓   |   ✓   | Điểm chất lượng                              |
| **Ghi chú**        |  ✓   |   ✓   |                                              |
