# Cửa hàng đặc sản

Website bán lẻ đặc sản Việt Nam khô/đóng gói của một cửa hàng duy nhất, giao hàng trong nước.

## Language

**Đặc sản**:
Một món đặc trưng của một vùng miền Việt Nam mà **Cửa hàng** bán, ở dạng khô hoặc đóng gói, bảo quản được lâu.
_Avoid_: Hàng, mặt hàng, item

**Cửa hàng**:
Đơn vị bán duy nhất trên website; mọi **Đặc sản** đều do cửa hàng bán, không có người bán khác.
_Avoid_: Shop, người bán, vendor

**Quy cách**:
Một cách đóng gói cụ thể của một **Đặc sản** mà **Khách hàng** chọn khi mua (ví dụ "Hũ 500g"), có giá, tồn kho và cân nặng riêng; mỗi **Đặc sản** có ít nhất một quy cách.
_Avoid_: Biến thể, variant, SKU, size

**Địa danh**:
Tên vùng đất gắn với nguồn gốc một **Đặc sản** theo cách người mua quen gọi (Sóc Trăng, Phú Quốc, Huế), không nhất thiết trùng đơn vị hành chính hiện hành; thuộc đúng một **Miền**.
_Avoid_: Tỉnh, vùng, xuất xứ, region

**Miền**:
Một trong ba vùng lớn Bắc, Trung, Nam, gom các **Địa danh**; mỗi tỉnh hành chính cũng thuộc đúng một miền, dùng để xác định **Vùng giao**.
_Avoid_: Vùng miền, khu vực

**Danh mục**:
Nhóm **Đặc sản** cùng loại hàng (ví dụ mứt và bánh kẹo, khô và mắm), độc lập với **Địa danh**; mỗi **Đặc sản** thuộc đúng một danh mục.
_Avoid_: Loại, category, nhóm hàng

**Hộp quà**:
Một gói gồm nhiều **Quy cách** với số lượng xác định, bán như một món; giá được giảm so với mua lẻ, và số hộp bán được phụ thuộc vào tồn kho của các thành phần.
_Avoid_: Combo, bundle, set quà

**Admin**:
Người của **Cửa hàng** vận hành website: quản lý **Đặc sản**, xử lý **Đơn hàng**, xác nhận thanh toán.
_Avoid_: Quản trị viên, staff, chủ shop

**Khách hàng**:
Người đặt **Đơn hàng** hoặc nhắn tin cho **Cửa hàng** qua **Hội thoại**, có thể có hoặc không có **Tài khoản khách**.
_Avoid_: Người mua, user, client

**Hội thoại**:
Chuỗi tin nhắn qua lại giữa một **Khách hàng** và **Cửa hàng** ngay trên website; **Admin** trả lời thay **Cửa hàng**.
_Avoid_: Chat, cuộc trò chuyện, ticket

**Tài khoản khách**:
Tài khoản tùy chọn của **Khách hàng**, gắn với một email đã xác minh; dùng để xem mọi **Đơn hàng** mang email đó và lưu **Sổ địa chỉ**; không bắt buộc khi đặt hàng.
_Avoid_: Thành viên, account

**Sổ địa chỉ**:
Danh sách địa chỉ giao hàng mà một **Tài khoản khách** đã lưu, có một địa chỉ mặc định, dùng để tự điền khi đặt hàng.
_Avoid_: Danh bạ, address book

**Đơn hàng**:
Một lần **Khách hàng** đặt mua một hoặc nhiều **Đặc sản**, kèm địa chỉ giao, **Phí ship** và hình thức thanh toán.
_Avoid_: Order, giao dịch

**Phí ship**:
Khoản tiền giao hàng cộng vào **Đơn hàng**, tính theo bảng cố định của **Cửa hàng** dựa trên **Vùng giao** và cân nặng đơn; bằng 0 khi tiền hàng sau **Mã giảm giá** đạt ngưỡng miễn phí, hoặc khi dùng mã miễn phí ship.
_Avoid_: Phí vận chuyển, cước

