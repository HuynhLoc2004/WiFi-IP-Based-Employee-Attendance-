---
title: "PRD: TrustAttendance MVP / WiFi-IP Gate Attendance System"
status: "final"
created: "2026-07-05"
updated: "2026-07-05"
language: "vi"
source: "_bmad-output/planning-artifacts/product-brief.md"
---

# PRD: TrustAttendance MVP / WiFi-IP Gate Attendance System

## 0. Mục đích tài liệu

Tài liệu PRD này mô tả yêu cầu sản phẩm cho **TrustAttendance MVP**, còn gọi là **WiFi-IP Gate Attendance System**. Đối tượng đọc gồm Product Manager, stakeholders nội bộ, HR/People Operations, Admin hệ thống, Compliance/Internal Audit, UX Designer, Architect và đội phát triển triển khai MVP.

PRD này biến product brief đã chốt thành yêu cầu sản phẩm có thể thiết kế, kiến trúc, chia epic/story và kiểm thử. Tài liệu tập trung vào hành vi sản phẩm, quyết định nghiệp vụ, dữ liệu cần lưu và các ràng buộc an toàn. Chi tiết triển khai kỹ thuật cụ thể như framework, database engine, cloud provider hoặc thư viện xác thực không được chốt trong PRD, trừ khi cần để bảo vệ yêu cầu nghiệp vụ.

## 1. Tổng quan & Mục tiêu sản phẩm

### 1.1 Tầm nhìn sản phẩm

TrustAttendance MVP là hệ thống điểm danh nội bộ dùng **IP public công ty**, **server time** và **chính sách cửa sổ giờ** làm cơ sở xác thực. Mục tiêu của sản phẩm là biến thao tác điểm danh thành một bằng chứng khách quan, có thể kiểm chứng, thay vì một quy trình dễ tranh cãi giữa nhân viên, HR và quản lý.

Sản phẩm không cố gắng giải quyết toàn bộ bài toán chấm công, tính lương, kỷ luật hoặc ngoại lệ nhân sự trong MVP. Thay vào đó, MVP tạo một lớp sự thật nền tảng: ai đã gửi check-in, request đến từ IP nào, vào thời điểm server nào, khớp policy nào, kết quả là `ON_TIME`, `LATE` hay `FAIL_TIME_WINDOW`, và receipt nào được tạo ra.

### 1.2 Nguồn sự thật khách quan

TrustAttendance MVP đặt **server-side CheckInPolicyEngine** làm nguồn quyết định duy nhất cho kết quả điểm danh. Engine này phải sử dụng:

- IP public của request do server nhận được.
- IP whitelist được Admin cấu hình cho công ty/môi trường.
- Server time tại thời điểm request được xử lý.
- Phiên bản Network/Time Policy đang có hiệu lực.
- Lịch sử attendance record để phát hiện duplicate trong cùng kỳ điểm danh.

Client time, text nhân viên nhập, ảnh chụp màn hình, tin nhắn chat hoặc xác nhận miệng không được dùng làm nguồn sự thật để phân loại trạng thái điểm danh.

### 1.3 Loại bỏ vai trò trọng tài của HR

HR không còn phải đóng vai "trọng tài" để quyết định thủ công một nhân viên có đi làm đúng giờ hay không khi có tranh chấp. HR sử dụng báo cáo, receipt và audit detail để đối chiếu sự kiện đã xảy ra theo rule hệ thống.

Trong MVP, HR có thể xem dữ liệu, tra cứu receipt, xuất báo cáo và ghi nhận ngoại lệ nếu được phân quyền. Tuy nhiên, HR không được chỉnh sửa trực tiếp attendance record gốc. Mọi correction/override nếu có sau này phải là event bổ sung có actor, lý do, timestamp và reference tới record gốc.

### 1.4 Mục tiêu MVP

- Cung cấp màn hình Employee Check-in đơn giản, minh bạch, phản hồi ngay.
- Cho phép Admin cấu hình Network/Time Policy đủ để kiểm soát IP whitelist và cửa sổ giờ.
- Cho phép HR xem báo cáo điểm danh, lọc dữ liệu vận hành và tra cứu `receiptCode`.
- Đưa toàn bộ quyết định điểm danh vào server-side CheckInPolicyEngine.
- Tạo receipt 2 lớp: lớp nhân viên nhìn thấy và lớp audit bảo vệ.
- Đảm bảo attendance record/receipt/audit event có tính immutable và append-only.
- Tách biệt rõ Test và Production để dữ liệu mô phỏng không làm sai lệch báo cáo thật.

### 1.5 Ranh giới MVP đã chốt

MVP này **chỉ hỗ trợ CHECK-IN đầu ngày**. Mục tiêu kiểm thử và học hỏi chính là xác thực triệt để logic IP mạng nội bộ, server time, cửa sổ giờ `ON_TIME`/`LATE`/`FAIL_TIME_WINDOW`, duplicate prevention, receipt và audit trail.

**CHECK-OUT cuối ngày không thuộc MVP này**. CHECK-OUT được đưa vào nhóm `Won't-this-time` để phát triển sau khi CHECK-IN đầu ngày chứng minh được tính đúng đắn, độ tin cậy và khả năng vận hành.

## 2. Người dùng mục tiêu

### 2.1 Nhóm người dùng

- **Employee**: nhân viên cần check-in nhanh, biết kết quả ngay và có receipt làm bằng chứng.
- **HR/People Operations**: người theo dõi điểm danh, xem báo cáo, xử lý ngoại lệ dựa trên dữ liệu khách quan.
- **Admin hệ thống**: người cấu hình IP whitelist, time policy, môi trường vận hành và quyền truy cập.
- **Compliance/Internal Audit**: người kiểm tra integrity, audit trail và bằng chứng khi có tranh chấp.

### 2.2 Jobs To Be Done

- Khi đến công ty, Employee muốn check-in trong vài giây và biết hệ thống ghi nhận kết quả nào.
- Khi bị tranh chấp giờ điểm danh, Employee muốn có receipt rõ ràng để chứng minh sự kiện hệ thống đã ghi nhận.
- Khi tổng hợp chấm công, HR muốn dựa vào dữ liệu nhất quán thay vì tự phân xử từng trường hợp.
- Khi vận hành hệ thống, Admin muốn thay đổi whitelist/time window mà mọi thay đổi đều có dấu vết audit.
- Khi kiểm toán nội bộ, Compliance muốn truy xuất được bản ghi gốc, receipt và metadata quyết định mà không nghi ngờ dữ liệu bị sửa.

