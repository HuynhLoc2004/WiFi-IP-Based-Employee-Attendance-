---
title: "Product Brief: TrustAttendance MVP"
status: "draft"
created: "2026-07-05"
updated: "2026-07-05"
language: "vi"
---

# Product Brief: TrustAttendance MVP

Tên thay thế: **WiFi-IP Gate Attendance System**

## 1. Executive Summary & Core Value

### Executive Summary

**TrustAttendance MVP** là hệ thống điểm danh nội bộ xác thực bằng IP public của công ty, server time và cửa sổ thời gian được cấu hình sẵn. Sản phẩm giúp nhân viên có bằng chứng điểm danh rõ ràng, bất biến và có thể đối chiếu, đồng thời giúp HR/Admin vận hành chấm công mà không phải đóng vai "trọng tài" trong các tranh chấp về thời gian, địa điểm hoặc trạng thái điểm danh.

MVP tập trung vào logic nền tảng: nhân viên chỉ có thể tạo bản ghi điểm danh hợp lệ khi truy cập từ IP public nằm trong whitelist của công ty; hệ thống phân loại kết quả theo cửa sổ thời gian như `ON_TIME`, `LATE`, và `FAIL_TIME_WINDOW`; mọi kết quả được tạo theo server time, đi kèm immutable receipt 2 lớp và audit record không bị chỉnh sửa trực tiếp.

Giá trị cốt lõi của sản phẩm là biến điểm danh từ một quy trình dễ tranh cãi thành một bằng chứng hệ thống: có nguồn thời gian chuẩn, có điều kiện mạng rõ ràng, có receipt cho nhân viên, có audit trail cho HR/Admin/Compliance, và có tách biệt nghiêm ngặt giữa môi trường Test và Production để tránh sai lệch dữ liệu vận hành.

### Core Value

- **Giải tỏa lo lắng của nhân viên:** nhân viên nhận được receipt ngay sau khi điểm danh, biết trạng thái là `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW`.
- **Loại bỏ vai trò trọng tài của HR:** HR không tự quyết định lại giờ điểm danh; hệ thống dùng server time, IP whitelist và audit record làm nguồn sự thật.
- **Chống chỉnh sửa hồi tố:** bản ghi điểm danh và receipt được thiết kế immutable; mọi điều chỉnh phải là event bổ sung có lý do, actor và timestamp.
- **Kiểm soát điều kiện điểm danh:** chỉ cho phép ghi nhận hợp lệ khi request đến từ IP public công ty đã cấu hình.
- **Giảm rủi ro môi trường:** Test và Production tách biệt database, credentials, policy và loại dữ liệu để tránh lẫn bản ghi thật với bản ghi thử nghiệm.

## 2. Target Users & Core Use Cases

### Target Users

| Nhóm người dùng | Nhu cầu chính | Kết quả mong muốn |
| --- | --- | --- |
| Nhân viên | Điểm danh nhanh, biết kết quả ngay, có bằng chứng không bị sửa | Receipt rõ ràng với timestamp, IP validation result và trạng thái |
| HR/People Operations | Theo dõi điểm danh, xử lý ngoại lệ có căn cứ | Không phải phân xử thủ công khi có tranh chấp |
| Admin hệ thống | Cấu hình IP whitelist, cửa sổ thời gian, môi trường và policy | Hệ thống vận hành đúng rule, không lẫn Test/Production |
| Compliance/Internal Audit | Kiểm tra lịch sử điểm danh và integrity của record | Audit trail bất biến, truy xuất được nguồn gốc sự kiện |

### Core Use Cases

1. **Nhân viên điểm danh trong mạng công ty**
   - Nhân viên mở hệ thống điểm danh.
   - Backend kiểm tra IP public của request có nằm trong whitelist công ty hay không.
   - Backend lấy server time làm nguồn thời gian chuẩn.
   - Hệ thống phân loại kết quả theo policy: `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW`.
   - Hệ thống tạo immutable receipt 2 lớp và trả kết quả cho nhân viên.

2. **Nhân viên điểm danh ngoài IP hợp lệ**
   - Request đến từ IP không nằm trong whitelist.
   - Hệ thống từ chối hoặc ghi nhận trạng thái không hợp lệ theo policy.
   - Receipt/audit event ghi rõ lý do: IP không hợp lệ, không được xem là điểm danh hợp lệ.

