import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang, hoiThoai, logThongBao } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { datDon } from "@/lib/dat-don/dat-don";
import { thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { notify, notifyHoiThoai } from "./notify";

const bayGio = new Date("2026-12-04T05:00:00Z");
const env = { APP_ENV: "local" as const, APP_URL: "http://localhost:3000" };
let db: Db;
let donId: number;
let maDon: string;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "Shop Test", khauHieu: "k", phapLyMst: "0101" });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, bayGio);
  const kq = await datDon(
    {
      maYeuCau: crypto.randomUUID(),
      gio: [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-8", soLuong: 1 }],
      nguoiNhan: { hoTen: "Nguyễn <An>", sdt: "0912345678", email: "an@example.com" },
      diaChi: { tinhMa: "79", xaMa: "25747", diaChiChiTiet: "1 Đường Mẫu" },
      phuongThuc: "cod",
      dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
      daThay: { tongTien: 173_000, dong: [{ khoa: "qc:pia/hop-8", donGia: 150_000, soLuong: 1 }] },
    },
    { db, bayGio, ip: null, userAgent: null, userId: null },
  );
  if (!kq.ok) throw new Error(`đặt đơn thất bại: ${JSON.stringify(kq)}`);
  donId = kq.donId;
  maDon = kq.maDon;
});

describe("notify don_moi", () => {
  it("ở local: lưu email + Telegram vào hộp thư dev, không gửi thật", async () => {
    const fetchGia = vi.spyOn(globalThis, "fetch");
    vi.spyOn(console, "info").mockImplementation(() => {});
    await notify("don_moi", donId, { db, env });
    expect(fetchGia).not.toHaveBeenCalled();

    const log = await db.select().from(logThongBao).where(eq(logThongBao.donId, donId));
    const email = log.find((l) => l.kenh === "email")!;
    expect(email).toMatchObject({ trangThai: "da_luu", nguoiNhan: "an@example.com", tieuDe: `[${maDon}] Đã nhận đơn hàng của bạn` });
    expect(email.noiDung).toContain("/chinh-sach/dieu-khoan/phien-ban/1");
    expect(email.noiDungText).toContain(maDon);

    const tele = log.find((l) => l.kenh === "telegram")!;
    expect(tele.noiDung).toContain(maDon);
    expect(tele.noiDung).toContain("Nguyễn &lt;An&gt;"); // escape cho parse_mode HTML
    expect(tele.noiDung).not.toContain("0912345678"); // không có SĐT trên Telegram
    vi.restoreAllMocks();
  });

  it("gọi lại không gửi trùng", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    await notify("don_moi", donId, { db, env });
    await notify("don_moi", donId, { db, env });
    expect(await db.select().from(logThongBao)).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it("lỗi bất kỳ không ném ra ngoài", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notify("don_moi", 9999, { db, env })).resolves.toBeUndefined();
    vi.restoreAllMocks();
  });
});

describe("notify sau thao tác", () => {
  it("khách tự huỷ: email Đã huỷ + Telegram báo admin", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    await thucHienThaoTac(db, donId, { loai: "khach_huy" }, { nguoi: "khach" }, bayGio);
    await notify("khach_huy", donId, { db, env });
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "khach_huy"));
    expect(log.find((l) => l.kenh === "email")?.tieuDe).toBe(`[${maDon}] Đơn hàng đã bị huỷ`);
    expect(log.find((l) => l.kenh === "telegram")?.noiDung).toContain(`Khách tự huỷ <b>${maDon}</b>`);
    vi.restoreAllMocks();
  });

  it("đang giao: chỉ email, có hãng, Mã vận đơn và link tra cứu", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const admin = { nguoi: "admin" as const, adminId: "a" };
    await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio);
    await thucHienThaoTac(db, donId, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "GA99" }, admin, bayGio);
    await notify("dang_giao", donId, { db, env });
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "dang_giao"));
    expect(log).toHaveLength(1);
    expect(log[0].tieuDe).toBe(`[${maDon}] Đơn hàng đang trên đường tới bạn`);
    expect(log[0].noiDung).toContain("GA99");
    expect(log[0].noiDung).toContain("donhang.ghn.vn");
    vi.restoreAllMocks();
  });

  it("admin huỷ: email kèm lý do, không báo Telegram", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    await thucHienThaoTac(db, donId, { loai: "admin_huy", lyDo: "Khách không nghe máy", congLaiTonKho: true }, { nguoi: "admin", adminId: "a" }, bayGio);
    await notify("da_huy", donId, { db, env });
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "da_huy"));
    expect(log.map((l) => l.kenh)).toEqual(["email"]);
    expect(log[0].noiDung).toContain("Khách không nghe máy");
    vi.restoreAllMocks();
  });
});