### 2.3 Non-users trong MVP

- Bộ phận Payroll không phải người dùng chính của MVP; MVP chưa tự động tính lương, phạt hoặc thưởng.
- Quản lý trực tiếp không có workflow duyệt công riêng trong MVP, trừ khi được cấp vai trò HR/Admin.
- Nhân viên làm việc từ xa không thuộc phạm vi điểm danh hợp lệ nếu IP public không nằm trong whitelist công ty. [ASSUMPTION: MVP ưu tiên mô hình điểm danh tại mạng công ty, chưa hỗ trợ remote attendance hợp lệ.]

## 3. User Journeys chính

### UJ-1. Linh check-in buổi sáng tại văn phòng và nhận receipt ngay

Linh là nhân viên văn phòng, đã đăng nhập vào hệ thống bằng tài khoản công ty. Khi đến văn phòng, Linh mở màn hình Employee Check-in trên web hoặc mobile web. Màn hình hiển thị ngày làm việc, trạng thái chưa check-in và nút check-in.

Linh bấm check-in. Backend nhận request, lấy IP public, kiểm tra IP whitelist, lấy server time, chạy CheckInPolicyEngine và trả về kết quả. Nếu Linh nằm trong cửa sổ đúng giờ, hệ thống hiển thị `ON_TIME`, server timestamp và `receiptCode`. Linh có thể lưu hoặc copy receipt code để đối chiếu sau.

Kết thúc journey, Linh có bằng chứng điểm danh bất biến và không cần nhắn HR xác nhận riêng.

### UJ-2. Nam check-in muộn nhưng vẫn trong khoảng cho phép

Nam đến văn phòng sau giờ đúng giờ nhưng vẫn trong cửa sổ late. Nam bấm check-in từ mạng công ty. Hệ thống xác thực IP hợp lệ, dùng server time và phân loại kết quả là `LATE`.

Màn hình Employee Check-in không làm Nam mơ hồ rằng mình "thành công đúng giờ". Nó hiển thị rõ trạng thái `LATE`, timestamp server, thông điệp giải thích ngắn và `receiptCode`. HR Report sau đó cũng hiển thị Nam ở trạng thái `LATE` theo cùng record.

### UJ-3. An cố check-in ngoài mạng công ty

An mở hệ thống từ mạng ngoài văn phòng. Khi An bấm check-in, backend thấy IP public không thuộc whitelist Production. Hệ thống không ghi nhận attendance hợp lệ. Employee Check-in hiển thị trạng thái thất bại hoặc không hợp lệ theo policy, kèm thông điệp "IP hiện tại không nằm trong mạng được phép".

Audit detail vẫn ghi nhận attempt với lý do IP không hợp lệ nếu policy yêu cầu lưu attempt. HR có thể xem bằng chứng khi cần, nhưng report mặc định không tính attempt này là công hợp lệ.

### UJ-4. Admin cấu hình whitelist và cửa sổ giờ cho ngày làm việc

Admin mở màn hình Network/Time Policy. Admin thêm IP public công ty vào whitelist, cấu hình timezone, cửa sổ `ON_TIME`, cửa sổ `LATE` và rule `FAIL_TIME_WINDOW`. Trước khi lưu, hệ thống validate xung đột thời gian, thiếu whitelist hoặc policy không hợp lệ.

Khi Admin lưu policy, hệ thống tạo policy version mới và audit event. Các attendance record đã tạo trước đó không bị phân loại lại theo policy mới.

### UJ-5. HR xem report và tra cứu receiptCode khi có tranh chấp

