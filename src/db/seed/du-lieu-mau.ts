import type { AnhMau, DuLieuMau, HopQuaMau, NhanMau } from "./kieu";
import { coAnhThat } from "./anh-that";

/**
 * Dữ liệu mẫu cho `db:seed` (chế độ dev). Tên cơ sở sản xuất và địa chỉ trên nhãn đều là
 * hư cấu, có hậu tố "(dữ liệu mẫu)"; không dùng tên hay thương hiệu của doanh nghiệp thật.
 * Ảnh là ảnh giữ chỗ sinh bởi `pnpm data:anh-mau` (xem scripts/sinh-anh-mau.ts).
 *
 * Trường hợp biên cố ý, để test giao diện và quy tắc tính tiền:
 * - Đặc sản Ẩn: `mac-khen-tay-bac`.
 * - Địa danh chỉ có Đặc sản Ẩn (không được hiện ra ngoài): `tay-bac`.
 * - Quy cách hết hàng trong Đặc sản còn Quy cách khác: `keo-dua-ben-tre` / `hop-500g`.
 * - Đặc sản hết hàng ở mọi Quy cách: `mam-tom-chua-hue`.
 * - Sắp hết ("Chỉ còn N", tồn kho ≤ 5): `tra-sen-tay-ho`/`hop-100g` (2),
 *   `o-mai-mo-ha-noi`/`hop-500g` (3), `kho-muc-phu-quoc`/`tui-500g` (4),
 *   `hong-treo-gio-da-lat`/`hop-500g` (5).
 * - Đang giảm giá (giaGoc > giaBan): `keo-dua-ben-tre`/`hop-500g`, `banh-pia-soc-trang`/`hop-4-cai`,
 *   `tra-tan-cuong-thai-nguyen`/`hop-500g`, `kho-muc-phu-quoc`/`tui-250g`,
 *   `dau-tay-say-deo-da-lat`/`tui-200g`.
 * - Quy cách Ẩn: `banh-pia-soc-trang` / `hop-4-cai-chay`.
 * - Hàng nặng: `nuoc-mam-phu-quoc` / `can-5-lit` (5.500g) — 4 can + 200g đóng gói = 22,2kg,
 *   vượt giới hạn 20kg.
 * - Hai phía ngưỡng miễn phí ship 500.000đ: 1 hộp `me-xung-hue` (45.000đ) nằm dưới;
 *   1 hộp `tra-sen-tay-ho` (550.000đ) hoặc 1 `kho-muc-phu-quoc`/`tui-500g` (850.000đ) vượt ngưỡng.
 * - Hộp quà bị giới hạn ~2 hộp bởi thành phần sắp hết (`tra-sen-tay-ho`/`hop-100g`):
 *   `hop-qua-tet-sum-vay`.
 * - Hộp quà Ẩn: `hop-qua-da-lat`. Hộp quà nổi bật duy nhất: `hop-qua-ba-mien`.
 */

// Ảnh thật (Unsplash/Pexels, xem CREDITS.md) nếu có trong anh-that.json, không thì ảnh giữ chỗ SVG.
const dacSanAnh = (slug: string, ten: string): AnhMau[] => [
  { url: `/anh-mau/dac-san/${slug}.${coAnhThat("dac-san", slug) ? "webp" : "svg"}`, alt: ten },
  { url: `/anh-mau/dac-san/${slug}-nhan.svg`, alt: `Nhãn sản phẩm ${ten}` },
];

const hopQuaAnh = (slug: string, ten: string): AnhMau[] => [
  { url: `/anh-mau/hop-qua/${slug}.svg`, alt: ten },
];

const diaDanhAnh = (slug: string) => `/anh-mau/dia-danh/${slug}.${coAnhThat("dia-danh", slug) ? "webp" : "svg"}`;

/** Hộp quà có ảnh ghép .webp (scripts/anh-that.ts) khi mọi món trong hộp có ảnh thật. */
const datAnhHop = (h: HopQuaMau): HopQuaMau =>
  h.thanhPhan.every((t) => coAnhThat("dac-san", t.dacSan))
    ? { ...h, anh: [{ url: `/anh-mau/hop-qua/${h.slug}.webp`, alt: h.ten }] }
    : h;

/** Nhãn dùng chung phần đơn vị chịu trách nhiệm hư cấu. */
const nhan = (
  thongTin: Omit<NhanMau, "donViChiuTrachNhiem" | "diaChiDonVi">,
  coSo: string,
  diaChi: string,
): NhanMau => ({
  ...thongTin,
  donViChiuTrachNhiem: `Cơ sở sản xuất ${coSo} (dữ liệu mẫu)`,
  diaChiDonVi: `${diaChi} (địa chỉ mẫu)`,
});

