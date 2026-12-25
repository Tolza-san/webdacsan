"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Tinh } from "@/lib/dia-gioi";
import type { KetQuaCapNhat, LoiTruong } from "@/lib/quan-tri/cau-hinh";
import { NGAN_HANG_PHO_BIEN } from "@/lib/quan-tri/ngan-hang";
import { phiTheoBang, VUNG_GIAO, type VungGiao } from "@/lib/tien/phi-ship";
import { luuCuaHang, luuPhiShip, luuThanhToan } from "./hanh-dong";

type GiaTriCuaHang = {
  tenCuaHang: string;
  khauHieu: string;
  phapLyTenChuThe: string;
  phapLyDiaChi: string;
  phapLyNguoiDaiDien: string;
  phapLySoDkkd: string;
  phapLyNgayCapDkkd: string;
  phapLyNoiCapDkkd: string;
  phapLyMst: string;
  phapLySdt: string;
  phapLyEmail: string;
  phapLyLinkThongBao: string;
  phapLyAnhThongBao: string;
  nhanDon: boolean;
  thongBaoTatNhanDon: string;
  batChat: boolean;
  lienHeZalo: string;
  lienHeFacebook: string;
  nguongSapHet: string;
};

type MucPhiNhap = { giaNen: string; giaMoi500g: string };
type GiaTriPhiShip = {
  tinhGuiMa: string;
  bangPhiShip: Record<VungGiao, MucPhiNhap>;
  canNangDongGoiGram: string;
  tatMienPhi: boolean;
  nguongMienPhi: string;
  gioiHanCanNangGram: string;
};

type GiaTriThanhToan = {
  nganHangBin: string;
  nganHangTen: string;
  soTaiKhoan: string;
  tenChuTaiKhoan: string;
  hanThanhToanGio: string;
};

const TEN_VUNG: Record<VungGiao, string> = { noi_tinh: "Nội tỉnh", noi_mien: "Nội miền", lien_mien: "Liên miền" };
const dinhDangTien = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export function CacTabCaiDat(props: {
  tinh: Tinh[];
  cuaHang: GiaTriCuaHang;
  phiShip: GiaTriPhiShip;
  thanhToan: GiaTriThanhToan;
  baoMat: React.ReactNode;
  quanTriVien: React.ReactNode;
}) {
  return (
    <Tabs defaultValue="cua-hang" className="mt-6">
      <TabsList>
        <TabsTrigger value="cua-hang">Cửa hàng</TabsTrigger>
        <TabsTrigger value="phi-ship">Phí ship</TabsTrigger>
        <TabsTrigger value="thanh-toan">Thanh toán</TabsTrigger>
        <TabsTrigger value="bao-mat">Bảo mật</TabsTrigger>
        <TabsTrigger value="quan-tri-vien">Quản trị viên</TabsTrigger>
      </TabsList>
      <TabsContent value="cua-hang">
        <FormCuaHang ban={props.cuaHang} />
      </TabsContent>
      <TabsContent value="phi-ship">
        <FormPhiShip ban={props.phiShip} tinh={props.tinh} />
      </TabsContent>
      <TabsContent value="thanh-toan">
        <FormThanhToan ban={props.thanhToan} />
      </TabsContent>
      <TabsContent value="bao-mat">{props.baoMat}</TabsContent>
      <TabsContent value="quan-tri-vien">{props.quanTriVien}</TabsContent>
    </Tabs>
  );
}

// --- Dùng chung -------------------------------------------------------------

/** Gửi form: gọi action, báo lỗi/thành công bằng toast, trả lỗi theo trường. */
function useGuiForm() {
  const [loi, setLoi] = useState<LoiTruong>({});
  const [dangLuu, startTransition] = useTransition();
  const gui = (hanhDong: () => Promise<KetQuaCapNhat>) =>
    startTransition(async () => {
      try {
        const kq = await hanhDong();
        if (kq.ok) {
          setLoi({});
          toast.success("Đã lưu.");
          if (kq.nhacBoCongThuong) {
            toast.warning("Bạn vừa sửa thông tin đăng ký kinh doanh. Nhớ sửa thông báo website trên online.gov.vn trong 20 ngày làm việc.", {
              duration: 20_000,
            });
          }
        } else {
          setLoi(kq.loi);
          toast.error(kq.loi._ ?? "Chưa lưu được: vui lòng sửa các ô báo lỗi.");
        }
      } catch {
        toast.error("Không lưu được, vui lòng thử lại.");
      }
    });
  return { loi, dangLuu, gui };
}

