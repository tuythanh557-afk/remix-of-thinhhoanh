import { describe, expect, it } from "vitest";
import { applyPerson, readPerson, EMPTY_PERSON, type SeasonExtras } from "@/lib/extras";

const base = (): SeasonExtras => ({
  DW: [{ who: "X", oc: "Thịnh A", pos: "Gia Chủ", dow: "500 xu", fund: "", paid: "" }],
  A: [{ oc: "Thịnh A", ach: "Thám Hoa" }],
});
const a = { oc: "Thịnh A", pos: "Gia Chủ", who: "Y" };

describe("member finance and exam edits", () => {
  it("reads a member's dowry and achievement from the season tables", () => {
    const p = readPerson(base(), "Thịnh A", "Gia Chủ");
    expect(p.dow).toBe("500 xu");
    expect(p.ach).toBe("Thám Hoa");
    expect(p.tax).toBe("");
  });
  it("updates the existing dowry row and adds a tax row", () => {
    const r = applyPerson(base(), 1, "Thịnh A", a, { ...EMPTY_PERSON, dow: "700 xu", tax: "60 xu", ach: "Thám Hoa" });
    expect(r.DW).toHaveLength(1);
    expect(r.DW?.[0]?.["dow"]).toBe("700 xu");
    expect(r.DW?.[0]?.["who"]).toBe("X");
    expect(r.TX).toEqual([{ who: "Y", oc: "Thịnh A", pos: "Gia Chủ", tax: "60 xu", paid: "" }]);
  });
  it("carries a rename over and removes a cleared achievement", () => {
    const r = applyPerson(base(), 1, "Thịnh A", { ...a, oc: "Thịnh B" }, { ...EMPTY_PERSON, dow: "500 xu" });
    expect(r.DW?.[0]?.["oc"]).toBe("Thịnh B");
    expect(r.A).toEqual([]);
  });
  it("adds nothing for a new member with no values", () => {
    const r = applyPerson({}, 2, "", { oc: "Mới" }, EMPTY_PERSON);
    expect(r).toEqual({});
  });
});