export const DU_LIEU_MAU: DuLieuMau = {
  danhMuc: [
    { slug: "banh-mut-keo", ten: "Bánh & mứt kẹo", thuTu: 1 },
    { slug: "tra-ca-phe", ten: "Trà & cà phê", thuTu: 2 },
    { slug: "kho-mam", ten: "Khô & mắm", thuTu: 3 },
    { slug: "gia-vi-nuoc-cham", ten: "Gia vị & nước chấm", thuTu: 4 },
    { slug: "hat-trai-cay-say", ten: "Hạt & trái cây sấy", thuTu: 5 },
  ],

  diaDanh: [
    {
      slug: "ha-noi",
      ten: "Hà Nội",
      mien: "bac",
      moTaNgan: "Ô mai phố cổ và trà ướp sen Tây Hồ, thức quà thanh lịch của đất kinh kỳ.",
      gioiThieu:
        "Hà Nội giữ nếp ăn chơi tinh tế của người Tràng An: món quà nhỏ nhưng làm công phu, chú trọng hương vị hơn hình thức.\n\n" +
        "Những gánh hàng **ô mai** trên phố Hàng Đường, những mẻ **trà ướp sen** bên hồ Tây đã thành quà biếu quen thuộc mỗi dịp Tết và lễ.",
      anhBia: diaDanhAnh("ha-noi"),
      thuTu: 1,
    },
    {
      slug: "thai-nguyen",
      ten: "Thái Nguyên",
      mien: "bac",
      moTaNgan: "Đệ nhất danh trà, nổi tiếng với búp chè nõn tôm vùng Tân Cương.",
      gioiThieu:
        "Vùng đồi trung du Thái Nguyên có thổ nhưỡng và sương sớm hợp với cây chè, nhất là quanh Tân Cương.\n\n" +
        "Chè được hái **một tôm hai lá**, sao tay trên chảo gang để giữ màu nước xanh vàng, vị chát dịu và hậu ngọt sâu.",
      anhBia: diaDanhAnh("thai-nguyen"),
      thuTu: 2,
    },
    {
      slug: "tay-bac",
      ten: "Tây Bắc",
      mien: "bac",
      moTaNgan: "Núi rừng Sơn La, Điện Biên với gia vị mộc mạc của đồng bào Thái.",
      gioiThieu:
        "Tây Bắc là vùng núi cao nơi người Thái, người Mông giữ nhiều cách nêm nếm riêng từ cây rừng.\n\n" +
        "Hạt **mắc khén** nướng thơm, giã cùng muối ớt là linh hồn của món nướng và chẩm chéo nơi đây.",
      anhBia: diaDanhAnh("tay-bac"),
      thuTu: 3,
    },
    {
      slug: "nghe-an",
      ten: "Nghệ An",
      mien: "trung",
      moTaNgan: "Xứ Nghệ đất cày lên sỏi đá, nổi tiếng tương Nam Đàn đậm đà.",
      gioiThieu:
        "Người xứ Nghệ quen sống tằn tiện, món ăn mặn mòi mà đậm vị quê.\n\n" +
        "**Tương Nam Đàn** làm từ gạo nếp, đậu nành rang và muối, phơi nắng nhiều tháng trong chum sành, dùng chấm rau luộc, kho cá đều ngon.",
      anhBia: diaDanhAnh("nghe-an"),
      thuTu: 4,
    },
    {
      slug: "hue",
      ten: "Huế",
      mien: "trung",
      moTaNgan: "Cố đô với mè xửng, mắm ruốc và những vị mắm chua đặc trưng.",
      gioiThieu:
        "Ẩm thực Huế vừa cung đình vừa dân dã, ưa vị cay, mặn và thích bày biện tỉ mỉ.\n\n" +
        "Ngoài **mè xửng** gói giấy kiếng, người Huế còn tự hào với **mắm ruốc** và **mắm tôm chua** làm theo lối gia truyền.\n\n" +
        "Một hộp quà Huế thường đủ cả ngọt, mặn và cay, gói trọn vị của dải đất miền Trung.",
      anhBia: diaDanhAnh("hue"),
      thuTu: 5,
    },
    {
      slug: "da-lat",
      ten: "Đà Lạt",
      mien: "trung",
      moTaNgan: "Cao nguyên mát lạnh với cà phê Cầu Đất, atiso và trái cây sấy.",
      gioiThieu:
        "Khí hậu mát quanh năm giúp Đà Lạt trồng được nhiều loại cây ôn đới hiếm có ở Việt Nam.\n\n" +
        "Từ đồi **cà phê Arabica Cầu Đất** đến vườn **atiso**, **dâu tây** và **hồng treo gió**, Đà Lạt là kho quà khô cho người phương xa.",
      anhBia: diaDanhAnh("da-lat"),
      thuTu: 6,
    },
    {
      slug: "phan-thiet",
      ten: "Phan Thiết – Mũi Né",
      mien: "trung",
      moTaNgan: "Vùng biển nắng gió với cá khô một nắng và thanh long ruột đỏ.",
      gioiThieu:
        "Nắng gió quanh năm của Phan Thiết hợp để phơi khô hải sản và trồng thanh long.\n\n" +
        "Cá chỉ vàng tẩm vừa ăn, phơi trên giàn tre ven biển, cùng **thanh long sấy dẻo** là món quà mang hương vị biển và nắng.",
      anhBia: diaDanhAnh("phan-thiet"),
      thuTu: 7,
    },
    {
      slug: "soc-trang",
      ten: "Sóc Trăng",
      mien: "nam",
      moTaNgan: "Quê hương bánh pía vỏ ngàn lớp của cộng đồng người Hoa.",
      gioiThieu:
        "Sóc Trăng là nơi giao thoa văn hoá Kinh, Khmer và Hoa, thể hiện rõ trong ẩm thực.\n\n" +
        "**Bánh pía** với lớp vỏ mỏng nhiều tầng, nhân đậu xanh sầu riêng và trứng muối đã thành đặc sản không thể thiếu khi ghé vùng đất này.",
      anhBia: diaDanhAnh("soc-trang"),
      thuTu: 8,
    },
    {
      slug: "ben-tre",
      ten: "Bến Tre",
      mien: "nam",
      moTaNgan: "Xứ dừa miền Tây với kẹo dừa dẻo thơm và dừa sấy giòn.",
      gioiThieu:
        "Bến Tre nằm giữa các nhánh sông Tiền, phủ xanh bởi những rặng dừa bạt ngàn.\n\n" +
        "Từ trái dừa, người dân làm ra **kẹo dừa**, **dừa sấy** và nhiều món quà mộc mạc mang vị béo ngọt rất riêng.",
      anhBia: diaDanhAnh("ben-tre"),
      thuTu: 9,
    },
    {
      slug: "phu-quoc",
      ten: "Phú Quốc",
      mien: "nam",
      moTaNgan: "Đảo ngọc với nước mắm cá cơm, tiêu và mực khô thơm ngon.",
      gioiThieu:
        "Phú Quốc nổi tiếng với nghề làm **nước mắm** từ cá cơm than ủ trong thùng gỗ suốt nhiều tháng.\n\n" +
        "Đảo còn có những vườn **tiêu** cay nồng và nghề phơi **mực khô** từ mực câu đánh bắt quanh đảo.",
      anhBia: diaDanhAnh("phu-quoc"),
      thuTu: 10,
    },
  ],

  dacSan: [
    // ── Bánh & mứt kẹo ─────────────────────────────────────────────
    {
      slug: "keo-dua-ben-tre",
      ten: "Kẹo dừa Bến Tre",
      diaDanh: "ben-tre",
      danhMuc: "banh-mut-keo",
      cauChuyen:
        "Kẹo được nấu từ nước cốt dừa tươi và mạch nha trong chảo lớn, khuấy tay liên tục cho tới khi sánh dẻo. " +
        "Sau đó kẹo được cán, cắt và gói bằng lớp bánh tráng mỏng ăn được. " +
        "Vị béo của dừa, thơm của lá dứa làm nên món quà quen thuộc của xứ dừa.",
      trangThai: "dang_ban",
      thuTu: 1,
      nhan: nhan(
        {
          tenHangHoa: "Kẹo dừa lá dứa",
          thanhPhan: "Nước cốt dừa (45%), đường mía, mạch nha, lá dứa, bánh tráng gạo.",
          xuatXu: "Việt Nam (Bến Tre)",
          hanSuDung: "6 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp. Bóc lớp giấy ngoài, ăn được lớp bánh tráng bên trong.",
          huongDanBaoQuan: "Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Đậy kín sau khi mở.",
          thongTinDinhDuong: "Trong 100g: năng lượng khoảng 420 kcal; chất béo 14g; carbohydrate 72g.",
        },
        "Kẹo dừa Xứ Dừa",
        "Số 15 đường Mẫu, phường An Hội, tỉnh Vĩnh Long",
      ),
      anh: dacSanAnh("keo-dua-ben-tre", "Kẹo dừa Bến Tre"),
      quyCach: [
        { slug: "tui-250g", ten: "Túi 250g", khoiLuongTinh: "250g", giaBan: 45000, canNangGram: 280, tonKho: 40 },
        {
          slug: "hop-500g",
          ten: "Hộp 500g",
          khoiLuongTinh: "500g",
          giaBan: 85000,
          giaGoc: 95000,
          canNangGram: 570,
          tonKho: 0,
        },
      ],
    },
    {
      slug: "banh-pia-soc-trang",
      ten: "Bánh pía Sóc Trăng",
      diaDanh: "soc-trang",
      danhMuc: "banh-mut-keo",
      cauChuyen:
        "Lớp vỏ bánh được cán gấp nhiều lần với mỡ để khi nướng tách thành từng tầng mỏng. " +
        "Nhân đậu xanh sên kỹ cùng sầu riêng chín và lòng đỏ trứng muối, ngọt vừa phải. " +
        "Bánh ngon nhất khi dùng cùng ấm trà nóng.",
      trangThai: "dang_ban",
      thuTu: 2,
      nhan: nhan(
        {
          tenHangHoa: "Bánh pía nhân đậu xanh sầu riêng trứng muối",
          thanhPhan:
            "Bột mì, đậu xanh, đường, sầu riêng (8%), trứng vịt muối, mỡ heo, dầu thực vật, muối.",
          xuatXu: "Việt Nam (Sóc Trăng)",
          hanSuDung: "3 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp. Có thể hâm nóng bằng lò nướng 2–3 phút để vỏ giòn hơn.",
          huongDanBaoQuan: "Bảo quản nơi khô ráo, thoáng mát. Sau khi mở túi nên dùng hết trong 3 ngày.",
          canhBao: "Sản phẩm có chứa gluten (lúa mì) và trứng.",
        },
        "Bánh pía Ngàn Lớp",
        "Số 8 đường Mẫu, phường Phú Lợi, thành phố Cần Thơ",
      ),
      anh: dacSanAnh("banh-pia-soc-trang", "Bánh pía Sóc Trăng"),
      quyCach: [
        {
          slug: "hop-4-cai",
          ten: "Hộp 4 cái",
          khoiLuongTinh: "400g",
          giaBan: 70000,
          giaGoc: 80000,
          canNangGram: 460,
          tonKho: 25,
        },
        {
          slug: "hop-4-cai-chay",
          ten: "Hộp 4 cái (chay, không trứng)",
          khoiLuongTinh: "400g",
          giaBan: 65000,
          canNangGram: 460,
          tonKho: 10,
          trangThai: "an",
        },
      ],
    },
    {
      slug: "me-xung-hue",
      ten: "Mè xửng Huế",
      diaDanh: "hue",
      danhMuc: "banh-mut-keo",
      cauChuyen:
        "Mè xửng là kẹo mạch nha dẻo, trộn đậu phộng rang và phủ kín mè vàng hai mặt. " +
        "Từng miếng được gói trong giấy kiếng nhiều màu, gợi nhớ những gánh quà trên cầu Trường Tiền. " +
        "Kẹo dẻo, không dính răng, ngọt thanh.",
      trangThai: "dang_ban",
      thuTu: 3,
      nhan: nhan(
        {
          tenHangHoa: "Kẹo mè xửng",
          thanhPhan: "Mạch nha, đường, mè trắng rang (20%), đậu phộng rang, bột năng.",
          xuatXu: "Việt Nam (Huế)",
          hanSuDung: "6 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp, ngon hơn khi uống kèm trà.",
          huongDanBaoQuan: "Nơi khô ráo, nhiệt độ dưới 30°C, tránh ánh nắng trực tiếp.",
          canhBao: "Có chứa đậu phộng và mè.",
        },
        "Kẹo Cố Đô",
        "Số 21 đường Mẫu, phường Thuận Hóa, thành phố Huế",
      ),
      anh: dacSanAnh("me-xung-hue", "Mè xửng Huế"),
      quyCach: [
        { slug: "hop-250g", ten: "Hộp 250g", khoiLuongTinh: "250g", giaBan: 45000, canNangGram: 290, tonKho: 50 },
      ],
    },
    {
      slug: "o-mai-mo-ha-noi",
      ten: "Ô mai mơ gừng Hà Nội",
      diaDanh: "ha-noi",
      danhMuc: "banh-mut-keo",
      cauChuyen:
        "Mơ chín được ngâm muối, phơi nắng rồi sên nhiều lần với đường và gừng tươi. " +
        "Miếng ô mai mềm, chua ngọt hài hoà và ấm nồng vị gừng. " +
        "Đây là thức quà quen thuộc trong khay bánh kẹo ngày Tết của người Hà Nội.",
      trangThai: "dang_ban",
      thuTu: 4,
      nhan: nhan(
        {
          tenHangHoa: "Ô mai mơ gừng",
          thanhPhan: "Quả mơ (60%), đường, gừng tươi, cam thảo, muối.",
          xuatXu: "Việt Nam (Hà Nội)",
          hanSuDung: "9 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp, ngậm từng quả.",
          huongDanBaoQuan: "Đậy kín nắp sau khi dùng, để nơi khô mát. Không để trong ngăn đá.",
        },
        "Ô mai Phố Cổ",
        "Số 36 phố Mẫu, phường Hoàn Kiếm, thành phố Hà Nội",
      ),
      anh: dacSanAnh("o-mai-mo-ha-noi", "Ô mai mơ gừng Hà Nội"),
      quyCach: [
        { slug: "hop-300g", ten: "Hộp 300g", khoiLuongTinh: "300g", giaBan: 95000, canNangGram: 360, tonKho: 20 },
        { slug: "hop-500g", ten: "Hộp 500g", khoiLuongTinh: "500g", giaBan: 150000, canNangGram: 580, tonKho: 3 },
      ],
    },

    // ── Trà & cà phê ───────────────────────────────────────────────
    {
      slug: "tra-tan-cuong-thai-nguyen",
      ten: "Trà nõn tôm Tân Cương",
      diaDanh: "thai-nguyen",
      danhMuc: "tra-ca-phe",
      cauChuyen:
        "Búp chè một tôm hai lá được hái lúc sáng sớm trên đồi Tân Cương. " +
        "Chè được vò và sao tay trên chảo gang để cánh xoăn, có lớp tuyết trắng mờ. " +
        "Nước trà xanh vàng, vị chát dịu và hậu ngọt kéo dài.",
      trangThai: "dang_ban",
      thuTu: 1,
      nhan: nhan(
        {
          tenHangHoa: "Chè xanh nõn tôm",
          thanhPhan: "100% búp chè xanh (Camellia sinensis).",
          xuatXu: "Việt Nam (Thái Nguyên)",
          hanSuDung: "18 tháng kể từ ngày sản xuất",
          huongDanSuDung:
            "Tráng ấm bằng nước sôi, cho 5–7g trà vào ấm, rót nước 80–85°C, hãm 1–2 phút rồi rót ra chén.",
          huongDanBaoQuan: "Đựng trong hũ kín, để nơi khô mát, tránh mùi lạ và ánh nắng.",
        },
        "Chè Đồi Sương",
        "Xóm Mẫu, xã Tân Cương, tỉnh Thái Nguyên",
      ),
      anh: dacSanAnh("tra-tan-cuong-thai-nguyen", "Trà nõn tôm Tân Cương"),
      quyCach: [
        { slug: "goi-100g", ten: "Gói 100g", khoiLuongTinh: "100g", giaBan: 65000, canNangGram: 120, tonKho: 60 },
        { slug: "goi-200g", ten: "Gói 200g", khoiLuongTinh: "200g", giaBan: 120000, canNangGram: 230, tonKho: 35 },
        {
          slug: "hop-500g",
          ten: "Hộp thiếc 500g",
          khoiLuongTinh: "500g",
          giaBan: 280000,
          giaGoc: 320000,
          canNangGram: 650,
          tonKho: 10,
        },
      ],
    },
    {
      slug: "tra-sen-tay-ho",
      ten: "Trà ướp sen Tây Hồ",
      diaDanh: "ha-noi",
      danhMuc: "tra-ca-phe",
      cauChuyen:
        "Mỗi mẻ trà được ướp với gạo sen lấy từ hàng trăm bông sen Bách Diệp hái lúc rạng sáng. " +
        "Trà và gạo sen ủ xen lớp, sấy nhẹ rồi lặp lại nhiều lần để hương sen thấm sâu. " +
        "Số lượng mỗi mùa rất ít, thường chỉ làm vào tháng 5 đến tháng 7.",
      trangThai: "dang_ban",
      thuTu: 2,
      nhan: nhan(
        {
          tenHangHoa: "Chè xanh ướp hoa sen",
          thanhPhan: "Chè xanh (95%), gạo hoa sen (5%).",
          xuatXu: "Việt Nam (Hà Nội)",
          hanSuDung: "12 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng 5g trà cho ấm 150ml, nước 85°C, hãm 1 phút. Pha được 3–4 nước.",
          huongDanBaoQuan: "Giữ kín trong hộp, để nơi khô mát. Không để chung với đồ có mùi mạnh.",
        },
        "Trà Sen Hồ Tây",
        "Ngõ Mẫu, phường Tây Hồ, thành phố Hà Nội",
      ),
      anh: dacSanAnh("tra-sen-tay-ho", "Trà ướp sen Tây Hồ"),
      quyCach: [
        { slug: "hop-100g", ten: "Hộp sơn mài 100g", khoiLuongTinh: "100g", giaBan: 550000, canNangGram: 300, tonKho: 2 },
      ],
    },
    {
      slug: "ca-phe-cau-dat",
      ten: "Cà phê Arabica Cầu Đất",
      diaDanh: "da-lat",
      danhMuc: "tra-ca-phe",
      cauChuyen:
        "Cà phê Arabica trồng ở độ cao khoảng 1.500m tại Cầu Đất, chỉ hái quả chín đỏ. " +
        "Hạt được sơ chế ướt và rang mộc ở mức vừa, không tẩm bơ hay hương liệu. " +
        "Ly cà phê có vị chua thanh, hương trái cây và hậu ngọt nhẹ.",
      trangThai: "dang_ban",
      thuTu: 3,
      nhan: nhan(
        {
          tenHangHoa: "Cà phê Arabica rang xay",
          thanhPhan: "100% hạt cà phê Arabica rang mộc.",
          xuatXu: "Việt Nam (Lâm Đồng)",
          hanSuDung: "12 tháng kể từ ngày rang",
          huongDanSuDung: "Pha phin: 20–25g cà phê với 60–80ml nước 92–96°C. Cũng dùng được cho pour-over.",
          huongDanBaoQuan: "Gấp kín miệng túi có van, để nơi khô mát. Nên dùng hết trong 1 tháng sau khi mở.",
          soTuCongBo: "01/MẪU/2026 (số mẫu, không có thật)",
        },
        "Cà phê Đồi Mây",
        "Thôn Mẫu, xã Xuân Trường, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("ca-phe-cau-dat", "Cà phê Arabica Cầu Đất"),
      quyCach: [
        { slug: "goi-250g", ten: "Gói 250g", khoiLuongTinh: "250g", giaBan: 120000, canNangGram: 270, tonKho: 30 },
        { slug: "goi-500g", ten: "Gói 500g", khoiLuongTinh: "500g", giaBan: 220000, canNangGram: 530, tonKho: 18 },
        { slug: "goi-1kg", ten: "Gói 1kg", khoiLuongTinh: "1kg", giaBan: 420000, canNangGram: 1040, tonKho: 8 },
      ],
    },
    {
      slug: "tra-atiso-da-lat",
      ten: "Trà atiso túi lọc Đà Lạt",
      diaDanh: "da-lat",
      danhMuc: "tra-ca-phe",
      cauChuyen:
        "Bông, lá và thân atiso được thái lát, sấy khô rồi xay vừa để đóng túi lọc. " +
        "Trà có vị ngọt nhẹ, hơi đắng ở hậu, uống nóng hay lạnh đều thanh mát. " +
        "Người Đà Lạt quen pha atiso thay nước uống hằng ngày.",
      trangThai: "dang_ban",
      thuTu: 4,
      nhan: nhan(
        {
          tenHangHoa: "Trà atiso túi lọc",
          thanhPhan: "Bông atiso (50%), lá atiso, thân và rễ atiso.",
          xuatXu: "Việt Nam (Lâm Đồng)",
          hanSuDung: "24 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Ngâm 1 túi lọc trong 150–200ml nước sôi 3–5 phút.",
          huongDanBaoQuan: "Để nơi khô ráo, đóng kín hộp sau khi dùng.",
          canhBao: "Phụ nữ có thai nên hỏi ý kiến bác sĩ trước khi dùng thường xuyên.",
        },
        "Atiso Cao Nguyên",
        "Số 5 đường Mẫu, phường Lâm Viên – Đà Lạt, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("tra-atiso-da-lat", "Trà atiso túi lọc Đà Lạt"),
      quyCach: [
        { slug: "hop-50-tui", ten: "Hộp 50 túi lọc", khoiLuongTinh: "100g (50 túi × 2g)", giaBan: 55000, canNangGram: 180, tonKho: 45 },
      ],
    },

    // ── Khô & mắm ──────────────────────────────────────────────────
    {
      slug: "kho-muc-phu-quoc",
      ten: "Mực khô Phú Quốc",
      diaDanh: "phu-quoc",
      danhMuc: "kho-mam",
      cauChuyen:
        "Mực ống câu quanh đảo được làm sạch ngay trên thuyền rồi phơi trên giàn lưới dưới nắng gió biển. " +
        "Mực khô dày thịt, ngọt tự nhiên, không tẩm phẩm màu. " +
        "Nướng than hồng, xé sợi chấm tương ớt là món nhắm khó quên.",
      trangThai: "dang_ban",
      thuTu: 1,
      nhan: nhan(
        {
          tenHangHoa: "Mực ống khô",
          thanhPhan: "100% mực ống.",
          xuatXu: "Việt Nam (Phú Quốc)",
          hanSuDung: "6 tháng kể từ ngày đóng gói",
          huongDanSuDung: "Nướng than hoặc nồi chiên không dầu 3–5 phút, xé sợi, chấm tương ớt.",
          huongDanBaoQuan: "Bảo quản ngăn mát tủ lạnh (0–5°C) hoặc ngăn đá để giữ lâu hơn.",
          canhBao: "Người dị ứng hải sản không nên dùng.",
        },
        "Hải sản khô Đảo Ngọc",
        "Tổ Mẫu, đặc khu Phú Quốc, tỉnh An Giang",
      ),
      anh: dacSanAnh("kho-muc-phu-quoc", "Mực khô Phú Quốc"),
      quyCach: [
        {
          slug: "tui-250g",
          ten: "Túi 250g",
          khoiLuongTinh: "250g",
          giaBan: 450000,
          giaGoc: 490000,
          canNangGram: 280,
          tonKho: 15,
        },
        { slug: "tui-500g", ten: "Túi 500g", khoiLuongTinh: "500g", giaBan: 850000, canNangGram: 540, tonKho: 4 },
      ],
    },
    {
      slug: "mam-ruoc-hue",
      ten: "Mắm ruốc Huế",
      diaDanh: "hue",
      danhMuc: "kho-mam",
      cauChuyen:
        "Ruốc biển vùng Thuận An được ướp muối, phơi nắng và ủ trong chum đến khi lên màu tím hồng. " +
        "Mắm ruốc thơm, mặn mòi, là gia vị không thể thiếu của bún bò Huế. " +
        "Dùng để kho, xào sả ớt hay pha nước chấm thịt luộc.",
      trangThai: "dang_ban",
      thuTu: 2,
      nhan: nhan(
        {
          tenHangHoa: "Mắm ruốc",
          thanhPhan: "Ruốc biển (80%), muối.",
          xuatXu: "Việt Nam (Huế)",
          hanSuDung: "12 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng nêm bún bò, kho thịt, hoặc pha với đường, chanh, ớt, tỏi làm nước chấm.",
          huongDanBaoQuan: "Đậy kín nắp, để nơi thoáng mát. Sau khi mở nên để ngăn mát tủ lạnh.",
          canhBao: "Có chứa giáp xác.",
        },
        "Mắm Thuận An",
        "Thôn Mẫu, phường Thuận An, thành phố Huế",
      ),
      anh: dacSanAnh("mam-ruoc-hue", "Mắm ruốc Huế"),
      quyCach: [
        { slug: "hu-400g", ten: "Hũ 400g", khoiLuongTinh: "400g", giaBan: 65000, canNangGram: 620, tonKho: 18 },
      ],
    },
    {
      slug: "mam-tom-chua-hue",
      ten: "Mắm tôm chua Huế",
      diaDanh: "hue",
      danhMuc: "kho-mam",
      cauChuyen:
        "Tôm đất tươi được ngâm rượu, trộn cơm nếp, riềng, tỏi, ớt và măng đu đủ rồi ủ chua tự nhiên. " +
        "Mắm có màu đỏ cam, vị chua cay mặn ngọt hoà quyện. " +
        "Ăn kèm thịt ba chỉ luộc, rau sống và chuối chát là đúng điệu Huế.",
      trangThai: "dang_ban",
      thuTu: 3,
      nhan: nhan(
        {
          tenHangHoa: "Mắm tôm chua",
          thanhPhan: "Tôm đất (45%), cơm nếp, đu đủ xanh, riềng, tỏi, ớt, đường, muối, rượu trắng.",
          xuatXu: "Việt Nam (Huế)",
          hanSuDung: "3 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp với thịt luộc, rau sống, chuối chát.",
          huongDanBaoQuan: "Bảo quản ngăn mát tủ lạnh 0–5°C. Dùng muỗng sạch, khô khi lấy mắm.",
          canhBao: "Có chứa giáp xác và cồn từ quá trình lên men.",
        },
        "Mắm Cố Đô",
        "Kiệt Mẫu, phường Phú Xuân, thành phố Huế",
      ),
      anh: dacSanAnh("mam-tom-chua-hue", "Mắm tôm chua Huế"),
      quyCach: [
        { slug: "hu-250g", ten: "Hũ 250g", khoiLuongTinh: "250g", giaBan: 55000, canNangGram: 420, tonKho: 0 },
        { slug: "hu-500g", ten: "Hũ 500g", khoiLuongTinh: "500g", giaBan: 95000, canNangGram: 760, tonKho: 0 },
      ],
    },
    {
      slug: "kho-ca-chi-vang-phan-thiet",
      ten: "Khô cá chỉ vàng Phan Thiết",
      diaDanh: "phan-thiet",
      danhMuc: "kho-mam",
      cauChuyen:
        "Cá chỉ vàng được lọc xương, tẩm gia vị vừa ăn và phơi một nắng ven biển Phan Thiết. " +
        "Thịt cá dai mềm, ngọt, có vị cay nhẹ. " +
        "Nướng sơ hoặc chiên vàng, ăn kèm bia hay cơm trắng đều hợp.",
      trangThai: "dang_ban",
      thuTu: 4,
      nhan: nhan(
        {
          tenHangHoa: "Khô cá chỉ vàng tẩm gia vị",
          thanhPhan: "Cá chỉ vàng (90%), đường, muối, ớt, bột ngọt (E621).",
          xuatXu: "Việt Nam (Phan Thiết)",
          hanSuDung: "4 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Nướng than hoặc chiên ngập dầu 1–2 phút, xé nhỏ dùng ngay.",
          huongDanBaoQuan: "Bảo quản ngăn mát tủ lạnh hoặc ngăn đá.",
          canhBao: "Người dị ứng cá không nên dùng.",
        },
        "Khô cá Mũi Né",
        "Khu phố Mẫu, phường Mũi Né, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("kho-ca-chi-vang-phan-thiet", "Khô cá chỉ vàng Phan Thiết"),
      quyCach: [
        { slug: "tui-500g", ten: "Túi 500g", khoiLuongTinh: "500g", giaBan: 160000, canNangGram: 540, tonKho: 22 },
        { slug: "tui-1kg", ten: "Túi 1kg", khoiLuongTinh: "1kg", giaBan: 300000, canNangGram: 1060, tonKho: 9 },
      ],
    },

    // ── Gia vị & nước chấm ─────────────────────────────────────────
    {
      slug: "nuoc-mam-phu-quoc",
      ten: "Nước mắm cá cơm Phú Quốc 40 độ đạm",
      diaDanh: "phu-quoc",
      danhMuc: "gia-vi-nuoc-cham",
      cauChuyen:
        "Cá cơm than tươi được trộn muối ngay khi lên bờ và ủ chượp trong thùng gỗ bời lời 12 tháng. " +
        "Nước mắm nhỉ đầu tiên có màu cánh gián, thơm dịu và hậu ngọt. " +
        "Can 5 lít dành cho gia đình đông người hoặc quán ăn.",
      trangThai: "dang_ban",
      thuTu: 1,
      nhan: nhan(
        {
          tenHangHoa: "Nước mắm cá cơm 40 độ đạm",
          thanhPhan: "Cá cơm (70%), muối biển (30%). Độ đạm 40°N.",
          xuatXu: "Việt Nam (Phú Quốc)",
          hanSuDung: "36 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng chấm trực tiếp, pha nước chấm hoặc nêm nếm món ăn.",
          huongDanBaoQuan:
            "Đậy kín nắp, để nơi thoáng mát, tránh ánh nắng. Có thể xuất hiện tinh thể muối tự nhiên, không ảnh hưởng chất lượng.",
          thongTinDinhDuong: "Trong 100ml: đạm tổng số 40g; natri khoảng 9.000mg.",
          soTuCongBo: "02/MẪU/2026 (số mẫu, không có thật)",
        },
        "Nước mắm Thùng Gỗ",
        "Tổ Mẫu, đặc khu Phú Quốc, tỉnh An Giang",
      ),
      anh: dacSanAnh("nuoc-mam-phu-quoc", "Nước mắm cá cơm Phú Quốc 40 độ đạm"),
      quyCach: [
        { slug: "chai-500ml", ten: "Chai thuỷ tinh 500ml", khoiLuongTinh: "500ml", giaBan: 120000, canNangGram: 850, tonKho: 30 },
        { slug: "chai-1-lit", ten: "Chai 1 lít", khoiLuongTinh: "1 lít", giaBan: 210000, canNangGram: 1400, tonKho: 12 },
        { slug: "can-5-lit", ten: "Can 5 lít", khoiLuongTinh: "5 lít", giaBan: 850000, canNangGram: 5500, tonKho: 10 },
      ],
    },
    {
      slug: "tieu-den-phu-quoc",
      ten: "Tiêu đen Phú Quốc",
      diaDanh: "phu-quoc",
      danhMuc: "gia-vi-nuoc-cham",
      cauChuyen:
        "Tiêu trồng trên đất đỏ ven núi của đảo, được hái khi chùm có vài hạt chín đỏ. " +
        "Hạt phơi nắng tự nhiên đến khi đen nhăn, chắc và cay nồng. " +
        "Xay ngay trước khi dùng để giữ trọn mùi thơm.",
      trangThai: "dang_ban",
      thuTu: 2,
      nhan: nhan(
        {
          tenHangHoa: "Hạt tiêu đen",
          thanhPhan: "100% hạt tiêu đen (Piper nigrum).",
          xuatXu: "Việt Nam (Phú Quốc)",
          hanSuDung: "24 tháng kể từ ngày đóng gói",
          huongDanSuDung: "Xay hoặc giã trước khi dùng để ướp, nêm và rắc lên món ăn.",
          huongDanBaoQuan: "Đựng hũ kín, để nơi khô ráo, tránh ẩm.",
        },
        "Tiêu Vườn Đảo",
        "Ấp Mẫu, đặc khu Phú Quốc, tỉnh An Giang",
      ),
      anh: dacSanAnh("tieu-den-phu-quoc", "Tiêu đen Phú Quốc"),
      quyCach: [
        { slug: "goi-100g", ten: "Gói 100g", khoiLuongTinh: "100g", giaBan: 40000, canNangGram: 115, tonKho: 70 },
        { slug: "hu-250g", ten: "Hũ 250g", khoiLuongTinh: "250g", giaBan: 90000, canNangGram: 380, tonKho: 25 },
      ],
    },
    {
      slug: "tuong-nam-dan",
      ten: "Tương Nam Đàn",
      diaDanh: "nghe-an",
      danhMuc: "gia-vi-nuoc-cham",
      cauChuyen:
        "Gạo nếp được ủ mốc vàng, trộn với đậu nành rang xay và nước muối rồi phơi trong chum sành. " +
        "Tương phơi đủ nắng từ ba tháng trở lên mới đạt màu nâu đỏ, sánh và ngọt hậu. " +
        "Chấm rau muống luộc, kho cá hay om cà đều đậm vị xứ Nghệ.",
      trangThai: "dang_ban",
      thuTu: 3,
      nhan: nhan(
        {
          tenHangHoa: "Tương đậu nành",
          thanhPhan: "Đậu nành (40%), gạo nếp (30%), muối, nước.",
          xuatXu: "Việt Nam (Nghệ An)",
          hanSuDung: "12 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Lắc đều trước khi dùng. Dùng chấm rau luộc, thịt luộc hoặc kho, om món ăn.",
          huongDanBaoQuan: "Để nơi thoáng mát. Sau khi mở, đậy kín và để ngăn mát tủ lạnh.",
          canhBao: "Có chứa đậu nành.",
        },
        "Tương Chum Sành",
        "Xóm Mẫu, xã Nam Đàn, tỉnh Nghệ An",
      ),
      anh: dacSanAnh("tuong-nam-dan", "Tương Nam Đàn"),
      quyCach: [
        { slug: "chai-500ml", ten: "Chai 500ml", khoiLuongTinh: "500ml", giaBan: 35000, canNangGram: 650, tonKho: 40 },
        { slug: "binh-1-lit", ten: "Bình 1 lít", khoiLuongTinh: "1 lít", giaBan: 60000, canNangGram: 1200, tonKho: 15 },
      ],
    },
    {
      slug: "mac-khen-tay-bac",
      ten: "Mắc khén Tây Bắc",
      diaDanh: "tay-bac",
      danhMuc: "gia-vi-nuoc-cham",
      cauChuyen:
        "Mắc khén là hạt tiêu rừng mọc trên núi đá vôi, được đồng bào Thái thu hái vào cuối thu. " +
        "Hạt nướng sơ cho dậy mùi rồi giã nhỏ, có vị tê cay và thơm như vỏ quýt. " +
        "Đây là gia vị chính của chẩm chéo và các món nướng Tây Bắc.",
      trangThai: "an",
      thuTu: 4,
      nhan: nhan(
        {
          tenHangHoa: "Hạt mắc khén khô",
          thanhPhan: "100% hạt mắc khén (Zanthoxylum rhetsa).",
          xuatXu: "Việt Nam (Sơn La)",
          hanSuDung: "12 tháng kể từ ngày đóng gói",
          huongDanSuDung: "Rang hoặc nướng sơ hạt, giã nhỏ, dùng ướp thịt nướng hoặc pha chẩm chéo.",
          huongDanBaoQuan: "Để nơi khô ráo, đóng kín túi sau khi dùng.",
        },
        "Gia vị Núi Rừng",
        "Bản Mẫu, xã Mường La, tỉnh Sơn La",
      ),
      anh: dacSanAnh("mac-khen-tay-bac", "Mắc khén Tây Bắc"),
      quyCach: [
        { slug: "goi-100g", ten: "Gói 100g", khoiLuongTinh: "100g", giaBan: 60000, canNangGram: 120, tonKho: 30 },
      ],
    },

    // ── Hạt & trái cây sấy ─────────────────────────────────────────
    {
      slug: "dau-tay-say-deo-da-lat",
      ten: "Dâu tây sấy dẻo Đà Lạt",
      diaDanh: "da-lat",
      danhMuc: "hat-trai-cay-say",
      cauChuyen:
        "Dâu tây chín được chọn trái đều, ngâm đường nhẹ rồi sấy lạnh ở nhiệt độ thấp. " +
        "Miếng dâu giữ màu đỏ tự nhiên, dẻo, chua ngọt. " +
        "Món ăn vặt hợp với trẻ nhỏ và dùng kèm sữa chua, ngũ cốc.",
      trangThai: "dang_ban",
      thuTu: 1,
      nhan: nhan(
        {
          tenHangHoa: "Dâu tây sấy dẻo",
          thanhPhan: "Dâu tây (85%), đường, chất điều chỉnh độ acid (axit citric).",
          xuatXu: "Việt Nam (Lâm Đồng)",
          hanSuDung: "12 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp hoặc ăn kèm sữa chua, ngũ cốc.",
          huongDanBaoQuan: "Nơi khô ráo, thoáng mát. Sau khi mở túi, kéo kín khoá zip.",
        },
        "Nông sản Phố Sương",
        "Số 9 đường Mẫu, phường Xuân Hương – Đà Lạt, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("dau-tay-say-deo-da-lat", "Dâu tây sấy dẻo Đà Lạt"),
      quyCach: [
        {
          slug: "tui-200g",
          ten: "Túi zip 200g",
          khoiLuongTinh: "200g",
          giaBan: 75000,
          giaGoc: 89000,
          canNangGram: 220,
          tonKho: 35,
        },
        { slug: "tui-500g", ten: "Túi zip 500g", khoiLuongTinh: "500g", giaBan: 170000, canNangGram: 530, tonKho: 14 },
      ],
    },
    {
      slug: "hong-treo-gio-da-lat",
      ten: "Hồng treo gió Đà Lạt",
      diaDanh: "da-lat",
      danhMuc: "hat-trai-cay-say",
      cauChuyen:
        "Học theo cách làm hoshigaki của Nhật, quả hồng được gọt vỏ, treo dưới hiên nhà trong gió lạnh khoảng một tháng. " +
        "Mỗi ngày người làm xoa bóp quả để thịt mềm đều, lớp đường tự kết tinh trắng ngoài vỏ. " +
        "Hồng dẻo, ngọt thanh, không thêm đường.",
      trangThai: "dang_ban",
      thuTu: 2,
      nhan: nhan(
        {
          tenHangHoa: "Hồng sấy treo gió",
          thanhPhan: "100% quả hồng.",
          xuatXu: "Việt Nam (Lâm Đồng)",
          hanSuDung: "6 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp, cắt lát mỏng dùng với trà.",
          huongDanBaoQuan: "Bảo quản ngăn mát tủ lạnh để giữ độ dẻo.",
        },
        "Hồng Gió Lạnh",
        "Thôn Mẫu, xã Đơn Dương, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("hong-treo-gio-da-lat", "Hồng treo gió Đà Lạt"),
      quyCach: [
        { slug: "hop-250g", ten: "Hộp 250g", khoiLuongTinh: "250g", giaBan: 130000, canNangGram: 300, tonKho: 16 },
        { slug: "hop-500g", ten: "Hộp 500g", khoiLuongTinh: "500g", giaBan: 250000, canNangGram: 580, tonKho: 5 },
      ],
    },
    {
      slug: "dua-say-ben-tre",
      ten: "Dừa sấy giòn Bến Tre",
      diaDanh: "ben-tre",
      danhMuc: "hat-trai-cay-say",
      cauChuyen:
        "Cơm dừa khô được bào thành lát mỏng, sấy đến khi vàng giòn. " +
        "Vị béo bùi của dừa, ngọt nhẹ, ăn hoài không ngán. " +
        "Có thể rắc lên chè, sữa chua hay ăn thay bánh snack.",
      trangThai: "dang_ban",
      thuTu: 3,
      nhan: nhan(
        {
          tenHangHoa: "Dừa sấy giòn",
          thanhPhan: "Cơm dừa (90%), đường, muối.",
          xuatXu: "Việt Nam (Bến Tre)",
          hanSuDung: "9 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp hoặc rắc lên món tráng miệng.",
          huongDanBaoQuan: "Nơi khô ráo, tránh ẩm. Kéo kín khoá zip sau khi mở.",
        },
        "Kẹo dừa Xứ Dừa",
        "Số 15 đường Mẫu, phường An Hội, tỉnh Vĩnh Long",
      ),
      anh: dacSanAnh("dua-say-ben-tre", "Dừa sấy giòn Bến Tre"),
      quyCach: [
        { slug: "tui-150g", ten: "Túi 150g", khoiLuongTinh: "150g", giaBan: 35000, canNangGram: 170, tonKho: 55 },
      ],
    },
    {
      slug: "thanh-long-say-phan-thiet",
      ten: "Thanh long ruột đỏ sấy dẻo",
      diaDanh: "phan-thiet",
      danhMuc: "hat-trai-cay-say",
      cauChuyen:
        "Thanh long ruột đỏ từ vườn quanh Phan Thiết được thái lát và sấy dẻo ở nhiệt độ thấp. " +
        "Lát thanh long giữ màu hồng tím đẹp mắt, ngọt dịu, có hạt giòn li ti. " +
        "Không dùng phẩm màu, màu sắc hoàn toàn tự nhiên.",
      trangThai: "dang_ban",
      thuTu: 4,
      nhan: nhan(
        {
          tenHangHoa: "Thanh long ruột đỏ sấy dẻo",
          thanhPhan: "Thanh long ruột đỏ (90%), đường.",
          xuatXu: "Việt Nam (Phan Thiết)",
          hanSuDung: "12 tháng kể từ ngày sản xuất",
          huongDanSuDung: "Dùng trực tiếp.",
          huongDanBaoQuan: "Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
        },
        "Trái cây sấy Nắng Gió",
        "Thôn Mẫu, xã Hàm Thuận, tỉnh Lâm Đồng",
      ),
      anh: dacSanAnh("thanh-long-say-phan-thiet", "Thanh long ruột đỏ sấy dẻo"),
      quyCach: [
        { slug: "tui-250g", ten: "Túi 250g", khoiLuongTinh: "250g", giaBan: 65000, canNangGram: 275, tonKho: 28 },
      ],
    },
  ],

  hopQua: ([
    {
      slug: "hop-qua-ba-mien",
      ten: "Hộp quà Ba Miền",
      moTa:
        "Bốn món quà tiêu biểu của ba miền trong một hộp: trà Tân Cương, mè xửng Huế, bánh pía Sóc Trăng và kẹo dừa Bến Tre. " +
        "Hộp giấy cứng in hoa văn, kèm thiệp viết tay.",
      phanTramGiam: 12,
      canNangVoGram: 300,
      trangThai: "dang_ban",
      noiBat: true,
      anh: hopQuaAnh("hop-qua-ba-mien", "Hộp quà Ba Miền"),
      thanhPhan: [
        { dacSan: "tra-tan-cuong-thai-nguyen", quyCach: "goi-200g", soLuong: 1 },
        { dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 1 },
        { dacSan: "banh-pia-soc-trang", quyCach: "hop-4-cai", soLuong: 1 },
        { dacSan: "keo-dua-ben-tre", quyCach: "tui-250g", soLuong: 2 },
      ],
    },
    {
      slug: "hop-qua-tet-sum-vay",
      ten: "Hộp quà Tết Sum Vầy",
      moTa:
        "Hộp quà biếu cao cấp với trà ướp sen Tây Hồ, ô mai mơ gừng, hồng treo gió và cà phê Cầu Đất. " +
        "Số lượng có hạn vì trà sen mỗi mùa làm rất ít.",
      phanTramGiam: 10,
      canNangVoGram: 400,
      trangThai: "dang_ban",
      noiBat: false,
      anh: hopQuaAnh("hop-qua-tet-sum-vay", "Hộp quà Tết Sum Vầy"),
      thanhPhan: [
        { dacSan: "tra-sen-tay-ho", quyCach: "hop-100g", soLuong: 1 },
        { dacSan: "o-mai-mo-ha-noi", quyCach: "hop-300g", soLuong: 1 },
        { dacSan: "hong-treo-gio-da-lat", quyCach: "hop-250g", soLuong: 1 },
        { dacSan: "ca-phe-cau-dat", quyCach: "goi-250g", soLuong: 1 },
      ],
    },
    {
      slug: "hop-qua-vi-bien",
      ten: "Hộp quà Vị Biển",
      moTa:
        "Dành cho người mê vị mặn mòi: nước mắm Phú Quốc, mực khô, tiêu đen và mắm ruốc Huế. " +
        "Các chai, hũ được chèn giấy tổ ong chống vỡ.",
      phanTramGiam: 8,
      canNangVoGram: 350,
      trangThai: "dang_ban",
      noiBat: false,
      anh: hopQuaAnh("hop-qua-vi-bien", "Hộp quà Vị Biển"),
      thanhPhan: [
        { dacSan: "nuoc-mam-phu-quoc", quyCach: "chai-500ml", soLuong: 1 },
        { dacSan: "kho-muc-phu-quoc", quyCach: "tui-250g", soLuong: 1 },
        { dacSan: "tieu-den-phu-quoc", quyCach: "goi-100g", soLuong: 1 },
        { dacSan: "mam-ruoc-hue", quyCach: "hu-400g", soLuong: 1 },
      ],
    },
    {
      slug: "hop-qua-da-lat",
      ten: "Hộp quà Đà Lạt",
      moTa: "Cà phê Cầu Đất, trà atiso và dâu tây sấy dẻo, gói trọn hương vị phố núi.",
      phanTramGiam: 15,
      canNangVoGram: 200,
      trangThai: "an",
      noiBat: false,
      anh: hopQuaAnh("hop-qua-da-lat", "Hộp quà Đà Lạt"),
      thanhPhan: [
        { dacSan: "ca-phe-cau-dat", quyCach: "goi-250g", soLuong: 1 },
        { dacSan: "tra-atiso-da-lat", quyCach: "hop-50-tui", soLuong: 1 },
        { dacSan: "dau-tay-say-deo-da-lat", quyCach: "tui-200g", soLuong: 1 },
      ],
    },
  ] satisfies HopQuaMau[]).map(datAnhHop),
};