**Vùng giao**:
Quan hệ giữa tỉnh gửi hàng của **Cửa hàng** và tỉnh nhận của **Đơn hàng**: Nội tỉnh, Nội miền (cùng **Miền**) hoặc Liên miền.
_Avoid_: Khu vực giao, zone, tuyến

**COD**:
Hình thức thanh toán mà **Khách hàng** trả tiền cho người giao hàng khi nhận **Đơn hàng**.
_Avoid_: Thanh toán khi nhận hàng, tiền mặt

**Chuyển khoản VietQR**:
Hình thức thanh toán mà **Khách hàng** quét mã VietQR để chuyển khoản trước, với nội dung là **Mã đơn**; việc nhận tiền được xác nhận tự động khi khớp, hoặc do **Admin** xác nhận.
_Avoid_: Chuyển khoản ngân hàng, banking, QR pay

**Mã đơn**:
Mã ngắn, không đoán được, định danh một **Đơn hàng**; dùng làm nội dung **Chuyển khoản VietQR** và để **Khách hàng** tra cứu đơn.
_Avoid_: Số đơn, order ID

**Trạng thái đơn**:
Đơn đang ở bước nào trong việc xử lý và giao: Chờ xác nhận, Đang chuẩn bị, Đang giao, Đã giao, hoặc Đã huỷ. Độc lập với **Trạng thái thanh toán**.
_Avoid_: Tình trạng đơn, order status

**Trạng thái thanh toán**:
Tiền của **Đơn hàng** đã về **Cửa hàng** hay chưa: Chưa thanh toán, Đã thanh toán, hoặc Đã hoàn tiền.
_Avoid_: Payment status

**Hạn thanh toán**:
Thời điểm mà một **Đơn hàng** **Chuyển khoản VietQR** chưa thanh toán sẽ tự bị huỷ; 24 giờ sau khi đặt.
_Avoid_: Thời hạn chuyển khoản, timeout

**Cần kiểm tra**:
Cờ đánh dấu một **Đơn hàng** có khoản chuyển khoản không tự xác nhận được (lệch số tiền, đến sau khi huỷ), chờ **Admin** xử lý.
_Avoid_: Lỗi thanh toán, pending review

**Mã vận đơn**:
Mã do hãng vận chuyển cấp khi **Admin** gửi hàng, kèm tên hãng, để **Khách hàng** theo dõi việc giao.
_Avoid_: Tracking number, mã giao hàng

**Mã giảm giá**:
Mã công khai do **Admin** đặt, **Khách hàng** nhập khi đặt để giảm tiền hàng (theo % có trần, hoặc số tiền cố định) hoặc được miễn **Phí ship**; mỗi **Đơn hàng** dùng tối đa một mã.
_Avoid_: Voucher, coupon, khuyến mãi

**Phiên bản chính sách**:
Một bản đã xuất bản, không sửa được nữa, của một trang chính sách của **Cửa hàng**, có số phiên bản và ngày hiệu lực.
_Avoid_: Bản sửa, revision

**Bản ghi đồng ý**:
Bằng chứng rằng **Khách hàng** đã đồng ý một nội dung (điều khoản, xử lý dữ liệu cá nhân, nhận khuyến mãi) theo một **Phiên bản chính sách** cụ thể, tại một thời điểm; rút lại đồng ý tạo bản ghi mới.
_Avoid_: Consent, log đồng ý

**Ẩn danh hoá**:
Thay thông tin liên hệ của **Khách hàng** (tên, SĐT, email, địa chỉ chi tiết) trên **Đơn hàng** bằng "Đã ẩn danh", giữ lại phần tiền và hàng; là cách **Cửa hàng** thực hiện yêu cầu xoá dữ liệu.
_Avoid_: Xoá đơn, xoá khách

**Nhận đơn**:
Trạng thái bật/tắt của **Cửa hàng**: khi tắt, website vẫn xem được nhưng **Khách hàng** không đặt được **Đơn hàng**.
_Avoid_: Mở bán, bảo trì

**Doanh thu**:
Tổng tiền của các **Đơn hàng** có **Trạng thái thanh toán** là Đã thanh toán, tính theo ngày thanh toán; đơn Đã hoàn tiền không được tính.
_Avoid_: Doanh số, tổng bán
