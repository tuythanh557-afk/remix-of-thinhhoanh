export type Partner = { name: string; season: number };
export type TreeNode = {
  id: string;
  name: string;
  generation?: number;
  seasons: number[];
  partners: Partner[];
  children: TreeNode[];
  profiles?: unknown[];
  /** Title shown on the tree card when no character row with the same OC name supplies one. */
  pos?: string;
  /** Official post, shown in the profile popup under the same rule. */
  info?: string;
  note?: string;
  photo?: string;
  photoPath?: string;
  _amb?: number;
};
export type TreeModel = { root: TreeNode; unresolved: unknown[] };

export function walk(n: TreeNode, f: (n: TreeNode, depth: number, parent: TreeNode | null) => void, d = 0, p: TreeNode | null = null) {
  f(n, d, p);
  n.children.forEach((c) => walk(c, f, d + 1, n));
}

export function findNode(root: TreeNode, id: string): TreeNode | null {
  if (root.id === id) return root;
  for (const c of root.children) {
    const f = findNode(c, id);
    if (f) return f;
  }
  return null;
}

export function findParent(root: TreeNode, id: string): TreeNode | null {
  for (const c of root.children) {
    if (c.id === id) return root;
    const f = findParent(c, id);
    if (f) return f;
  }
  return null;
}

/** Removes a node and its whole branch; returns the removed node. */
export function removeNode(root: TreeNode, id: string): TreeNode | null {
  const p = findParent(root, id);
  if (!p) return null;
  const i = p.children.findIndex((c) => c.id === id);
  return p.children.splice(i, 1)[0] ?? null;
}

/** Ids of a node and everything below it (a node can't move under these). */
export function branchIds(n: TreeNode): Set<string> {
  const s = new Set<string>();
  walk(n, (x) => s.add(x.id));
  return s;
}

/** Replaces node `id` with `next`, moving it under `parentId` when that differs. */
export function saveNode(root: TreeNode, next: TreeNode, parentId: string | null): TreeNode {
  const r = structuredClone(root);
  const existing = findNode(r, next.id);
  if (existing && existing === r) {
    Object.assign(r, next, { children: r.children });
    return r;
  }
  const children = existing ? existing.children : [];
  if (existing) {
    const p = findParent(r, next.id)!;
    if (parentId && parentId !== p.id) {
      if (branchIds(existing).has(parentId)) throw new Error("Không thể chuyển vào nhánh con của chính mình");
      removeNode(r, next.id);
      findNode(r, parentId)!.children.push({ ...next, children });
    } else {
      p.children[p.children.indexOf(existing)] = { ...next, children };
    }
    return r;
  }
  const parent = findNode(r, parentId ?? r.id);
  if (!parent) throw new Error("Không tìm thấy người cha");
  parent.children.push({ ...next, children: [] });
  return r;
}

/**
 * Removes a deleted member from the tree: as someone's partner, or as a person
 * when nobody is below them. A person with descendants stays, so their branch is kept.
 */
export function dropPerson(root: TreeNode, name: string): { root: TreeNode; changed: boolean; removed: TreeNode[]; kept: number } {
  const r = structuredClone(root);
  const removed: TreeNode[] = [];
  let changed = false;
  let kept = 0;
  const visit = (n: TreeNode) => {
    const ps = n.partners.filter((p) => p.name !== name);
    if (ps.length !== n.partners.length) { n.partners = ps; changed = true; }
    n.children = n.children.filter((c) => {
      if (c.name !== name) return true;
      if (c.children.length) { kept = branchIds(c).size - 1; return true; }
      removed.push(c);
      changed = true;
      return false;
    });
    n.children.forEach(visit);
  };
  visit(r);
  return { root: r, changed, removed, kept };
}