HR mở HR Report, chọn ngày làm việc và phòng ban. Mặc định report chỉ hiển thị dữ liệu Production thật, loại trừ dữ liệu test/simulated. HR lọc theo trạng thái `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, nhân viên hoặc phòng ban.

Khi Employee cung cấp `receiptCode`, HR nhập vào ô tra cứu receipt. Hệ thống trả về employeeVisibleSummary và, nếu HR có quyền, auditDetail tương ứng. HR dùng dữ liệu này để đối chiếu sự kiện, không tự sửa record gốc.

## 4. Glossary

- **TrustAttendance MVP** — Hệ thống điểm danh nội bộ xác thực bằng IP public, server time và time policy.
- **WiFi-IP Gate Attendance System** — Tên thay thế của TrustAttendance MVP, nhấn mạnh cơ chế cổng điểm danh dựa trên mạng công ty.
- **Employee** — Nhân viên thực hiện check-in.
- **HR** — Người xem báo cáo và xử lý đối chiếu nghiệp vụ.
- **Admin** — Người cấu hình policy, whitelist, môi trường và quyền truy cập.
- **Compliance/Internal Audit** — Người kiểm tra bằng chứng, audit trail và integrity.
- **Check-in** — Hành động Employee gửi request điểm danh cho một kỳ điểm danh.
- **Attendance Record** — Bản ghi kết quả check-in do hệ thống tạo sau khi CheckInPolicyEngine xử lý.
- **Check-in Attempt** — Một lần Employee gửi request check-in, có thể thành công, late, fail vì time window hoặc fail vì IP không hợp lệ.
- **CheckInPolicyEngine** — Thành phần server-side quyết định kết quả check-in dựa trên IP public, whitelist, server time, policy version và duplicate rule.
- **IP Public** — Địa chỉ IP public mà backend nhận được từ request hoặc từ trusted network headers.
- **IP Whitelist** — Danh sách IP public được phép dùng để ghi nhận attendance hợp lệ.
- **Network/Time Policy** — Policy cấu hình IP whitelist, timezone, cửa sổ giờ, duplicate rule và hiệu lực policy.
- **Policy Version** — Phiên bản bất biến của Network/Time Policy tại thời điểm check-in.
- **Server Time** — Thời gian do backend xác lập, là nguồn sự thật duy nhất cho phân loại trạng thái.
- **ON_TIME** — Trạng thái check-in hợp lệ trong cửa sổ đúng giờ.
- **LATE** — Trạng thái check-in hợp lệ về IP nhưng sau cửa sổ đúng giờ và vẫn trong khoảng late cho phép.
- **FAIL_TIME_WINDOW** — Trạng thái check-in không đạt điều kiện thời gian vì nằm ngoài các cửa sổ hợp lệ.
- **Duplicate Check-in** — Attempt lặp lại của cùng Employee trong cùng kỳ điểm danh khi đã có record được tạo trước đó.
- **receiptCode** — Mã tra cứu receipt duy nhất, an toàn để Employee cung cấp cho HR khi cần đối chiếu.
- **Receipt** — Bằng chứng hệ thống tạo sau check-in, gồm employeeVisibleSummary và auditDetail.
- **employeeVisibleSummary** — Lớp dữ liệu receipt Employee được phép xem.
- **auditDetail** — Lớp dữ liệu receipt có metadata nhạy cảm, chỉ vai trò được cấp quyền mới xem được.
- **Immutable** — Không cho phép chỉnh sửa trực tiếp bản ghi đã tạo.
- **Append-only** — Mọi thay đổi/correction sau tạo mới đều được thêm như event mới, không overwrite event cũ.
- **simulated** — Thuộc tính đánh dấu dữ liệu mô phỏng/test để report Production mặc định loại trừ.
- **Production Data** — Dữ liệu vận hành thật, dùng cho báo cáo HR chính thức.
- **Test Data** — Dữ liệu mô phỏng hoặc kiểm thử, không được ảnh hưởng đến Production Data.

## 5. Đặc tả tính năng chi tiết

### 5.1 Employee Check-in

**Mục tiêu:** Employee có thể check-in nhanh, nhận kết quả rõ ràng và nhận receipt làm bằng chứng. Màn hình phải giảm lo lắng cho Employee bằng cách cho biết hệ thống đã ghi nhận gì, theo server time nào, với receipt code nào.

**Trạng thái màn hình cần hỗ trợ:**

- Chưa check-in trong kỳ hiện tại.
- Đang gửi check-in.
- Check-in thành công `ON_TIME`.
- Check-in thành công nhưng trạng thái `LATE`.
- Check-in thất bại vì `FAIL_TIME_WINDOW`.
- Check-in thất bại vì IP không nằm trong whitelist.
- Check-in bị chặn vì duplicate.
- Lỗi hệ thống tạm thời, không xác nhận attendance nếu chưa có receipt.

#### FR-1: Hiển thị ngữ cảnh check-in hiện tại

Employee có thể xem ngày làm việc, kỳ điểm danh, trạng thái hiện tại và CTA check-in nếu chưa có record hợp lệ trong kỳ.

**Consequences testable:**

- Màn hình hiển thị server date hoặc business date do backend trả về, không tự suy luận bằng client time.
- Nếu Employee đã có attendance record trong kỳ, màn hình hiển thị trạng thái đã ghi nhận và receiptCode thay vì CTA tạo record mới.
- Nếu backend không xác định được policy hiện hành, màn hình không được hiển thị kết quả giả định.

#### FR-2: Gửi check-in qua backend

Employee có thể bấm check-in để gửi request tới backend. Request không được chứa timestamp quyết định nghiệp vụ từ client.

**Consequences testable:**

- Request chứa employee identity/session token và metadata client không nhạy cảm nếu cần debug.
- Backend tự lấy IP public và server time.
- Client không được tự quyết định `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW`.

#### FR-3: Hiển thị kết quả `ON_TIME`

Nếu CheckInPolicyEngine trả về `ON_TIME`, Employee Check-in hiển thị trạng thái thành công, server timestamp, business date, receiptCode và thông điệp xác nhận.

**Consequences testable:**

- UI không hiển thị IP public đầy đủ trong lớp Employee nếu không cần thiết.
- receiptCode có thể copy.
- Kết quả hiển thị nhất quán với HR Report cho cùng receiptCode.

#### FR-4: Hiển thị kết quả `LATE`

Nếu CheckInPolicyEngine trả về `LATE`, Employee Check-in hiển thị rõ trạng thái late, server timestamp, receiptCode và thông điệp giải thích ngắn.

**Consequences testable:**

- UI không dùng từ ngữ mơ hồ như "success" nếu không kèm trạng thái `LATE`.
- Employee vẫn nhận receiptCode nếu policy tạo attendance record cho trạng thái `LATE`.
- HR Report hiển thị cùng trạng thái `LATE`.

#### FR-5: Hiển thị kết quả `FAIL_TIME_WINDOW`

Nếu CheckInPolicyEngine trả về `FAIL_TIME_WINDOW`, Employee Check-in hiển thị lý do ngoài cửa sổ giờ và thông điệp hướng dẫn liên hệ HR nếu cần.

**Consequences testable:**

- Hệ thống không được ghi nhận record như `ON_TIME` hoặc `LATE`.
- Nếu policy tạo receipt cho failed attempt, receipt phải đánh dấu rõ failure status.
- UI không hứa rằng HR sẽ sửa hoặc duyệt lại.

#### FR-6: Hiển thị thất bại vì IP không hợp lệ

Nếu IP public không nằm trong whitelist, Employee Check-in hiển thị rằng mạng hiện tại không được phép điểm danh hợp lệ.

**Consequences testable:**

- UI không hiển thị IP public đầy đủ nếu điều đó có thể lộ metadata nhạy cảm.
- Audit detail lưu IP public theo quyền truy cập bảo vệ.
- Không tạo attendance record hợp lệ cho Production nếu IP không hợp lệ.

#### FR-7: Chặn duplicate check-in

Nếu Employee đã có attendance record trong cùng kỳ, hệ thống chặn attempt lặp lại và trả về record/receipt đã tồn tại hoặc trạng thái duplicate rõ ràng.

**Consequences testable:**

- Employee không thể tạo nhiều record hợp lệ cho cùng kỳ điểm danh.
- Duplicate attempt không overwrite record gốc.
- Nếu duplicate attempt được log, nó phải là audit event append-only.

#### FR-8: Phản hồi lỗi hệ thống an toàn

Nếu backend, database hoặc audit persistence gặp lỗi trước khi tạo receipt, UI phải thông báo chưa xác nhận attendance và cho Employee thử lại hoặc liên hệ HR.

**Consequences testable:**

- UI không hiển thị receiptCode nếu backend chưa tạo thành công.
- Nếu backend timeout không rõ kết quả, client phải gọi endpoint trạng thái/lookup trước khi cho phép Employee submit lại tự do. [ASSUMPTION: MVP có cơ chế idempotency hoặc lookup theo kỳ để tránh tạo record trùng khi mạng chập chờn.]

### 5.2 Admin Network/Time Policy

**Mục tiêu:** Admin có thể cấu hình các điều kiện điểm danh nền tảng: IP whitelist, timezone, cửa sổ `ON_TIME`, cửa sổ `LATE`, rule `FAIL_TIME_WINDOW`, duplicate policy và môi trường. Mọi thay đổi phải có audit event và versioning.

**Trạng thái màn hình cần hỗ trợ:**

- Xem policy hiện hành.
- Tạo policy version mới.
- Chỉnh sửa draft trước khi publish.
- Validate lỗi cấu hình.
- Xem lịch sử policy version.
- Xác nhận môi trường Test/Production.

#### FR-9: Quản lý IP whitelist

Admin có thể thêm, xóa, bật/tắt IP public hoặc CIDR range được phép cho từng môi trường và, nếu cần, từng site/văn phòng.

**Consequences testable:**

- Production không thể publish policy nếu whitelist rỗng.
- Mọi thay đổi whitelist tạo audit event với actor, timestamp, diff và reason nếu bắt buộc.
- Whitelist Test không được dùng cho Production.

#### FR-10: Cấu hình timezone

Admin có thể chọn timezone chuẩn của công ty để diễn giải business date và time window.

**Consequences testable:**

- Server time được lưu ở dạng chuẩn, nhưng quyết định business window dùng timezone policy.
- Policy phải hiển thị timezone rõ ràng trên Admin screen.
- Thay đổi timezone chỉ áp dụng cho policy version mới, không phân loại lại record cũ.

#### FR-11: Cấu hình cửa sổ `ON_TIME`

Admin có thể đặt start/end của cửa sổ `ON_TIME`.

**Consequences testable:**

- System reject policy nếu `ON_TIME` end trước start trong cùng business rule mà không có logic qua ngày được định nghĩa.
- `ON_TIME` không được overlap mâu thuẫn với `LATE`.
- Mọi attendance record tạo trong cửa sổ này được phân loại `ON_TIME` nếu IP hợp lệ và không duplicate.

#### FR-12: Cấu hình cửa sổ `LATE`

Admin có thể đặt start/end của cửa sổ `LATE` sau cửa sổ `ON_TIME`.

**Consequences testable:**

- System reject policy nếu `LATE` overlap sai với `ON_TIME`.
- Mọi attendance record tạo trong cửa sổ này được phân loại `LATE` nếu IP hợp lệ và không duplicate.
- Admin UI hiển thị rõ đây là late-but-recorded window.

#### FR-13: Cấu hình rule `FAIL_TIME_WINDOW`

Admin có thể xác định rằng mọi attempt ngoài `ON_TIME` và `LATE` là `FAIL_TIME_WINDOW`.

**Consequences testable:**

- Hệ thống không cần Admin nhập một khoảng riêng cho `FAIL_TIME_WINDOW` nếu nó là phần bù của `ON_TIME` + `LATE`. [ASSUMPTION: `FAIL_TIME_WINDOW` trong MVP được suy ra từ việc không nằm trong cửa sổ hợp lệ.]
- Attempt ngoài cửa sổ không được tự động biến thành `LATE`.
- UI Admin phải cho xem preview rule để tránh hiểu nhầm.

#### FR-14: Publish policy version mới

Admin có thể publish policy version mới sau khi validation pass.

**Consequences testable:**

- Policy version sau publish là immutable.
- Attendance record lưu policyVersionId đã dùng tại thời điểm check-in.
- Policy mới không thay đổi status của record cũ.

#### FR-15: Xem lịch sử policy và audit event

Admin có thể xem danh sách policy version, thời điểm publish, người publish và lý do thay đổi.

**Consequences testable:**

- Màn hình cho phép đối chiếu một receipt với policy version tương ứng.
- Audit event không thể xóa từ UI.
- Vai trò không đủ quyền không xem được metadata nhạy cảm.

#### FR-16: Guardrail môi trường trên Admin screen

Admin screen phải hiển thị rõ môi trường đang thao tác là Test hay Production.

**Consequences testable:**

- Test có nhãn môi trường nổi bật.
- Production không cho bật mock/fake server time/debug bypass.
- Không có thao tác copy policy Test sang Production mà không qua validation Production. [ASSUMPTION: MVP có thể cho Admin nhập lại policy Production thủ công; import/copy cross-environment không nằm trong scope.]

### 5.3 HR Report và tra cứu receiptCode

**Mục tiêu:** HR có thể xem report điểm danh đáng tin cậy, lọc theo nghiệp vụ, mặc định loại trừ dữ liệu test và tra cứu receiptCode khi có tranh chấp.

**Trạng thái màn hình cần hỗ trợ:**

- Report theo ngày/kỳ điểm danh.
- Bộ lọc nhân viên, phòng ban, trạng thái.
- Summary count theo `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, invalid IP/failed attempts nếu được hiển thị.
- Ô tra cứu receiptCode.
- Receipt detail panel theo quyền.
- Export report nếu được cấp quyền.

