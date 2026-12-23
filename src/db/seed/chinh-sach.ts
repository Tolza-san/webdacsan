import type { ChinhSachMau } from "./kieu";

/**
 * Phiên bản chính sách v1 (nội dung mẫu) cho 7 trang ở mục 10.3 của đặc tả.
 * Theo đúng khung bắt buộc của từng trang; nội dung thật do chủ shop soạn trước khi vận hành.
 * Không dùng tiêu đề `#` cấp 1 vì trang tự hiện tiêu đề. Tên cửa hàng không viết cứng
 * (đặc tả 14), luôn gọi là "Cửa hàng"; thông tin pháp lý đọc từ chân trang.
 */

const GHI_CHU_MAU =
  "*Đây là nội dung mẫu để phát triển và kiểm thử, cần được chủ cửa hàng thay thế trước khi vận hành thật.*";

export const CHINH_SACH_V1: ChinhSachMau = {
  gioi_thieu: `${GHI_CHU_MAU}

## Về chúng tôi

Cửa hàng chuyên bán đặc sản khô và đóng gói của ba miền: bánh mứt, trà, cà phê, khô, mắm, gia vị và trái cây sấy. Mọi sản phẩm đều do Cửa hàng trực tiếp nhập từ cơ sở sản xuất, kiểm tra nhãn và đóng gói trước khi gửi. Trên website không có người bán nào khác.

## Danh tính

- **Chủ thể kinh doanh, người đại diện, số đăng ký kinh doanh (ngày cấp, nơi cấp) và mã số thuế** được ghi đầy đủ ở chân trang của mọi trang.
- Website đã/sẽ được thông báo với Bộ Công Thương theo quy định về thương mại điện tử.

## Địa chỉ

Địa chỉ đăng ký kinh doanh và nơi gửi hàng được ghi ở chân trang. Hiện Cửa hàng chỉ bán trực tuyến, chưa có cửa hàng trưng bày.

## Liên hệ

- **Điện thoại / Zalo**: số ở chân trang, từ 8:00 đến 20:00 hằng ngày.
- **Email**: địa chỉ ở chân trang; chúng tôi trả lời trong vòng 1 ngày làm việc.
- **Tra cứu đơn hàng**: dùng trang Tra cứu đơn hàng với Mã đơn và số điện thoại.
`,

  dieu_khoan: `${GHI_CHU_MAU}

## Phạm vi áp dụng

Điều khoản này áp dụng cho mọi giao dịch mua hàng trên website giữa Cửa hàng và khách hàng. Khi tick ô đồng ý ở bước Xem lại, khách hàng xác nhận đã đọc và đồng ý với Điều khoản này cùng Chính sách đổi trả.

## Quy trình đặt hàng

1. Chọn Đặc sản và Quy cách (hoặc Hộp quà), thêm vào giỏ.
2. Nhập thông tin người nhận: họ tên, số điện thoại, email, địa chỉ (tỉnh/thành, phường/xã, số nhà).
3. Chọn hình thức thanh toán: COD hoặc chuyển khoản VietQR.
4. Kiểm tra lại đơn ở bước **Xem lại** (giá, phí ship, tổng tiền), tick các ô đồng ý và bấm Đặt hàng.
5. Hệ thống gửi email xác nhận kèm Mã đơn và link trang đơn hàng. Đơn COD sẽ được Cửa hàng gọi xác nhận; đơn VietQR được xác nhận khi nhận đủ tiền.

Giá hiển thị đã gồm thuế. Sau khi đặt, tổng tiền của đơn không thay đổi.

## Quyền và nghĩa vụ của Cửa hàng

- Cung cấp đúng hàng, đúng Quy cách, có nhãn đầy đủ theo quy định.
- Thông báo cho khách nếu không thể giao hàng và hoàn tiền nếu khách đã thanh toán.
- Bảo vệ dữ liệu cá nhân của khách theo Chính sách bảo mật.
- Được từ chối hoặc huỷ đơn có thông tin không xác thực, có dấu hiệu gian lận.

## Quyền và nghĩa vụ của khách hàng

- Cung cấp thông tin chính xác, nhận hàng và thanh toán đúng hạn.
- Được tự huỷ đơn khi đơn còn ở trạng thái Chờ xác nhận và chưa thanh toán.
- Được đổi trả, khiếu nại theo các chính sách tương ứng.
- Đọc kỹ thông tin nhãn (thành phần, cảnh báo dị ứng) trước khi dùng.
`,

  bao_mat: `${GHI_CHU_MAU}

## Mục đích và phạm vi thu thập

Cửa hàng thu thập: họ tên, số điện thoại, email, địa chỉ giao hàng, ghi chú đơn; với tài khoản thêm sổ địa chỉ và lựa chọn nhận khuyến mãi. Khi khách nhắn tin cho Cửa hàng trên website: nội dung tin nhắn và số điện thoại hoặc email khách để lại (nếu có). Mục đích là xử lý, giao đơn, chăm sóc khách hàng, trả lời tin nhắn và (nếu khách đồng ý) gửi email khuyến mãi.

## Cách sử dụng

Dữ liệu chỉ dùng cho các mục đích trên. Website chỉ dùng cookie kỹ thuật (giỏ hàng, phiên đăng nhập, nhận ra cuộc nhắn tin của khách), không dùng pixel quảng cáo hay Google Analytics.

## Thời hạn lưu

- Thông tin liên hệ trên đơn được tự ẩn danh hoá **2 năm sau khi đơn kết thúc**.
- Dữ liệu về hàng hoá, tiền và ngày của đơn được giữ lâu dài để phục vụ kế toán.
- Tin nhắn với Cửa hàng được tự xoá **12 tháng sau tin nhắn cuối**.
- Khi khách yêu cầu xoá: tài khoản, sổ địa chỉ và tin nhắn với Cửa hàng bị xoá hẳn; thông tin liên hệ trên các đơn đã kết thúc được thay bằng "Đã ẩn danh".

## Bên được tiếp cận dữ liệu

- **Vercel** (hosting) và **Turso** (cơ sở dữ liệu).
- **Resend** (gửi email).
- **Telegram** (thông báo nội bộ, chỉ gồm Mã đơn, tên và số tiền; với tin nhắn chỉ báo có tin mới kèm email hoặc số điện thoại của khách nếu có, không gồm nội dung tin).
- **SePay** (đối soát chuyển khoản).
- **Hãng vận chuyển** (tên, số điện thoại, địa chỉ người nhận).

## Biện pháp bảo mật

Kết nối mã hoá HTTPS; chỉ quản trị viên được truy cập dữ liệu khách; đăng nhập không dùng mật khẩu (mã OTP qua email); không lưu thông tin thẻ hay tài khoản ngân hàng của khách.

## Xem, sửa, xoá dữ liệu

Gửi yêu cầu tới email ở chân trang. Theo Nghị định 356/2025/NĐ-CP, Cửa hàng **phản hồi trong 2 ngày làm việc**, cho xem hoặc sửa trong **10 ngày**, và xoá trong **20 ngày** kể từ khi nhận yêu cầu. Khách cũng có thể rút lại đồng ý nhận khuyến mãi bất cứ lúc nào.

## Kênh khiếu nại

Khiếu nại về dữ liệu cá nhân gửi qua email hoặc điện thoại ở chân trang, xử lý theo Chính sách giải quyết khiếu nại.
`,

  van_chuyen: `${GHI_CHU_MAU}

## Phí vận chuyển

Phí tính theo vùng giao (so với tỉnh gửi hàng) và cân nặng đơn (gồm 200g đóng gói):

| Vùng giao | ≤ 1kg | Mỗi 0,5kg thêm |
|---|---|---|
| Nội tỉnh | 20.000đ | 3.000đ |
| Nội miền | 30.000đ | 4.000đ |
| Liên miền | 35.000đ | 5.000đ |

- **Miễn phí vận chuyển** cho đơn có tiền hàng (sau giảm giá) từ **500.000đ**.
- Đơn nặng trên 20kg chưa đặt được trên web, vui lòng liên hệ Cửa hàng.
- Phí ship được hiện rõ ở bước Xem lại trước khi đặt; COD không thu phụ phí.

## Thời gian giao hàng

Cửa hàng đóng gói trong 1–2 ngày làm việc sau khi xác nhận đơn. Thời gian giao dự kiến: nội tỉnh 1–2 ngày, nội miền 2–3 ngày, liên miền 3–5 ngày; vùng xa hoặc hải đảo có thể lâu hơn.

## Đơn vị vận chuyển

Cửa hàng gửi qua GHN, GHTK, Viettel Post hoặc J&T. Khi đơn chuyển sang Đang giao, khách nhận email kèm Mã vận đơn và link tra cứu.

## Kiểm hàng

Khách được kiểm tra bên ngoài kiện hàng và số lượng trước khi nhận. Nếu kiện móp, rách, ướt hoặc hàng vỡ, vui lòng chụp ảnh, từ chối nhận hoặc ghi chú với nhân viên giao hàng, rồi báo cho Cửa hàng trong 48 giờ.
`,

  thanh_toan: `${GHI_CHU_MAU}

## Thanh toán khi nhận hàng (COD)

Khách trả tiền mặt cho nhân viên giao hàng. Cửa hàng sẽ gọi điện xác nhận trước khi gửi. COD không thu phụ phí.

## Chuyển khoản VietQR

- Sau khi đặt, trang đơn hàng hiện mã QR với đúng số tiền và nội dung là **Mã đơn**. Quét bằng app ngân hàng bất kỳ.
- Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự xác nhận. Khách nhận email "đã nhận thanh toán" khi tiền về.
- Nếu chuyển thiếu hoặc sai nội dung, Cửa hàng sẽ kiểm tra thủ công và liên hệ lại.

## Hạn thanh toán

Đơn VietQR cần được thanh toán trong **24 giờ** kể từ khi đặt. Quá hạn, đơn tự huỷ và hàng được trả lại kho; khách có thể đặt lại từ email thông báo huỷ.

## Hoàn tiền

- Đơn đã chuyển khoản nhưng bị huỷ (bởi Cửa hàng, hoặc tiền về sau khi đơn quá hạn) sẽ được hoàn toàn bộ số tiền đã trả.
- Cửa hàng hoàn bằng chuyển khoản vào tài khoản khách cung cấp qua email, trong vòng 3 ngày làm việc kể từ khi nhận đủ thông tin.
- Hoàn tiền do đổi trả thực hiện theo Chính sách đổi trả.
`,

  doi_tra: `${GHI_CHU_MAU}

## Điều kiện đổi trả

Cửa hàng nhận đổi hoặc trả hàng khi:

- giao sai sản phẩm, sai Quy cách hoặc thiếu hàng;
- hàng bị vỡ, rò rỉ, móp hỏng do vận chuyển;
- hàng hết hạn sử dụng, có dấu hiệu hư hỏng, mốc, biến chất khi nhận.

Vì là thực phẩm, Cửa hàng **không nhận đổi trả** vì lý do không hợp khẩu vị, hoặc hàng đã mở bao bì mà không có lỗi kể trên.

## Thời hạn

Báo cho Cửa hàng trong **48 giờ** kể từ khi nhận hàng; gửi trả hàng (nếu cần) trong 7 ngày.

## Quy trình

1. Liên hệ qua điện thoại hoặc email ở chân trang, kèm Mã đơn và ảnh/video sản phẩm, nhãn và kiện hàng.
2. Cửa hàng xác nhận trong 1 ngày làm việc và hướng dẫn gửi trả (nếu cần thu hồi).
3. Sau khi xác nhận lỗi, Cửa hàng gửi hàng thay thế hoặc hoàn tiền theo lựa chọn của khách.

## Phương thức

- **Đổi hàng**: gửi sản phẩm cùng loại thay thế; nếu hết hàng thì hoàn tiền.
- **Hoàn tiền**: chuyển khoản trong 3 ngày làm việc sau khi xác nhận, cho cả đơn COD và VietQR.

## Ai chịu phí

- Lỗi từ Cửa hàng hoặc vận chuyển: Cửa hàng chịu toàn bộ phí gửi trả và gửi lại.
- Trường hợp khác (nếu Cửa hàng đồng ý hỗ trợ): khách chịu phí vận chuyển hai chiều.
`,

  khieu_nai: `${GHI_CHU_MAU}

## Kênh tiếp nhận trực tuyến

- **Email**: địa chỉ ở chân trang (kênh chính, có lưu vết).
- **Điện thoại / Zalo**: số ở chân trang, 8:00–20:00 hằng ngày.

Vui lòng nêu Mã đơn, số điện thoại đặt hàng, nội dung khiếu nại và ảnh minh hoạ (nếu có).

## Các bước giải quyết

1. **Tiếp nhận**: Cửa hàng xác nhận đã nhận khiếu nại và cấp số theo dõi.
2. **Xác minh**: đối chiếu đơn hàng, nhật ký đơn, thông tin vận chuyển và bằng chứng khách gửi.
3. **Đề xuất phương án**: đổi hàng, hoàn tiền một phần hoặc toàn bộ, hoặc giải thích nếu khiếu nại chưa có cơ sở.
4. **Thực hiện và đóng khiếu nại** khi khách đồng ý với phương án.

## Thời hạn phản hồi và giải quyết

- Phản hồi lần đầu: trong **1 ngày làm việc** kể từ khi nhận khiếu nại.
- Giải quyết xong: trong **7 ngày làm việc**; trường hợp cần xác minh với hãng vận chuyển có thể kéo dài, Cửa hàng sẽ báo rõ lý do và thời hạn mới.
- Riêng yêu cầu về dữ liệu cá nhân áp dụng thời hạn trong Chính sách bảo mật.

## Nếu chưa đồng ý với kết quả

Khách hàng có quyền gửi yêu cầu tới cơ quan bảo vệ quyền lợi người tiêu dùng, hoặc giải quyết qua hoà giải, trọng tài, toà án theo Luật Bảo vệ quyền lợi người tiêu dùng 2023.
`,
};