describe("notify email phụ [P2]", () => {
  const admin = { nguoi: "admin" as const, adminId: "a" };

  it("đã giao: chỉ email cảm ơn, có link đổi trả và khiếu nại", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio);
    await thucHienThaoTac(db, donId, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "GA99" }, admin, bayGio);
    const kq = await thucHienThaoTac(db, donId, { loai: "da_giao" }, admin, bayGio);
    expect(kq).toMatchObject({ ok: true, suKien: "da_giao" });
    await notify("da_giao", donId, { db, env });
    await notify("da_giao", donId, { db, env }); // gọi lại không gửi trùng
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "da_giao"));
    expect(log.map((l) => l.kenh)).toEqual(["email"]);
    expect(log[0].tieuDe).toBe(`[${maDon}] Đơn hàng đã giao thành công, cảm ơn bạn`);
    expect(log[0].noiDungText).toContain("http://localhost:3000/chinh-sach/doi-tra");
    expect(log[0].noiDungText).toContain("http://localhost:3000/chinh-sach/khieu-nai");
    vi.restoreAllMocks();
  });

  it("đã hoàn tiền: email ghi đúng số tiền admin đã hoàn, không Telegram", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio);
    await thucHienThaoTac(db, donId, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "GA99" }, admin, bayGio);
    await thucHienThaoTac(db, donId, { loai: "da_giao" }, admin, bayGio);
    const kq = await thucHienThaoTac(db, donId, { loai: "hoan_tien", soTienHoan: 50_000, ghiChu: "" }, admin, bayGio);
    expect(kq).toMatchObject({ ok: true, suKien: "da_hoan_tien" });
    await notify("da_hoan_tien", donId, { db, env });
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "da_hoan_tien"));
    expect(log.map((l) => l.kenh)).toEqual(["email"]);
    expect(log[0].tieuDe).toBe(`[${maDon}] Đã hoàn tiền cho đơn hàng của bạn`);
    expect(log[0].noiDungText).toContain("Số tiền đã hoàn: 50.000đ");
    vi.restoreAllMocks();
  });
});

describe("notifyHoiThoai", () => {
  it("dev: ghi log Telegram có tên hiển thị, không gửi thật, không có nội dung tin", async () => {
    const fetchGia = vi.spyOn(globalThis, "fetch");
    vi.spyOn(console, "info").mockImplementation(() => {});
    const [ht] = await db.insert(hoiThoai).values({ maBam: "x", lienHe: "<an>@example.com", tinCuoiLuc: bayGio }).returning();
    await notifyHoiThoai(db, env, ht.id);
    expect(fetchGia).not.toHaveBeenCalled();
    const [log] = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "tin_hoi_thoai"));
    expect(log).toMatchObject({ kenh: "telegram", trangThai: "da_luu", noiDung: "💬 Tin nhắn mới · &lt;an&gt;@example.com" });
    vi.restoreAllMocks();
  });

  it("production: gửi Telegram kèm nút mở Hội thoại, log không giữ nội dung; mỗi lần báo một dòng log", async () => {
    const fetchGia = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    const envThat = { APP_ENV: "production" as const, APP_URL: "https://shop.vn", TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "c" };
    const [ht] = await db.insert(hoiThoai).values({ maBam: "x", tinCuoiLuc: bayGio }).returning();
    await notifyHoiThoai(db, envThat, ht.id);
    await notifyHoiThoai(db, envThat, ht.id);
    expect(fetchGia).toHaveBeenCalledTimes(2);
    const body = JSON.parse(String(fetchGia.mock.calls[0][1]?.body));
    expect(body.text).toBe(`💬 Tin nhắn mới · Khách #${ht.id}`);
    expect(body.reply_markup.inline_keyboard[0][0]).toEqual({ text: "Mở hội thoại", url: `https://shop.vn/admin/hoi-thoai/${ht.id}` });
    const logs = await db.select().from(logThongBao).where(eq(logThongBao.suKien, "tin_hoi_thoai"));
    expect(logs.map((l) => [l.trangThai, l.noiDung])).toEqual([
      ["da_gui", "(không lưu nội dung khi gửi thật)"],
      ["da_gui", "(không lưu nội dung khi gửi thật)"],
    ]);
    vi.restoreAllMocks();
  });
});