#### FR-17: Xem report theo ngày/kỳ điểm danh

HR có thể chọn ngày làm việc hoặc kỳ điểm danh để xem danh sách attendance record.

**Consequences testable:**

- Report dùng business date/timezone theo policy, không dùng timezone trình duyệt.
- Dữ liệu Production mặc định loại trừ `simulated=true`.
- Dữ liệu Test không xuất hiện trong Production report.

#### FR-18: Lọc report

HR có thể lọc theo employee, department, status, policy version và môi trường nếu có quyền.

**Consequences testable:**

- Filter status hỗ trợ ít nhất `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.
- Nếu failed IP attempts được hiển thị, chúng phải được phân biệt với attendance record hợp lệ.
- Filter không làm thay đổi dữ liệu gốc.

#### FR-19: Hiển thị summary count

HR Report hiển thị số lượng theo trạng thái để HR nắm tình hình nhanh.

**Consequences testable:**

- Count phải khớp với danh sách sau filter.
- Count Production không bao gồm `simulated=true`.
- Count không tính duplicate attempt như nhiều attendance record hợp lệ.

#### FR-20: Tra cứu bằng receiptCode

HR có thể nhập `receiptCode` vào ô tra cứu để tìm receipt tương ứng.

**Consequences testable:**

- Tra cứu exact match theo receiptCode.
- Nếu receipt không tồn tại, hiển thị "Không tìm thấy" mà không tiết lộ thông tin nhạy cảm.
- Nếu receipt thuộc Test data, Production HR Report mặc định không hiển thị trừ khi HR có quyền xem Test và chủ động bật môi trường Test.
- Nếu HR có quyền, kết quả hiển thị employeeVisibleSummary và auditDetail được phép xem.

#### FR-21: Hiển thị employeeVisibleSummary

HR có thể xem lớp summary mà Employee cũng nhìn thấy để đối chiếu lời khai và bằng chứng.

**Consequences testable:**

- Summary gồm receiptCode, employeeId/employee display name theo policy, business date, server timestamp, status và thông điệp kết quả.
- Summary không chứa IP public đầy đủ nếu policy bảo vệ metadata này.
- Summary phải giống dữ liệu Employee nhận tại thời điểm check-in.

#### FR-22: Hiển thị auditDetail theo quyền

HR/Admin/Compliance có quyền phù hợp có thể xem auditDetail của receipt.

**Consequences testable:**

- auditDetail gồm IP public, whitelist match, policyVersionId, engine decision, duplicate check result, audit event references và integrity metadata nếu có.
- Employee role không được xem auditDetail nhạy cảm.
- Mọi lần xem auditDetail có thể được audit nếu policy yêu cầu.

#### FR-23: Export report có kiểm soát

HR có thể export report nếu được cấp quyền.

**Consequences testable:**

- Export Production mặc định loại trừ `simulated=true`.
- Export ghi lại actor, timestamp, filter và môi trường.
- Export không bao gồm auditDetail nhạy cảm trừ khi vai trò và mục đích cho phép.

## 6. Luồng xử lý Server-side CheckInPolicyEngine

### 6.1 Nguyên tắc engine

CheckInPolicyEngine là lớp quyết định server-side. Nó phải deterministic theo input đã xác định và policy version tại thời điểm xử lý. Engine không tin client về timestamp, IP, status hoặc policy decision.

### 6.2 Input tối thiểu

- employeeId từ authenticated session.
- requestId/idempotencyKey nếu có.
- serverReceivedAt.
- publicIp do server xác định.
- environment.
- activePolicyVersion.
- existingAttendanceRecords cho employee/kỳ điểm danh.
- trusted headers/network metadata nếu hệ thống đứng sau proxy/load balancer.

### 6.3 Output tối thiểu

- decisionStatus: `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `FAIL_IP_NOT_WHITELISTED`, `FAIL_DUPLICATE`, `FAIL_POLICY_MISSING` hoặc lỗi tương đương.
- shouldCreateAttendanceRecord.
- shouldCreateReceipt.
- employeeVisibleSummary.
- auditDetail.
- policyVersionId.
- reasonCodes.
- integrity metadata nếu có.

