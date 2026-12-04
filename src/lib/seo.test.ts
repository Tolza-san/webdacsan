import { describe, expect, it } from "vitest";
import { catMoTa } from "./seo";

describe("catMoTa", () => {
  it("giữ nguyên văn bản ngắn, bỏ ký hiệu Markdown và gộp khoảng trắng", () => {
    expect(catMoTa("**Bánh pía**\n\nthơm  ngon")).toBe("Bánh pía thơm ngon");
  });
  it("cắt ở ranh giới từ và thêm dấu …", () => {
    const kq = catMoTa("một hai ba bốn năm sáu", 12);
    expect(kq).toBe("một hai ba…");
    expect(kq.length).toBeLessThanOrEqual(12);
  });
});