function Truong(props: {
  id: string;
  nhan: string;
  loi?: string;
  goiY?: string;
  children: (aria: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const idLoi = `${props.id}-loi`;
  const idGoiY = `${props.id}-goi-y`;
  const moTa = [props.goiY && idGoiY, props.loi && idLoi].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={props.id}>{props.nhan}</Label>
      {props.children({ id: props.id, "aria-invalid": props.loi ? true : undefined, "aria-describedby": moTa })}
      {props.goiY && (
        <p id={idGoiY} className="text-xs text-muted-foreground">
          {props.goiY}
        </p>
      )}
      {props.loi && (
        <p id={idLoi} className="text-xs text-destructive">
          {props.loi}
        </p>
      )}
    </div>
  );
}

// --- Cửa hàng ---------------------------------------------------------------

const TRUONG_PHAP_LY: { khoa: keyof GiaTriCuaHang; nhan: string; goiY?: string; type?: string }[] = [
  { khoa: "phapLyTenChuThe", nhan: "Tên chủ thể" },
  { khoa: "phapLyDiaChi", nhan: "Địa chỉ" },
  { khoa: "phapLyNguoiDaiDien", nhan: "Người đại diện" },
  { khoa: "phapLySoDkkd", nhan: "Số ĐKKD" },
  { khoa: "phapLyNgayCapDkkd", nhan: "Ngày cấp ĐKKD", goiY: "Dạng dd/mm/yyyy." },
  { khoa: "phapLyNoiCapDkkd", nhan: "Nơi cấp ĐKKD" },
  { khoa: "phapLyMst", nhan: "Mã số thuế" },
  { khoa: "phapLySdt", nhan: "Số điện thoại", type: "tel" },
  { khoa: "phapLyEmail", nhan: "Email", type: "email" },
  { khoa: "phapLyLinkThongBao", nhan: "Link \"Đã thông báo Bộ Công Thương\"", type: "url", goiY: "Địa chỉ https://… trên online.gov.vn." },
  { khoa: "phapLyAnhThongBao", nhan: "Ảnh biểu tượng \"Đã thông báo\"", goiY: "Địa chỉ https://… hoặc đường dẫn /… trong site." },
];

function FormCuaHang({ ban }: { ban: GiaTriCuaHang }) {
  const [v, setV] = useState(ban);
  const { loi, dangLuu, gui } = useGuiForm();
  const p = useId();
  const doi = (khoa: keyof GiaTriCuaHang) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((cu) => ({ ...cu, [khoa]: e.target.value }));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        gui(() => luuCuaHang(v));
      }}
      className="grid gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Thương hiệu</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Truong id={`${p}-ten`} nhan="Tên cửa hàng" loi={loi.tenCuaHang}>
            {(a) => <Input {...a} value={v.tenCuaHang} onChange={doi("tenCuaHang")} maxLength={100} required />}
          </Truong>
          <Truong id={`${p}-khau-hieu`} nhan="Khẩu hiệu" loi={loi.khauHieu}>
            {(a) => <Input {...a} value={v.khauHieu} onChange={doi("khauHieu")} maxLength={200} />}
          </Truong>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pháp lý</CardTitle>
          <CardDescription>Hiện ở footer mọi trang (mục 10.6).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {TRUONG_PHAP_LY.map((t) => (
            <Truong key={t.khoa} id={`${p}-${t.khoa}`} nhan={t.nhan} goiY={t.goiY} loi={loi[t.khoa]}>
              {(a) => <Input {...a} type={t.type ?? "text"} value={v[t.khoa] as string} onChange={doi(t.khoa)} />}
            </Truong>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nhận đơn</CardTitle>
          <CardDescription>Tắt thì web vẫn xem được nhưng khách không đặt được đơn.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-3">
            <Switch
              id={`${p}-nhan-don`}
              checked={v.nhanDon}
              onCheckedChange={(nhanDon) => setV((cu) => ({ ...cu, nhanDon }))}
            />
            <Label htmlFor={`${p}-nhan-don`}>{v.nhanDon ? "Đang nhận đơn" : "Đang tắt nhận đơn"}</Label>
          </div>
          <p className="text-muted-foreground text-sm">
            Chỉ bật được khi đã điền đủ thông tin pháp lý; ở production cần thêm link &ldquo;Đã thông báo Bộ Công Thương&rdquo;.
          </p>
          {loi.nhanDon && (
            <p role="alert" className="text-destructive text-sm">
              {loi.nhanDon}
            </p>
          )}
          <Truong
            id={`${p}-thong-bao`}
            nhan="Lời thông báo khi tắt"
            goiY="Hiện ở dải thông báo đầu trang khi tắt Nhận đơn."
            loi={loi.thongBaoTatNhanDon}
          >
            {(a) => <Textarea {...a} value={v.thongBaoTatNhanDon} onChange={doi("thongBaoTatNhanDon")} maxLength={200} rows={2} />}
          </Truong>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hội thoại</CardTitle>
          <CardDescription>Bật thì khách thấy nút &ldquo;Nhắn tin cho Cửa hàng&rdquo; và nhắn được cho Cửa hàng; trả lời ở mục Hội thoại.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Switch
              id={`${p}-bat-chat`}
              checked={v.batChat}
              onCheckedChange={(batChat) => setV((cu) => ({ ...cu, batChat }))}
            />
            <Label htmlFor={`${p}-bat-chat`}>{v.batChat ? "Đang bật nhắn tin" : "Đang tắt nhắn tin"}</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Zalo và Facebook</CardTitle>
          <CardDescription>Hiện ở footer mọi trang và trong khung nhắn tin. Để trống ô nào thì ẩn nút đó.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Truong id={`${p}-zalo`} nhan="Zalo" goiY="SĐT Zalo, hoặc link zalo.me/… nếu có Zalo OA." loi={loi.lienHeZalo}>
            {(a) => <Input {...a} value={v.lienHeZalo} onChange={doi("lienHeZalo")} maxLength={300} autoComplete="off" />}
          </Truong>
          <Truong id={`${p}-facebook`} nhan="Facebook" goiY="Link fanpage facebook.com/… hoặc Messenger m.me/…" loi={loi.lienHeFacebook}>
            {(a) => <Input {...a} type="url" value={v.lienHeFacebook} onChange={doi("lienHeFacebook")} maxLength={300} autoComplete="off" />}
          </Truong>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tồn kho</CardTitle>
        </CardHeader>
        <CardContent>
          <Truong
            id={`${p}-nguong-sap-het`}
            nhan="Ngưỡng sắp hết hàng"
            goiY="Tồn kho từ mức này trở xuống thì báo sắp hết."
            loi={loi.nguongSapHet}
          >
            {(a) => (
              <Input {...a} type="number" inputMode="numeric" min={0} step={1} className="max-w-40" value={v.nguongSapHet} onChange={doi("nguongSapHet")} />
            )}
          </Truong>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : "Lưu cấu hình cửa hàng"}
        </Button>
      </div>
    </form>
  );
}