### 6.4 Thứ tự xử lý đề xuất

#### Bước 1: Xác thực identity và context

Backend xác thực Employee từ session/token. Nếu không xác thực được identity, engine không tạo attendance record và không tạo receipt điểm danh hợp lệ.

#### Bước 2: Xác định môi trường runtime

Backend xác định request đang chạy trong Test hay Production. Nếu Production config thiếu database, audit persistence hoặc whitelist, hệ thống fail closed.

#### Bước 3: Lấy IP public đáng tin cậy

Backend xác định IP public từ request. Nếu có proxy/load balancer, chỉ tin header từ trusted proxy đã cấu hình. IP public dùng cho decision phải được lưu trong auditDetail.

#### Bước 4: Load active Network/Time Policy

Engine load policy version đang có hiệu lực cho environment/business date/site nếu có. Nếu không có policy hợp lệ, Production fail closed và không tạo attendance record hợp lệ.

#### Bước 5: Kiểm tra IP whitelist

Engine so khớp IP public với whitelist của active policy.

- Nếu IP không khớp, trả decision `FAIL_IP_NOT_WHITELISTED`.
- Nếu policy cho phép lưu failed attempt, tạo audit event và failed receipt tương ứng.
- Không tạo attendance record hợp lệ cho trạng thái `ON_TIME` hoặc `LATE`.

#### Bước 6: Kiểm tra duplicate

Engine kiểm tra Employee đã có attendance record trong cùng kỳ điểm danh chưa.

- Nếu đã có record, trả decision `FAIL_DUPLICATE` hoặc trả lại receipt cũ theo idempotency rule.
- Không tạo attendance record thứ hai cho cùng employee/kỳ.
- Duplicate attempt nếu được lưu phải là audit event append-only.

#### Bước 7: Phân loại cửa sổ giờ

Engine dùng server time và timezone policy để xác định business date/time:

- Nếu server time nằm trong cửa sổ `ON_TIME`, decision là `ON_TIME`.
- Nếu server time nằm trong cửa sổ `LATE`, decision là `LATE`.
- Nếu server time không nằm trong hai cửa sổ trên, decision là `FAIL_TIME_WINDOW`.

#### Bước 8: Tạo Attendance Record và Receipt

Nếu decision tạo record, hệ thống ghi Attendance Record immutable, Receipt immutable và Audit Event trong cùng transaction logic hoặc cơ chế đảm bảo nhất quán tương đương.

#### Bước 9: Trả response cho client

Backend trả employeeVisibleSummary cho Employee. auditDetail chỉ trả cho vai trò có quyền và không nên trả trong Employee Check-in response.

### 6.5 Functional Requirements cho CheckInPolicyEngine

#### FR-24: Engine dùng server time duy nhất

