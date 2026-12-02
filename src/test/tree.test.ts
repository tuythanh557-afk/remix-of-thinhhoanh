import { describe, expect, it } from "vitest";
import { removeNode, saveNode, findParent, type TreeNode } from "@/lib/tree";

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
});
