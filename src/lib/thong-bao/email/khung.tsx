/**
 * Khung chung của mọi email gửi khách (mục 9.2): một cột 600px, nền kem, tên cửa hàng
 * dạng chữ có chân, đường kẻ màu đồng, nút xanh than, chân email có thông tin pháp lý.
 * Không có ảnh nào ở khung; ảnh duy nhất được phép trong email là QR VietQR.
 */
import type { CSSProperties, ReactNode } from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ThongTinCuaHang } from "../kieu";

export const MAU = {
  navy: "#14213d",
  gold: "#d4a84b",
  bronze: "#b0893a",
  /** Đồng đậm, đủ tương phản trên nền kem cho chữ. */
  bronzeChu: "#7a5a14",
  cream: "#fffdf8",
  creamDeep: "#f6efe1",
  chuPhu: "#4a5568",
} as const;

export const FONT_TIEU_DE = "'Playfair Display', Georgia, 'Times New Roman', Times, serif";
export const FONT_THAN = "'Be Vietnam Pro', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const kieuChu: CSSProperties = {
  fontFamily: FONT_THAN,
  fontSize: "15px",
  lineHeight: "24px",
  color: MAU.navy,
  margin: "0 0 12px",
};

export const kieuChuPhu: CSSProperties = {
  ...kieuChu,
  fontSize: "13px",
  lineHeight: "20px",
  color: MAU.chuPhu,
};

export const kieuLink: CSSProperties = { color: MAU.bronzeChu, textDecoration: "underline" };

export function DuongKe({ dam = false }: { dam?: boolean }) {
  return (
    <Hr
      style={{
        border: "none",
        borderTop: `${dam ? 2 : 1}px solid ${MAU.bronze}`,
        margin: "24px 0",
        width: "100%",
      }}
    />
  );
}

export function TieuDeMuc({ children }: { children: ReactNode }) {
  return (
    <Heading
      as="h2"
      style={{
        fontFamily: FONT_TIEU_DE,
        fontSize: "19px",
        lineHeight: "26px",
        fontWeight: 700,
        color: MAU.navy,
        margin: "0 0 12px",
      }}
    >
      {children}
    </Heading>
  );
}

export function NutBam({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: MAU.navy,
        color: MAU.cream,
        fontFamily: FONT_THAN,
        fontSize: "15px",
        fontWeight: 600,
        lineHeight: "20px",
        textDecoration: "none",
        borderRadius: "6px",
        padding: "12px 28px",
        display: "inline-block",
      }}
    >
      {children}
    </Button>
  );
}

export function KhungEmail({
  cuaHang,
  xemTruoc,
  children,
}: {
  cuaHang: ThongTinCuaHang;
  /** Dòng xem trước hiện trong hộp thư, cạnh tiêu đề. */
  xemTruoc: string;
  children: ReactNode;
}) {
  const { phapLy } = cuaHang;
  return (
    <Html lang="vi" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{xemTruoc}</Preview>
      <Body style={{ backgroundColor: MAU.creamDeep, margin: 0, padding: "24px 0" }}>
        <Container
          style={{
            maxWidth: "600px",
            width: "100%",
            backgroundColor: MAU.cream,
            padding: "32px 32px 24px",
            border: `1px solid ${MAU.creamDeep}`,
          }}
        >
          <Section>
            <Text
              style={{
                fontFamily: FONT_TIEU_DE,
                fontSize: "26px",
                lineHeight: "34px",
                fontWeight: 700,
                color: MAU.navy,
                margin: 0,
              }}
            >
              {cuaHang.ten}
            </Text>
            <Text style={{ ...kieuChuPhu, color: MAU.bronzeChu, margin: "4px 0 0" }}>
              {cuaHang.khauHieu}
            </Text>
          </Section>
          <DuongKe dam />
          {children}
          <DuongKe />
          <Section>
            <Text style={{ ...kieuChuPhu, margin: "0 0 4px", fontWeight: 600 }}>
              {phapLy.tenChuThe}
            </Text>
            <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>{phapLy.diaChi}</Text>
            <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>MST: {phapLy.mst}</Text>
            <Text style={{ ...kieuChuPhu, margin: 0 }}>
              SĐT: {phapLy.sdt} · Email:{" "}
              <Link href={`mailto:${phapLy.email}`} style={kieuLink}>
                {phapLy.email}
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