CheckInPolicyEngine phải dùng server time làm nguồn thời gian duy nhất cho quyết định `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.

**Consequences testable:**

- Thay đổi đồng hồ thiết bị client không ảnh hưởng decision.
- Response hiển thị server timestamp.
- auditDetail ghi serverReceivedAt và policy timezone.

#### FR-25: Engine xác thực IP public bằng whitelist

CheckInPolicyEngine phải kiểm tra IP public của request với whitelist trong active policy.

**Consequences testable:**

- IP không nằm trong whitelist không thể tạo attendance record hợp lệ.
- Whitelist theo Test không được áp dụng cho Production.
- Kết quả match/mismatch được lưu trong auditDetail.

#### FR-26: Engine phân loại 3 cửa sổ giờ

CheckInPolicyEngine phải phân loại check-in thành `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW` sau khi IP hợp lệ và duplicate pass.

**Consequences testable:**

- Boundary start/end của `ON_TIME` và `LATE` phải có test rõ.
- Khoảng ngoài cửa sổ hợp lệ trả `FAIL_TIME_WINDOW`.
- Policy version được lưu cùng decision.

#### FR-27: Engine chặn duplicate để giảm bấm hộ/lặp record

CheckInPolicyEngine phải chặn Employee tạo nhiều attendance record hợp lệ trong cùng kỳ điểm danh.

**Consequences testable:**

- Hai request đồng thời từ cùng Employee/kỳ không tạo hai record hợp lệ.
- Duplicate không overwrite receipt đầu tiên.
- Duplicate có audit event nếu policy lưu attempt.

#### FR-28: Engine fail closed trong Production

Production phải từ chối tạo attendance record hợp lệ nếu thiếu policy, whitelist, database write hoặc audit persistence.

**Consequences testable:**

- Không có trạng thái "tạm tính hợp lệ" khi audit store lỗi.
- Không có fallback sang mock policy trong Production.
- Lỗi cấu hình Production được log và cảnh báo cho Admin.

## 7. Cấu trúc dữ liệu Receipt 2 lớp bảo mật

### 7.1 Nguyên tắc Receipt

Receipt là bằng chứng hệ thống về kết quả check-in tại một thời điểm. Receipt không phải cam kết lương/phạt cuối kỳ. Receipt phải đủ rõ cho Employee, đủ sâu cho HR/Admin/Compliance, và đủ an toàn để không lộ metadata nhạy cảm cho vai trò không phù hợp.

### 7.2 Cấu trúc khái niệm

```json
{
  "receiptCode": "TA-20260705-ABC123",
  "receiptVersion": "1",
  "environment": "production",
  "simulated": false,
  "employeeVisibleSummary": {
    "receiptCode": "TA-20260705-ABC123",
    "employeeDisplayId": "EMP-001",
    "businessDate": "2026-07-05",
    "serverTimestamp": "2026-07-05T08:12:03+07:00",
    "attendanceStatus": "ON_TIME",
    "message": "Check-in recorded by server policy."
  },
  "auditDetail": {
    "employeeId": "internal-employee-id",
    "requestId": "request-id",
    "publicIp": "203.0.113.10",
    "ipWhitelistMatched": true,
    "matchedWhitelistEntryId": "whitelist-entry-id",
    "policyVersionId": "policy-version-id",
    "policyTimezone": "Asia/Ho_Chi_Minh",
    "serverReceivedAt": "2026-07-05T08:12:03+07:00",
    "engineDecision": "ON_TIME",
    "reasonCodes": ["IP_WHITELIST_MATCHED", "WITHIN_ON_TIME_WINDOW", "NO_DUPLICATE"],
    "duplicateCheck": {
      "checked": true,
      "duplicate": false,
      "scope": "employee-business-date"
    },
    "auditEventIds": ["audit-event-id"],
    "integrity": {
      "hash": "sha256-placeholder",
      "previousEventHash": "optional-previous-hash"
    }
  }
}
```

### 7.3 employeeVisibleSummary

employeeVisibleSummary là lớp dữ liệu Employee được phép xem và chia sẻ với HR khi cần.

#### FR-29: employeeVisibleSummary phải đủ để Employee đối chiếu

employeeVisibleSummary phải gồm receiptCode, employee display identifier, business date, server timestamp, attendance status và message.

**Consequences testable:**

- Employee có thể nhìn receipt và biết hệ thống ghi nhận `ON_TIME`, `LATE` hay failure.
- Summary không phụ thuộc vào client time.
- Summary có thể được HR đối chiếu bằng receiptCode.

#### FR-30: employeeVisibleSummary không lộ metadata nhạy cảm

employeeVisibleSummary không được hiển thị IP public đầy đủ, raw headers, internal user id hoặc integrity internals nếu không có lý do nghiệp vụ.

**Consequences testable:**

- Employee role chỉ nhận summary.
- auditDetail không bị trả về trong API Employee Check-in.
- Nếu cần hiển thị thông tin mạng, chỉ hiển thị dạng an toàn như "Company network matched".

### 7.4 auditDetail

auditDetail là lớp bằng chứng bảo vệ cho HR/Admin/Compliance có quyền.

#### FR-31: auditDetail lưu đủ input quyết định

auditDetail phải lưu IP public, whitelist result, policyVersionId, server timestamp, engine decision, duplicate check result và reason codes.

**Consequences testable:**

- Có thể giải thích vì sao một record là `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW`.
- Có thể chứng minh IP có/không nằm trong whitelist.
- Có thể đối chiếu policy version tại thời điểm check-in.

#### FR-32: auditDetail bị kiểm soát bởi quyền truy cập

Chỉ vai trò được phân quyền mới được xem auditDetail.

**Consequences testable:**

- Employee không xem được auditDetail.
- HR có thể xem auditDetail phục vụ đối chiếu nếu policy cho phép.
- Compliance/Admin có quyền sâu hơn theo cấu hình RBAC.

### 7.5 Immutable và Append-only

#### FR-33: Attendance Record immutable

Attendance Record sau khi tạo không được chỉnh sửa trực tiếp từ UI hoặc API nghiệp vụ thông thường.

**Consequences testable:**

- Không có endpoint update status trực tiếp cho record gốc.
- Correction nếu có phải tạo event mới.
- Record gốc giữ nguyên server timestamp, policyVersionId và original status.

#### FR-34: Receipt immutable

Receipt sau khi tạo không được overwrite.

**Consequences testable:**

- receiptCode luôn trỏ tới cùng receipt.
- Nếu cần đính chính, hệ thống tạo correction/annotation event tham chiếu receiptCode.
- HR tra cứu lại receiptCode sau này thấy dữ liệu gốc không đổi.

#### FR-35: Audit trail append-only

Audit event phải được thêm mới theo thời gian, không sửa/xóa event cũ từ workflow sản phẩm.

**Consequences testable:**

- Policy change, check-in, failed attempt, duplicate attempt, receipt lookup và export quan trọng đều có thể có audit event.
- Audit event có actor, timestamp, action, target và reason/context.
- Nếu dùng hash chain, previous hash không được thay đổi sau khi event mới được thêm.

## 8. Quy tắc phân tách môi trường Test vs Production

### 8.1 Nguyên tắc tổng

Test và Production phải được tách biệt hoàn toàn ở database, credentials, environment variables, audit store, policy runtime, seed data, webhook endpoint và storage. Dữ liệu mô phỏng không được xuất hiện trong báo cáo Production mặc định.

### 8.2 Database isolation

#### FR-36: Test và Production dùng database riêng

Hệ thống phải dùng database vật lý hoặc logical database tách biệt cho Test và Production.

**Consequences testable:**

- Connection string Production khác Test.
- Test automation không chạy trên Production database.
- Migration target phải khai báo môi trường đích.

#### FR-37: Production không đọc dữ liệu Test

Production runtime không được đọc Test database hoặc test seed data.

**Consequences testable:**

- Production config không có credential Test database.
- HR Production report không query Test source.
- Runtime guard phát hiện mismatch environment/database và fail closed.

#### FR-38: Test không dùng dữ liệu Production thô

Test không được import Production data thô nếu chưa sanitize/anonymize.

**Consequences testable:**

- Nếu dùng dữ liệu sao chép, phải có trường hoặc quy trình chứng minh đã sanitize.
- Employee personal data thật không xuất hiện trong Test nếu không được phê duyệt.

### 8.3 Thuộc tính `simulated=true`

#### FR-39: Dữ liệu mô phỏng phải có `simulated=true`

Mọi attendance record, receipt, audit event hoặc employee mock tạo bởi test/demo/seed phải được đánh dấu `simulated=true`.

**Consequences testable:**

- Test seed tạo record có `simulated=true`.
- MockReceipt, MockEmployee, MockAuditEvent, MockIpPolicy không hợp lệ trong Production.
- Production write path không cho tạo `simulated=true` trừ công cụ admin/test được cách ly rõ. [ASSUMPTION: Production không cần tạo dữ liệu mô phỏng trực tiếp trong MVP.]

#### FR-40: HR Report mặc định loại trừ dữ liệu test

HR Report phải mặc định loại trừ mọi record có `simulated=true`.

**Consequences testable:**

- Summary count không tính simulated record.
- Export mặc định không chứa simulated record.
- Nếu có chế độ xem Test, HR phải chủ động bật và UI hiển thị môi trường rõ.

### 8.4 Type Policy và runtime guardrails

#### FR-41: Type Policy ngăn lẫn dữ liệu Test/Production

Hệ thống phải phân biệt loại dữ liệu và policy theo môi trường, ví dụ TestAttendanceRecord và ProductionAttendanceRecord ở tầng domain hoặc schema validation.

**Consequences testable:**

- ProductionAttendanceRecord không được tạo bằng MockIpPolicy.
- TestAttendanceRecord không được ghi vào Production database.
- Policy version lưu environment rõ ràng.

#### FR-42: Production fail closed khi thiếu cấu hình bắt buộc

Production không được chạy hoặc không được tạo attendance record hợp lệ nếu thiếu database URL, whitelist, audit persistence hoặc environment marker.

**Consequences testable:**

- Missing whitelist làm Admin/ops thấy lỗi cấu hình thay vì cho check-in.
- Missing audit persistence không được silently ignore.
- Fake server time/debug bypass bị cấm trong Production.

#### FR-43: UI Test phải hiển thị rõ môi trường

Mọi màn hình Test/Staging phải hiển thị rõ đây không phải Production.

**Consequences testable:**

- Employee/Admin/HR trong Test thấy nhãn môi trường.
- Receipt Test có environment và simulated marker.
- Screenshot Test không dễ bị nhầm là bằng chứng Production.

## 9. Non-Goals rõ ràng

- MVP không tính lương, trừ lương, phạt hoặc thưởng tự động.
- MVP không hỗ trợ GPS/mobile location làm cơ chế xác thực chính.
- MVP không dùng client time để quyết định trạng thái điểm danh.
- MVP không cho HR/Admin sửa trực tiếp attendance record gốc.
- MVP không dùng chung database giữa Test và Production.
- MVP không cho dữ liệu test xuất hiện trong HR Report Production mặc định.
- MVP không hỗ trợ workflow duyệt công nhiều cấp.
- MVP không giải quyết toàn bộ chính sách remote work.
- MVP không dùng email, chat hoặc ảnh chụp màn hình làm nguồn sự thật thay cho receipt/audit.

## 10. MVP Scope

### 10.1 In Scope

- Employee Check-in screen.
- Admin Network/Time Policy screen.
- HR Report screen với ô tra cứu receiptCode.
- CHECK-IN đầu ngày là hành vi điểm danh duy nhất trong MVP.
- Server-side CheckInPolicyEngine.
- IP whitelist validation.
- Time window classification: `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.
- Duplicate prevention cho cùng Employee/kỳ điểm danh.
- Receipt 2 lớp: employeeVisibleSummary và auditDetail.
- Immutable Attendance Record, Receipt và append-only Audit Event.
- Test vs Production isolation.
- `simulated=true` cho dữ liệu mô phỏng.
- HR Report mặc định loại trừ dữ liệu test.
- RBAC tối thiểu cho Employee, HR, Admin, Compliance/Internal Audit.

