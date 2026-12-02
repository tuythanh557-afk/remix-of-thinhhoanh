import type { CharData, Season } from "./characters";

export type XRow = Record<string, string>;
export type TableKey = "K" | "DW" | "TX" | "KT" | "A";
export type NoteKey = "dn" | "tn";
export type SeasonExtras = Partial<Record<TableKey, XRow[]>> & Partial<Record<NoteKey, string[]>>;
export type Extras = Record<string, SeasonExtras>;

export type Col = { key: string; label: string; options?: string[] };
export const EXAM_OPTIONS = ["Tham gia", "Không tham gia"];
export const PAID = "Đã chuyển tiền";

export function tables(season: Season): { key: TableKey; label: string; cols: Col[]; note?: NoteKey }[] {
  const person: Col[] = [
    { key: "who", label: "Đảm nhận" },
    { key: "oc", label: "Tên OC" },
    { key: "pos", label: "Vị trí" },
  ];
  return [
    {
      key: "A",
      label: "Thành tích khoa cử",
      cols: [{ key: "oc", label: "Tên OC" }, { key: "ach", label: "Thành tích" }],
    },
    {
      key: "K",
      label: "Khảo thí",
      cols: [
        { key: "st", label: "Khảo thí", options: EXAM_OPTIONS },
        ...person,
        { key: "age", label: "Tuế" },
        { key: "gen", label: "Đời" },
        { key: "chi", label: "Chi hệ" },
        season === 1 ? { key: "vien", label: "Viện" } : { key: "ph", label: "Phòng" },
      ],
    },
    {
      key: "DW",
      label: "Của hồi môn",
      note: "dn",
      cols: [...person, { key: "dow", label: "Của hồi môn" }, { key: "fund", label: "Quỹ gia tộc" }, { key: "paid", label: "Chuyển tiền" }],
    },
    {
      key: "TX",
      label: "Thuế",
      note: "tn",
      cols: [...person, { key: "tax", label: "Thuế" }, { key: "paid", label: "Chuyển tiền" }],
    },
    {
      key: "KT",
      label: "Kinh thương",
      cols: [
        { key: "name", label: "Tên tổ chức" },
        { key: "head", label: "Người đứng đầu" },
        { key: "staff", label: "Nhân viên" },
        { key: "kind", label: "Hình thức hoạt động" },
        { key: "area", label: "Địa bàn" },
      ],
    },
  ];
}

const lw = (s: string | undefined) => (s ?? "").toLocaleLowerCase("vi");

/** Same matching as the public page: by OC name, then by position when the name repeats. */
export function findRow(list: XRow[], oc: string, pos: string): number {
  if (!oc) return -1;
  const hits = list.map((r, i) => (r["oc"] === oc ? i : -1)).filter((i) => i >= 0);
  if (hits.length < 2) return hits[0] ?? -1;
  return hits.find((i) => lw(list[i]?.["pos"]) === lw(pos)) ?? hits[0] ?? -1;
}

/** One member's finance, exam and achievement values, as shown in the member form. */
export type PersonExtras = { exam: string; dow: string; fund: string; dowPaid: string; tax: string; taxPaid: string; ach: string };
export const EMPTY_PERSON: PersonExtras = { exam: "", dow: "", fund: "", dowPaid: "", tax: "", taxPaid: "", ach: "" };

export function readPerson(x: SeasonExtras, oc: string, pos: string): PersonExtras {
  const pick = (k: TableKey) => {
    const l = x[k] ?? [];
    return l[findRow(l, oc, pos)] ?? {};
  };
  const k = pick("K"), d = pick("DW"), t = pick("TX"), a = pick("A");
  return {
    exam: k["st"] ?? "", dow: d["dow"] ?? "", fund: d["fund"] ?? "", dowPaid: d["paid"] ?? "",
    tax: t["tax"] ?? "", taxPaid: t["paid"] ?? "", ach: a["ach"] ?? "",
  };
}

/** Writes a member's values back into the season tables; `oldOc` is the name before the edit so renames carry over. */
export function applyPerson(x: SeasonExtras, season: Season, oldOc: string, d: CharData, p: PersonExtras): SeasonExtras {
  const s = (k: string) => String(d[k] ?? "").trim();
  const oc = s("oc"), pos = s("pos");
  const out: SeasonExtras = { ...x };
  const upsert = (key: TableKey, vals: XRow, base: XRow, dropWhenEmpty = false) => {
    const list = [...(out[key] ?? [])];
    const i = findRow(list, oldOc || oc, pos);
    const empty = Object.values(vals).every((v) => !v.trim());
    if (i >= 0) {
      if (empty && dropWhenEmpty) list.splice(i, 1);
      else list[i] = { ...list[i], ...vals, oc };
    } else if (!empty && oc) list.push({ ...base, ...vals });
    else return;
    out[key] = list;
  };
  const who = { who: s("who"), oc, pos };
  upsert("K", { st: p.exam }, { ...who, age: s("age"), gen: s("gen"), chi: s("chi"), ...(season === 1 ? { vien: s("vien") } : { ph: s("ph") }) }, true);
  upsert("DW", { dow: p.dow, fund: p.fund, paid: p.dowPaid }, who);
  upsert("TX", { tax: p.tax, paid: p.taxPaid }, who);
  upsert("A", { ach: p.ach }, { oc }, true);
  return out;
}