3. **HR xem bảng điểm danh và xử lý ngoại lệ**
   - HR xem danh sách bản ghi theo ngày, nhân viên, phòng ban và trạng thái.
   - HR không chỉnh sửa trực tiếp record gốc.
   - Nếu cần điều chỉnh nghiệp vụ, HR tạo correction/override event có lý do và audit trail.

4. **Admin cấu hình policy điểm danh**
   - Admin quản lý IP whitelist của công ty.
   - Admin cấu hình cửa sổ thời gian `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.
   - Admin quản lý type policy và tách biệt Test/Production.

5. **Compliance kiểm tra bằng chứng**
   - Người có quyền xem receipt detail layer và audit record.
   - Hệ thống hiển thị actor, timestamp theo server time, IP validation result, attendance status và integrity metadata.

## 3. MVP Scope

### Must Have

- Giao diện hoặc API cho nhân viên thực hiện check-in điểm danh.
- Xác thực IP public của request bằng whitelist công ty.
- Cấu hình cửa sổ thời gian điểm danh:
  - `ON_TIME`: điểm danh trong khung giờ hợp lệ đúng giờ.
  - `LATE`: điểm danh sau khung đúng giờ nhưng vẫn trong khoảng cho phép.
  - `FAIL_TIME_WINDOW`: điểm danh ngoài khoảng được phép hoặc không đạt điều kiện thời gian.
- Server time là nguồn sự thật duy nhất để phân loại trạng thái điểm danh.
- Immutable attendance record cho mỗi lần submit điểm danh.
- Immutable receipt 2 lớp:
  - **Lớp 1 - Employee Receipt:** mã receipt, trạng thái, timestamp, thông tin xác nhận an toàn cho nhân viên.
  - **Lớp 2 - Protected Evidence:** IP public, policy matched, raw validation metadata, audit references, chỉ mở cho vai trò có quyền.
- Audit event cho các thao tác quan trọng: check-in, IP validation, receipt creation, policy decision, HR/Admin view, correction/override.
- Role-based access control tối thiểu cho Employee, HR, Admin và Compliance/Audit.
- Tách biệt database Test và Production.
- Type Policy để ngăn dữ liệu test đi vào production và ngăn production chạy bằng mock/test policy.
- Production phải fail closed nếu thiếu IP whitelist, production database URL hoặc audit persistence.

### Should Have

- Dashboard HR/Admin theo ngày, nhân viên, phòng ban, trạng thái và nguồn validation.
- Export báo cáo điểm danh có kiểm soát quyền.
- Hash/checksum hoặc event-chain reference cho receipt và audit record.
- Cảnh báo khi có request điểm danh từ IP không hợp lệ hoặc pattern bất thường.
- Cấu hình grace period cho `LATE` theo phòng ban hoặc policy công ty.

### Could Have

- Notification cho nhân viên khi check-in thành công/thất bại.
- Notification cho HR khi có nhiều bản ghi `FAIL_TIME_WINDOW` hoặc IP không hợp lệ.
- Cấu hình nhiều site/văn phòng với nhiều IP whitelist khác nhau.
- Self-service receipt lookup cho nhân viên.
- Import danh sách nhân viên/phòng ban từ hệ thống HR hiện có.

### Won't Have

- Không hỗ trợ GPS/mobile location trong MVP nếu IP public whitelist đã là cơ chế xác thực chính.
- Không dùng client time để quyết định `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW`.
- Không cho phép HR/Admin sửa trực tiếp attendance record gốc.
- Không dùng chung database giữa Test và Production.
- Không cho phép Test ghi vào Production hoặc Production đọc mock/test data.
- Không hỗ trợ tính lương/phạt tự động trong MVP.
- Không dùng email/chat message làm nguồn sự thật thay cho receipt và audit record.

## 4. Technical & Business Constraints

### IP Whitelist

Production chỉ công nhận điểm danh khi request đến từ IP public nằm trong whitelist công ty. Whitelist phải được quản lý bởi Admin có quyền, có audit trail cho mọi thay đổi. Nếu công ty có nhiều văn phòng, policy cần hỗ trợ nhiều IP hoặc nhiều site profile.

### Server Time

Server time là nguồn sự thật duy nhất cho timestamp nghiệp vụ và phân loại trạng thái. Client time chỉ được lưu như metadata phụ nếu cần debug. Mọi quyết định `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW` phải dựa trên thời gian do backend tạo.

### Attendance Time Policy

Hệ thống cần lưu policy cấu hình rõ ràng cho từng ngày làm việc hoặc rule mặc định:

- Start/end của cửa sổ `ON_TIME`.
- Start/end của cửa sổ `LATE`.
- Điều kiện rơi vào `FAIL_TIME_WINDOW`.
- Timezone chuẩn của công ty.
- Hiệu lực policy theo ngày hoặc version.

Policy thay đổi phải tạo audit event, không làm thay đổi cách phân loại các record đã được tạo trước đó.

### Immutable Audit Records

Attendance record và audit record không được overwrite. Mọi thay đổi sau khi tạo record gốc phải là event bổ sung: correction, override, note hoặc policy exception. Event bổ sung cần có actor, lý do, server timestamp và reference tới record gốc.

### Receipt 2 Lớp

Receipt phải vừa giúp nhân viên có bằng chứng, vừa không làm lộ metadata nhạy cảm không cần thiết:

- **Employee Receipt:** receipt ID, employee identifier tối thiểu, ngày giờ server, trạng thái điểm danh, thông báo kết quả.
- **Protected Evidence:** IP public, whitelist matched, policy version, validation metadata, audit event ID, integrity/hash metadata nếu có.

Thiết kế này giúp nhân viên yên tâm có bằng chứng, trong khi HR/Admin/Compliance vẫn có lớp dữ liệu đủ sâu để kiểm tra khi có tranh chấp.

### Business Constraints

- Receipt xác nhận kết quả hệ thống tại thời điểm check-in, không phải cam kết về lương/phạt cuối kỳ.
- HR có thể xử lý ngoại lệ nhưng không được thay đổi nguồn sự thật gốc.
- Quy trình phải dễ hiểu với nhân viên: thành công, trễ, hoặc thất bại vì ngoài cửa sổ/IP không hợp lệ.
- Hệ thống phải ưu tiên tính minh bạch và khả năng kiểm chứng hơn thao tác chỉnh sửa thủ công.

## 5. Test vs Production Isolation Strategy

### Nguyên Tắc Tổng

Test và Production phải được tách biệt hoàn toàn ở database, credentials, environment variables, audit store, policy runtime, seed data, webhook endpoint và storage. Mục tiêu là không bao giờ để dữ liệu điểm danh thử nghiệm ảnh hưởng đến dữ liệu điểm danh thật, và không để dữ liệu thật bị dùng sai trong môi trường test.

### Database Isolation

- Test và Production dùng database riêng.
- Connection string, credentials và migration target tách biệt.
- Production database không được dùng cho test automation.
- Production dump không được đưa vào test nếu chưa sanitize/anonymize.
- Migration phải chạy qua pipeline có kiểm soát và log rõ môi trường đích.

### Type Policy

Type Policy cần phân biệt dữ liệu và hành vi theo môi trường:

- `TestAttendanceRecord` không được ghi vào Production.
- `ProductionAttendanceRecord` không được import vào Test nếu chưa sanitize.
- `MockReceipt`, `MockEmployee`, `MockAuditEvent`, `MockIpPolicy` chỉ hợp lệ trong Test/Staging.
- Production build không được bật mock adapters, debug bypass, seed scripts hoặc fake server time.
- Policy version phải ghi rõ environment để tránh dùng nhầm Test policy trong Production.

### Deployment & Runtime Guardrails

- Production config phải fail closed nếu thiếu IP whitelist, production database URL hoặc audit persistence.
- Production không cho phép chạy nếu `ENVIRONMENT` không khớp với database/policy type.
- Test UI/logs phải hiển thị rõ đang là môi trường Test.
- Audit store của Production độc lập với audit store của Test.
- CI/CD cần kiểm tra biến môi trường bắt buộc trước deploy.

## Open Questions

1. MVP chỉ hỗ trợ check-in đầu ngày, hay bao gồm cả check-out/cuối ngày?
2. TrustAttendance MVP triển khai cho một công ty duy nhất hay cần chuẩn bị multi-company/multi-tenant ngay từ đầu?
3. Có cần hỗ trợ nhiều văn phòng với nhiều IP whitelist và timezone khác nhau trong MVP không?
4. HR override/correction có được phép thay đổi trạng thái tính công cuối cùng không, hay chỉ được ghi chú ngoại lệ?