### 10.2 Won't-this-time / Out of Scope cho MVP

- Payroll automation.
- GPS/location validation.
- Face recognition/biometric attendance.
- CHECK-OUT cuối ngày; sẽ phát triển sau MVP khi logic CHECK-IN đầu ngày đã được kiểm thử và ổn định.
- Multi-tenant nhiều công ty; cần chốt trước architecture nếu sản phẩm chuyển hướng thành SaaS.
- Nhiều văn phòng/timezone phức tạp nếu chưa được xác nhận scope.
- Mobile native app.
- Offline check-in.
- HR correction workflow đầy đủ; MVP chỉ cần bảo vệ nguyên tắc không sửa record gốc.

## 11. Cross-cutting NFRs

### 11.1 Security

- Role-based access control phải ngăn Employee xem auditDetail.
- receiptCode phải khó đoán đủ để tránh enumeration.
- Public IP và raw network metadata được xem là dữ liệu nhạy cảm.
- Admin action trên policy phải có audit event.
- Production không bật mock adapters/debug bypass/fake server time.

### 11.2 Reliability

- Check-in path phải ưu tiên tính nhất quán dữ liệu hơn phản hồi "thành công" khi persistence chưa chắc chắn.
- Attendance Record, Receipt và Audit Event phải được tạo cùng transaction logic hoặc cơ chế đảm bảo không sinh receipt mồ côi.
- Duplicate prevention phải an toàn trước request đồng thời.

