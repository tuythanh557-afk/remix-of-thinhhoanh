import { describe, expect, it } from "vitest";
import { removeNode, saveNode, findParent, dropPerson, type TreeNode } from "@/lib/tree";

const n = (id: string, children: TreeNode[] = []): TreeNode => ({ id, name: id, seasons: [], partners: [], children });
const tree = () => n("A", [n("B", [n("C")]), n("D")]);

describe("family tree edits", () => {
  it("adds a child under the chosen parent", () => {
    const r = saveNode(tree(), n("E"), "D");
    expect(findParent(r, "E")?.id).toBe("D");
  });
  it("deleting a member removes their whole branch", () => {
    const r = tree();
    removeNode(r, "B");
    expect(JSON.stringify(r)).not.toContain('"C"');
  });
  it("moving a member keeps their children", () => {
    const r = saveNode(tree(), { ...n("B"), name: "B2" }, "D");
    expect(findParent(r, "B")?.id).toBe("D");
    expect(findParent(r, "C")?.id).toBe("B");
  });
  it("refuses to move a member under their own descendant", () => {
    expect(() => saveNode(tree(), n("B"), "C")).toThrow();
  });
  it("deleting a member from the list removes them from the tree", () => {
    const res = dropPerson(tree(), "D");
    expect(res.changed).toBe(true);
    expect(JSON.stringify(res.root)).not.toContain('"D"');
  });
  it("deleting a member from the list removes them as a partner", () => {
    const t = tree();
    t.partners = [{ name: "Vợ", season: 1 }];
    expect(dropPerson(t, "Vợ").root.partners).toEqual([]);
  });
  it("keeps a deleted member who still has descendants in the tree", () => {
    const res = dropPerson(tree(), "B");
    expect(res.changed).toBe(false);
    expect(res.kept).toBe(1);
    expect(findParent(res.root, "C")?.id).toBe("B");
  });
});
