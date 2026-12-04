/**
 * Sinh `src/data/dia-gioi.json`: danh mục đơn vị hành chính 2 cấp (tỉnh → phường/xã/đặc khu)
 * sau sắp xếp 01/07/2025 (Quyết định 19/2025/QĐ-TTg).
 *
 * Nguồn: Cục Thống kê (NSO), web service chính thức của trang danh mục hành chính
 *   https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx  (SOAP: DanhMucTinh, DanhMucPhuongXa)
 * Giấy phép: dữ liệu công của cơ quan nhà nước (bảng mã theo quyết định của Thủ tướng),
 *   công bố công khai; không phải mã nguồn của bên thứ ba nên không vướng GPL.
 * Ngày lấy: 2026-12-04 — kết quả: 34 tỉnh, 3.321 phường/xã/đặc khu.
 *
 * Chạy: `pnpm data:dia-gioi`. Kết quả sắp theo mã, ghi dạng rút gọn, nên chạy lại với cùng
 * dữ liệu nguồn cho ra đúng cùng một tệp. Tệp JSON được commit; app không gọi API địa chỉ lúc chạy.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const URL_DICH_VU = "https://danhmuchanhchinh.nso.gov.vn/DMDVHC.asmx";
const TEP_DICH = resolve(process.cwd(), "src/data/dia-gioi.json");

/** Ngày hiệu lực truy vấn, định dạng dd/mm/yyyy như dịch vụ yêu cầu. */
function homNay(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

async function goiSoap(thaoTac: string, thamSo: Record<string, string>): Promise<string> {
  const than = Object.entries(thamSo)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join("");
  const res = await fetch(URL_DICH_VU, {
    method: "POST",
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: `"http://tempuri.org/${thaoTac}"`,
    },
    body:
      `<?xml version="1.0" encoding="utf-8"?>` +
      `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body>` +
      `<${thaoTac} xmlns="http://tempuri.org/">${than}</${thaoTac}>` +
      `</soap:Body></soap:Envelope>`,
  });
  if (!res.ok) throw new Error(`${thaoTac}: HTTP ${res.status}`);
  return res.text();
}

function giaiMaXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

/**
 * Chuẩn hoá tên: NFC, gộp khoảng trắng (nguồn có tên thừa dấu cách đầu/giữa) và viết hoa
 * chữ đầu của tiền tố loại (nguồn có "xã Bắc Sơn", mã 06325, thay vì "Xã Bắc Sơn").
 */
function chuanTen(s: string): string {
  const ten = giaiMaXml(s).normalize("NFC").replace(/\s+/g, " ").trim();
  return ten.charAt(0).toLocaleUpperCase("vi") + ten.slice(1);
}

/** Tách các dòng `<TABLE>` của DataSet .NET thành bản ghi trường → giá trị. */
function docBang(xml: string): Record<string, string>[] {
  const dong = xml.match(/<TABLE\b[^>]*>[\s\S]*?<\/TABLE>/g) ?? [];
  return dong.map((d) => {
    const banGhi: Record<string, string> = {};
    for (const [, k, v] of d.matchAll(/<(\w+)>([^<]*)<\/\1>/g)) banGhi[k] = v;
    return banGhi;
  });
}

const soSanhMa = (a: { ma: string }, b: { ma: string }) => (a.ma < b.ma ? -1 : a.ma > b.ma ? 1 : 0);

async function main() {
  const ngay = homNay();
  const [xmlTinh, xmlXa] = await Promise.all([
    goiSoap("DanhMucTinh", { DenNgay: ngay }),
    goiSoap("DanhMucPhuongXa", {
      DenNgay: ngay,
      Tinh: "",
      TenTinh: "",
      QuanHuyen: "",
      TenQuanHuyen: "",
    }),
  ]);

  const tinh = docBang(xmlTinh).map((r) => ({
    ma: r.MaTinh.trim(),
    ten: chuanTen(r.TenTinh),
    xa: [] as { ma: string; ten: string }[],
  }));
  const theoMa = new Map(tinh.map((t) => [t.ma, t]));

  for (const r of docBang(xmlXa)) {
    const t = theoMa.get(r.MaTinh.trim());
    if (!t) throw new Error(`Xã ${r.MaPhuongXa} thuộc tỉnh lạ ${r.MaTinh}`);
    t.xa.push({ ma: r.MaPhuongXa.trim(), ten: chuanTen(r.TenPhuongXa) });
  }

  tinh.sort(soSanhMa);
  for (const t of tinh) t.xa.sort(soSanhMa);

  const soXa = tinh.reduce((n, t) => n + t.xa.length, 0);
  if (tinh.length !== 34) throw new Error(`Mong đợi 34 tỉnh, nhận ${tinh.length}`);
  const rong = tinh.filter((t) => t.xa.length === 0);
  if (rong.length) throw new Error(`Tỉnh không có xã: ${rong.map((t) => t.ma).join(", ")}`);

  writeFileSync(TEP_DICH, JSON.stringify({ tinh }) + "\n", "utf8");
  console.log(`Đã ghi ${TEP_DICH}: ${tinh.length} tỉnh, ${soXa} phường/xã/đặc khu.`);
}

main().catch((e: unknown) => {
  console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
