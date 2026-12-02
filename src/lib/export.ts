import { FIELDS, type CharData, type Season } from "./characters";
import { tables, type Extras } from "./extras";
import { walk, type TreeModel } from "./tree";

export type Backup = {
  exportedAt: string;
  characters: Record<string, CharData[]>;
  tree: TreeModel | null;
  extra: Extras;
  gallery: unknown;
  texts: unknown;
};

export type Sheet = { name: string; header: string[]; rows: string[][] };

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

/** One sheet per member list, the family tree (flattened, with each person's parent) and every season table. */
export function buildSheets(b: Backup): Sheet[] {
  const out: Sheet[] = [];
  for (const s of [1, 2] as Season[]) {
    const f = FIELDS[s];
    out.push({
      name: `Tộc nhân Mùa ${s}`,
      header: [...f.map((x) => x.label), ...(s === 2 ? ["Vị trí trống"] : [])],
      rows: (b.characters[String(s)] ?? []).map((d) => [...f.map((x) => str(d[x.key])), ...(s === 2 ? [d["v"] ? "Có" : ""] : [])]),
    });
  }
  const tree: string[][] = [];
  if (b.tree?.root)
    walk(b.tree.root, (n, _d, p) =>
      tree.push([
        n.name, str(n.generation), p?.name ?? "", n.pos ?? "", n.info ?? "", n.partners.map((x) => `${x.name} (Mùa ${x.season})`).join("; "),
        n.seasons.map((x) => `Mùa ${x}`).join(", "), n.note ?? "", n.photo ?? "",
      ]),
    );
  out.push({ name: "Gia phả", header: ["Tên", "Đời", "Cha / thuộc nhánh của", "Vị trí", "Chức vụ", "Phối ngẫu", "Xuất hiện ở", "Ghi chú", "Ảnh"], rows: tree });
  for (const s of [1, 2] as Season[]) {
    const sx = b.extra[String(s)] ?? {};
    for (const t of tables(s)) {
      const rows = (sx[t.key] ?? []).map((r) => t.cols.map((c) => str(r[c.key])));
      for (const line of t.note ? (sx[t.note] ?? []) : []) if (line.trim()) rows.push([`Ghi chú: ${line}`]);
      out.push({ name: `M${s} ${t.label}`, header: t.cols.map((c) => c.label), rows });
    }
  }
  return out;
}
