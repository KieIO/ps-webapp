---
sidebar_position: 2
sidebar_label: Trạng thái Task
slug: /tasks/status
---

# Trạng thái Task (staff confirmation)

Ai được **cập nhật trạng thái** task trên Pokeslide. API vẫn dùng `staffConfirmation` (`not_updated` / `confirmed` / `finished` / `decline` / `cancelled`); UI gộp thành các nhóm ở mục 0.

Liên quan: [Tạo task](/create-task) · [Revision](/revision) · [OT — làm việc](/ot/work)

---

## 0. Trạng thái hiển thị (list vs modal)

**Thanh tổng hợp list** (+ badge) — 6 nhóm:

| Nhóm UI           | API / điều kiện                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------ |
| **Chưa xác nhận** | `not_updated` — task mới / chờ Staff Confirm                                               |
| **Đang làm**      | `confirmed` — Staff đã xác nhận nhận việc                                                  |
| **Cần đánh giá**  | `finished` **chưa** đánh giá Staff/CM — **chỉ đếm / badge / filter**, không có trong modal |
| **Đã từ chối**    | `decline`                                                                                  |
| **Hủy**           | `cancelled`                                                                                |
| **Hoàn thành**    | `finished` **đã** đánh giá                                                                 |

**Modal / panel chọn status** (Update status, Edit, chips chi tiết) — **4 option**:

| Option            | Khi Save                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------- |
| **Chưa xác nhận** | Ghi `not_updated`                                                                           |
| **Đang làm**      | Ghi `confirmed` (Staff Confirm / chọn Đang làm = đã xác nhận)                               |
| **Hủy**           | Ghi `cancelled` (Staff **không** thấy option này — từ chối qua CTA **Từ chối** → `decline`) |
| **Hoàn thành**    | Ghi `finished` (chưa Evaluate vẫn vào nhóm đếm «Cần đánh giá» trên list)                    |

Filter **Trạng thái** trên Project Tasks / Creative Queue (CM execution) dùng **cùng 6 nhóm** (client-side; không gửi `statusBucket` lên API).

**Tracker** (legend task): **Chưa xác nhận** / **Đang làm** / **Hoàn thành** — `not_updated` ≠ `confirmed`. Task `decline` / `cancelled` **không** hiện trên timeline. Tracker không tách «Cần đánh giá» (mọi `finished` = Hoàn thành trên bar). Legend **project** vẫn có «Chưa cập nhật» theo `project.status`.

---

## 1. Quy tắc chính

| Tình huống            | Ai đổi status?                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| **Đã giao Staff**     | **Assignee**; **CM phụ trách** task Creative (`awaiting_cm` / `assigned_staff` / **đã chia**); **Admin** |
| **Chưa có assignee**  | Người mở được UI status (PM tạo / quản lý…)                                                              |
| **Cancelled (`Hủy`)** | Chỉ **Admin** đổi / mở lại status                                                                        |

- **PM / Head / CH** (không phải assignee): chỉ xem sau khi đã giao Staff.
- **CM** đúng `creativeManager`: CTA **Cập nhật trạng thái** trên task Creative của mình (kể cả **task cha đã chia**). Không sync tự động từ task con.
- **Admin**: break-glass mọi lúc; riêng task **Cancelled** chỉ Admin mở lại được.

---

## 2. UI

| Chỗ                                       | Hành vi                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| List / chi tiết → **Cập nhật trạng thái** | Assignee; **CM phụ trách**; Admin. PM không đổi khi đã giao Staff (trừ khi là assignee)     |
| Chi tiết → Confirm / Finish / Từ chối     | Staff assignee (và CTA Từ chối handoff CH/CM khi còn chờ nhận)                              |
| Edit task → field Status                  | Khóa với PM khi đã giao Staff; ghi chú chỉ assignee (hoặc CM/Admin theo mục 1) mới sửa được |

---

## 3. Test coverage

API **TASK-14 / TASK-14b**, unit `canChangeTaskStatus` + **6 nhóm UI** (`taskConfirmationSummary`) — xem `ps-webapp/docs/task-status-test-coverage.md`.

---

## 4. Tóm tắt

1. Đã giao Staff → assignee hoặc **CM phụ trách** (task Creative) hoặc Admin.
2. **Cancelled** → chỉ **Admin** mở lại.
3. PM / Head / CH không phải assignee → chỉ xem status trên task đã giao.
4. List: **Chưa xác nhận** / **Đang làm** / **Cần đánh giá** / **Đã từ chối** / **Hủy** / **Hoàn thành** (mục 0).
