import type { Metadata } from "next";
import { NoiDungChinhSach } from "@/components/cua-hang/trang-chinh-sach";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb } from "@/lib/seo/json-ld";

export const metadata: Metadata = {
  title: "Giới thiệu & liên hệ",
  alternates: { canonical: "/gioi-thieu" },
  openGraph: openGraphTrang("/gioi-thieu"),
};

export default function TrangGioiThieu() {
  return (
    <>
      <JsonLd data={jsonLdBreadcrumb(getEnv().APP_URL, [{ ten: "Giới thiệu & liên hệ", duongDan: "/gioi-thieu" }])} />
      <NoiDungChinhSach trang="gioi_thieu" />
    </>
  );
}