### 11.3 Observability

- Hệ thống cần log decision reason ở mức đủ debug nhưng không lộ dữ liệu nhạy cảm trong log không bảo vệ.
- Production config missing, whitelist missing, audit persistence failure và database mismatch phải tạo alert hoặc operational error rõ.
- Mỗi check-in response nên có requestId để support đối chiếu.

### 11.4 Performance

- Employee Check-in nên phản hồi trong thời gian đủ nhanh để nhân viên không bấm lại nhiều lần. Target đề xuất: p95 dưới 2 giây cho request check-in trong điều kiện hệ thống bình thường. [ASSUMPTION: target hiệu năng cụ thể cần xác nhận theo hạ tầng.]
- HR Report cần phân trang hoặc giới hạn query để không tải toàn bộ lịch sử lớn trong một lần.

### 11.5 Privacy & Data Governance

- employeeVisibleSummary chỉ chứa dữ liệu cần thiết cho Employee.
- auditDetail chỉ hiển thị theo quyền.
- Export report phải kiểm soát quyền và ghi audit.
- Retention policy cho attendance/audit data cần được xác nhận trước Production. [NOTE FOR PM: retention có thể phụ thuộc quy định nội bộ và pháp lý lao động.]

## 12. Rủi ro & Giảm thiểu

### R-1: IP public công ty thay đổi hoặc NAT/proxy phức tạp

**Rủi ro:** Employee ở văn phòng nhưng bị fail vì IP whitelist cũ hoặc cấu hình proxy sai.

**Giảm thiểu:** Admin có màn hình quản lý whitelist, audit policy change, operational alert khi nhiều fail IP liên tiếp.

### R-2: Nhầm lẫn Test/Production

**Rủi ro:** Dữ liệu test lẫn vào report thật, làm mất niềm tin.

**Giảm thiểu:** Database tách biệt, `simulated=true`, UI environment label, HR Report mặc định exclude test, runtime fail closed.

### R-3: Duplicate do double-click hoặc retry

**Rủi ro:** Employee tạo nhiều record vì mạng chậm hoặc bấm nhiều lần.

**Giảm thiểu:** Duplicate check theo employee/kỳ, idempotency hoặc lookup trạng thái sau timeout, unique constraint ở tầng persistence. [ASSUMPTION: persistence layer sẽ có unique constraint hoặc cơ chế tương đương.]

### R-4: HR vẫn bị kỳ vọng phân xử ngoài hệ thống

**Rủi ro:** Người dùng kỳ vọng HR sửa record gốc khi có tranh chấp.

**Giảm thiểu:** UX copy và policy nêu rõ record gốc immutable; mọi ngoại lệ là correction event/ghi chú, không overwrite.

## 13. Success Metrics

### Primary

- **SM-1: Tỷ lệ check-in có receipt thành công** — Tối thiểu 99% check-in hợp lệ về IP và time window tạo được receipt trong điều kiện hệ thống bình thường. Validates FR-1 đến FR-8, FR-24 đến FR-28.
- **SM-2: Tỷ lệ tranh chấp cần HR phân xử thủ công giảm** — Sau rollout, số case HR phải tự xác minh bằng chat/email giảm so với baseline. Validates FR-17 đến FR-22, FR-29 đến FR-35.
- **SM-3: Không có dữ liệu test trong Production HR Report mặc định** — 0 simulated record xuất hiện trong report/export Production mặc định. Validates FR-36 đến FR-43.

### Secondary

- **SM-4: Thời gian Employee hoàn tất check-in** — Median dưới 10 giây từ mở màn hình đến thấy receipt. Validates FR-1 đến FR-4.
- **SM-5: Tỷ lệ duplicate record hợp lệ** — 0 duplicate attendance record hợp lệ cho cùng Employee/kỳ. Validates FR-7, FR-27.
- **SM-6: Tỷ lệ policy change có audit đầy đủ** — 100% publish policy version có actor, timestamp và diff/reason nếu bắt buộc. Validates FR-9 đến FR-16.

### Counter-metrics

- **SM-C1: Không tối ưu bằng cách làm yếu audit** — Không giảm latency bằng cách bỏ audit persistence trong Production.
- **SM-C2: Không tối ưu số `ON_TIME` bằng cách nới policy âm thầm** — Policy change phải versioned/audited, không sửa hồi tố record cũ.
- **SM-C3: Không tối ưu UX bằng cách che lý do failure** — Employee cần biết failure do IP, time window hay duplicate ở mức an toàn.

## 14. Assumptions Index

- §2.3 — MVP ưu tiên điểm danh tại mạng công ty, chưa hỗ trợ remote attendance hợp lệ.
- §5.1 FR-8 — MVP có cơ chế idempotency hoặc lookup theo kỳ để tránh record trùng khi mạng chập chờn.
- §5.2 FR-13 — `FAIL_TIME_WINDOW` được suy ra từ việc không nằm trong `ON_TIME` hoặc `LATE`.
- §5.2 FR-16 — MVP không hỗ trợ copy/import policy cross-environment tự động.
- §8.3 FR-39 — Production không cần tạo dữ liệu mô phỏng trực tiếp trong MVP.
- §11.4 — Target p95 dưới 2 giây cần xác nhận theo hạ tầng.
- §12 R-3 — Persistence layer sẽ có unique constraint hoặc cơ chế tương đương.

## 15. Deferred Decisions sau PRD

Các điểm dưới đây không chặn PRD MVP CHECK-IN đầu ngày, nhưng cần được chốt trước khi đi sâu vào architecture, UX hoặc các phase sau:

1. TrustAttendance MVP triển khai cho một công ty duy nhất hay cần chuẩn bị multi-company/multi-tenant ở phase sau.
2. Có cần hỗ trợ nhiều văn phòng với nhiều IP whitelist và timezone khác nhau sau MVP không.
3. HR override/correction ở phase sau chỉ ghi chú ngoại lệ hay có thể ảnh hưởng trạng thái tính công cuối cùng.
4. Failed attempt vì IP không hợp lệ hoặc ngoài time window có cần tạo receipt cho Employee không, hay chỉ tạo audit event nội bộ.
5. Retention policy cho Attendance Record, Receipt và Audit Event.
6. receiptCode cần format nghiệp vụ cố định hay chỉ cần unique, khó đoán và tra cứu được.
