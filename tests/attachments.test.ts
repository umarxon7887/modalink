import { describe, expect, it } from "vitest";
import { MAX_ATTACHMENTS, NO_IMAGE_HINT, promptCopy, toggleAttachment, type Attachment } from "@/lib/studio/attachments";

const w = (id: string, image = true): Attachment => ({ id, title: "Ish " + id, image_url: image ? `/f/${id}.png` : null, kind: "work" });

describe("goya prompt attachments", () => {
  it("adds and removes by id", () => {
    const one = toggleAttachment([], w("a")).list;
    expect(one.map((a) => a.id)).toEqual(["a"]);
    expect(toggleAttachment(one, w("a")).list).toEqual([]);
  });
  it("refuses works without a picture", () => {
    const r = toggleAttachment([], w("x", false));
    expect(r.list).toEqual([]);
    expect(r.error).toBe(NO_IMAGE_HINT);
  });
  it("caps at three", () => {
    let list: Attachment[] = [];
    for (const id of ["a", "b", "c"]) list = toggleAttachment(list, w(id)).list;
    const r = toggleAttachment(list, w("d"));
    expect(r.list).toHaveLength(MAX_ATTACHMENTS);
    expect(r.error).toMatch(/3 ta/);
    // removing one makes room again
    expect(toggleAttachment(toggleAttachment(list, w("b")).list, w("d")).list.map((a) => a.id)).toEqual(["a", "c", "d"]);
  });
  it("switches the prompt copy", () => {
    expect(promptCopy(0).hint).toBe("Uchala variant qoralamaga birga saqlanadi");
    expect(promptCopy(1).placeholder).toMatch(/^Bu ishga qanday o'zgartirish/);
    expect(promptCopy(2).hint).toBe("Natija ishingizga yangi versiya sifatida saqlanadi");
  });
});
