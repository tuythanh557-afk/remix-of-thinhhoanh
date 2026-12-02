import { describe, expect, it } from "vitest";
import { buildSheets, type Backup } from "@/lib/export";

const backup: Backup = {
  exportedAt: "x",
  characters: { "1": [{ oc: "Thịnh A", who: "Y", vien: "Chính viện" }], "2": [{ pos: "Tam Thiếu Gia", v: 1 }] },
  tree: { unresolved: [], root: { id: "r", name: "Gốc", generation: 1, seasons: [1], partners: [{ name: "Bà", season: 1 }],
    children: [{ id: "c", name: "Con", seasons: [], partners: [], children: [] }] } },
  extra: { "1": { TX: [{ who: "Y", oc: "Thịnh A", pos: "Gia Chủ", tax: "60 xu", paid: "" }], tn: ["1203 xu"] } },
  gallery: null,
  texts: null,
};

describe("backup export sheets", () => {
  const sheets = buildSheets(backup);
  const get = (n: string) => sheets.find((s) => s.name === n);
  it("has member lists, the tree and every table of both seasons", () => {
    expect(sheets.map((s) => s.name)).toEqual([
      "Tộc nhân Mùa 1", "Tộc nhân Mùa 2", "Gia phả",
      "M1 Thành tích khoa cử", "M1 Khảo thí", "M1 Của hồi môn", "M1 Thuế", "M1 Kinh thương",
      "M2 Thành tích khoa cử", "M2 Khảo thí", "M2 Của hồi môn", "M2 Thuế", "M2 Kinh thương",
    ]);
  });
  it("puts each member value under its column", () => {
    const s = get("Tộc nhân Mùa 1")!;
    expect(s.rows[0]?.[s.header.indexOf("Viện")]).toBe("Chính viện");
    expect(get("Tộc nhân Mùa 2")!.rows[0]?.at(-1)).toBe("Có");
  });
  it("lists every tree person with their parent", () => {
    expect(get("Gia phả")!.rows.map((r) => [r[0], r[2]])).toEqual([["Gốc", ""], ["Con", "Gốc"]]);
  });
  it("exports table rows and their notes", () => {
    expect(get("M1 Thuế")!.rows).toEqual([["Y", "Thịnh A", "Gia Chủ", "60 xu", ""], ["Ghi chú: 1203 xu"]]);
  });
});
