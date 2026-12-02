export type Season = 1 | 2;
export type CharData = Record<string, string | number | undefined>;

export const FIELDS: Record<Season, { key: string; label: string; long?: boolean }[]> = {
  1: [
    { key: "oc", label: "Tên OC" },
    { key: "who", label: "Người đảm nhận" },
    { key: "pos", label: "Vị trí" },
    { key: "age", label: "Tuổi" },
    { key: "sex", label: "Giới tính" },
    { key: "gen", label: "Đời" },
    { key: "chi", label: "Chi hệ" },
    { key: "vien", label: "Viện" },
    { key: "st", label: "Báo danh" },
    { key: "flag", label: "Vai vế" },
    { key: "info", label: "Chức vụ" },
    { key: "home", label: "Nơi ngụ", long: true },
    { key: "story", label: "Kịch bản / tiểu sử", long: true },
  ],
  2: [
    { key: "oc", label: "Tên OC" },
    { key: "who", label: "Người đảm nhận" },
    { key: "pos", label: "Vị trí" },
    { key: "age", label: "Tuổi" },
    { key: "sex", label: "Giới tính" },
    { key: "gen", label: "Đời" },
    { key: "chi", label: "Chi hệ" },
    { key: "ph", label: "Phòng" },
    { key: "info", label: "Chức vụ" },
    { key: "home", label: "Nơi ngụ", long: true },
    { key: "story", label: "Kịch bản / tiểu sử", long: true },
  ],
};

/** Drops empty text fields so the site shows its "Chưa cung cấp" fallbacks. */
export function cleanData(d: CharData): CharData {
  const out: CharData = {};
  for (const [k, v] of Object.entries(d)) {
    if (typeof v === "string") {
      const t = v.trim();
      if (t) out[k] = t;
    } else if (v !== undefined) out[k] = v;
  }
  return out;
}