// --- Phí ship ---------------------------------------------------------------

const CAN_NANG_VI_DU = 1_320;

function FormPhiShip({ ban, tinh }: { ban: GiaTriPhiShip; tinh: Tinh[] }) {
  const [v, setV] = useState(ban);
  const { loi, dangLuu, gui } = useGuiForm();
  const p = useId();
  const doi = (khoa: "canNangDongGoiGram" | "nguongMienPhi" | "gioiHanCanNangGram") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((cu) => ({ ...cu, [khoa]: e.target.value }));
  const doiGia = (vung: VungGiao, cot: keyof MucPhiNhap) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((cu) => ({ ...cu, bangPhiShip: { ...cu.bangPhiShip, [vung]: { ...cu.bangPhiShip[vung], [cot]: e.target.value } } }));

  const soHopLe = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : null);
  const viDu = VUNG_GIAO.map((vung) => {
    const giaNen = soHopLe(v.bangPhiShip[vung].giaNen);
    const giaMoi500g = soHopLe(v.bangPhiShip[vung].giaMoi500g);
    return { vung, phi: giaNen === null || giaMoi500g === null ? null : phiTheoBang(CAN_NANG_VI_DU, { giaNen, giaMoi500g }) };
  });
  const tinhItems = tinh.map((t) => ({ value: t.ma, label: t.ten }));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        gui(() => luuPhiShip(v.tatMienPhi ? { ...v, tatMienPhi: true } : { ...v, tatMienPhi: false }));
      }}
      className="grid gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Bảng phí ship</CardTitle>
          <CardDescription>Đơn vị: đồng, là bội số của 1.000. Phí = giá nền (≤ 1kg) + số lần 0,5kg thêm × giá mỗi 0,5kg.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <Truong id={`${p}-tinh-gui`} nhan="Tỉnh gửi hàng" loi={loi.tinhGuiMa}>
            {(a) => (
              <Select items={tinhItems} value={v.tinhGuiMa} onValueChange={(ma) => ma && setV((cu) => ({ ...cu, tinhGuiMa: ma }))}>
                <SelectTrigger {...a} className="w-full max-w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tinhItems.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Truong>

          <table className="w-full text-sm">
            <caption className="sr-only">Bảng phí ship theo vùng giao</caption>
            <thead>
              <tr className="text-left">
                <th scope="col" className="pb-2 font-medium">Vùng giao</th>
                <th scope="col" className="pb-2 font-medium">Giá nền (≤ 1kg)</th>
                <th scope="col" className="pb-2 font-medium">Mỗi 0,5kg thêm</th>
              </tr>
            </thead>
            <tbody>
              {VUNG_GIAO.map((vung) => (
                <tr key={vung} className="align-top">
                  <th scope="row" className="py-1 pr-3 text-left font-normal">{TEN_VUNG[vung]}</th>
                  {(["giaNen", "giaMoi500g"] as const).map((cot) => {
                    const id = `${p}-${vung}-${cot}`;
                    const l = loi[`bangPhiShip.${vung}.${cot}`];
                    return (
                      <td key={cot} className="py-1 pr-3">
                        <Input
                          id={id}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1000}
                          aria-label={`${TEN_VUNG[vung]}: ${cot === "giaNen" ? "giá nền ≤ 1kg" : "giá mỗi 0,5kg thêm"} (đồng)`}
                          aria-invalid={l ? true : undefined}
                          aria-describedby={l ? `${id}-loi` : undefined}
                          value={v.bangPhiShip[vung][cot]}
                          onChange={doiGia(vung, cot)}
                        />
                        {l && (
                          <p id={`${id}-loi`} className="mt-1 text-xs text-destructive">
                            {l}
                          </p>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="rounded-lg bg-muted p-3 text-sm" aria-live="polite">
            <p className="font-medium">Ví dụ đơn 1,32kg (đã gồm đóng gói):</p>
            <ul className="mt-1 grid gap-0.5">
              {viDu.map(({ vung, phi }) => (
                <li key={vung}>
                  {TEN_VUNG[vung]}: {phi === null ? "—" : dinhDangTien(phi)}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cân nặng và miễn phí ship</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Truong id={`${p}-dong-goi`} nhan="Cân nặng đóng gói (g)" goiY="Cộng vào mỗi đơn." loi={loi.canNangDongGoiGram}>
            {(a) => <Input {...a} type="number" inputMode="numeric" min={0} value={v.canNangDongGoiGram} onChange={doi("canNangDongGoiGram")} />}
          </Truong>
          <Truong id={`${p}-gioi-han`} nhan="Giới hạn cân nặng (g)" goiY="Đơn nặng hơn thì không cho đặt." loi={loi.gioiHanCanNangGram}>
            {(a) => <Input {...a} type="number" inputMode="numeric" min={1} value={v.gioiHanCanNangGram} onChange={doi("gioiHanCanNangGram")} />}
          </Truong>
          <div className="grid gap-3 sm:col-span-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id={`${p}-tat-mien-phi`}
                checked={v.tatMienPhi}
                onCheckedChange={(tatMienPhi) => setV((cu) => ({ ...cu, tatMienPhi }))}
              />
              <Label htmlFor={`${p}-tat-mien-phi`}>Tắt miễn phí ship</Label>
            </div>
            <Truong
              id={`${p}-nguong`}
              nhan="Ngưỡng miễn phí ship (đồng)"
              goiY="Tiền hàng sau giảm từ mức này trở lên thì phí ship = 0."
              loi={loi.nguongMienPhi}
            >
              {(a) => (
                <Input
                  {...a}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  className="max-w-56"
                  disabled={v.tatMienPhi}
                  value={v.nguongMienPhi}
                  onChange={doi("nguongMienPhi")}
                />
              )}
            </Truong>
          </div>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : "Lưu phí ship"}
        </Button>
      </div>
    </form>
  );
}

// --- Thanh toán -------------------------------------------------------------

const KHAC = "khac";

function FormThanhToan({ ban }: { ban: GiaTriThanhToan }) {
  const [v, setV] = useState(ban);
  const { loi, dangLuu, gui } = useGuiForm();
  const p = useId();
  const doi = (khoa: keyof GiaTriThanhToan) => (e: React.ChangeEvent<HTMLInputElement>) => setV((cu) => ({ ...cu, [khoa]: e.target.value }));
  const nganHangItems = [...NGAN_HANG_PHO_BIEN.map((n) => ({ value: n.bin, label: `${n.ten} (${n.bin})` })), { value: KHAC, label: "Ngân hàng khác (tự nhập BIN)" }];
  const dangChon = NGAN_HANG_PHO_BIEN.some((n) => n.bin === v.nganHangBin) ? v.nganHangBin : KHAC;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        gui(() => luuThanhToan(v));
      }}
      className="grid gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle>Tài khoản nhận tiền (VietQR)</CardTitle>
          <CardDescription>
            Dùng để sinh mã VietQR cho đơn mới. Đổi tài khoản không ảnh hưởng các đơn đang chờ thanh toán: mỗi đơn giữ bản sao tài khoản tại lúc
            đặt.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Truong id={`${p}-ngan-hang`} nhan="Ngân hàng" goiY="Chọn để điền sẵn mã BIN và tên ngân hàng.">
              {(a) => (
                <Select
                  items={nganHangItems}
                  value={dangChon}
                  onValueChange={(bin) => {
                    if (!bin || bin === KHAC) return;
                    const n = NGAN_HANG_PHO_BIEN.find((x) => x.bin === bin);
                    if (n) setV((cu) => ({ ...cu, nganHangBin: n.bin, nganHangTen: n.ten }));
                  }}
                >
                  <SelectTrigger {...a} className="w-full max-w-80">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {nganHangItems.map((n) => (
                      <SelectItem key={n.value} value={n.value}>
                        {n.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Truong>
          </div>
          <Truong id={`${p}-bin`} nhan="Mã BIN ngân hàng" goiY="6 chữ số theo NAPAS." loi={loi.nganHangBin}>
            {(a) => <Input {...a} inputMode="numeric" maxLength={6} className="font-mono" value={v.nganHangBin} onChange={doi("nganHangBin")} />}
          </Truong>
          <Truong id={`${p}-ten-ngan-hang`} nhan="Tên ngân hàng" goiY="Hiện cho khách cạnh mã QR." loi={loi.nganHangTen}>
            {(a) => <Input {...a} maxLength={100} value={v.nganHangTen} onChange={doi("nganHangTen")} />}
          </Truong>
          <Truong id={`${p}-so-tk`} nhan="Số tài khoản" goiY="Chữ số hoặc chữ cái, tối đa 19 ký tự." loi={loi.soTaiKhoan}>
            {(a) => <Input {...a} maxLength={25} autoComplete="off" className="font-mono" value={v.soTaiKhoan} onChange={doi("soTaiKhoan")} />}
          </Truong>
          <Truong
            id={`${p}-chu-tk`}
            nhan="Tên chủ tài khoản"
            goiY="Viết in hoa không dấu, đúng như trong app ngân hàng (ví dụ NGUYEN VAN A)."
            loi={loi.tenChuTaiKhoan}
          >
            {(a) => (
              <Input
                {...a}
                maxLength={100}
                autoComplete="off"
                value={v.tenChuTaiKhoan}
                onChange={(e) => setV((cu) => ({ ...cu, tenChuTaiKhoan: e.target.value.toUpperCase() }))}
              />
            )}
          </Truong>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hạn thanh toán</CardTitle>
          <CardDescription>Đơn VietQR chưa thanh toán sau ngần này giờ kể từ lúc đặt sẽ tự huỷ. Chỉ áp dụng cho đơn mới.</CardDescription>
        </CardHeader>
        <CardContent>
          <Truong id={`${p}-han`} nhan="Hạn thanh toán (giờ)" goiY="Số nguyên từ 1 đến 168 (7 ngày). Mặc định 24." loi={loi.hanThanhToanGio}>
            {(a) => (
              <Input {...a} type="number" inputMode="numeric" min={1} max={168} step={1} className="max-w-40" value={v.hanThanhToanGio} onChange={doi("hanThanhToanGio")} />
            )}
          </Truong>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : "Lưu thanh toán"}
        </Button>
      </div>
    </form>
  );
}
