import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { sniffType } from "@/lib/upload/magic";
import { isAllowedClientPath, ownedBlobPathname, ownerTag } from "@/lib/upload/blob";
import { slugify } from "@/lib/slug";
import { blend, looksSemantic } from "@/lib/db/search";
import { FIXTURES } from "./helpers/pdf";

describe("magic-byte type check", () => {
  it("accepts real PDF/PNG/JPEG headers", () => {
    expect(sniffType(FIXTURES.clean())).toBe("application/pdf");
    expect(sniffType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  });
  it("rejects an .exe renamed to resume.pdf", () => {
    expect(sniffType(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBeNull();
    expect(sniffType(new TextEncoder().encode("<html><script>"))).toBeNull();
  });
});

describe("blob ownership", () => {
  const tag = ownerTag("user-a");
  const id = "123e4567-e89b-12d3-a456-426614174000";
  it("only lets a user request tokens for their own path", () => {
    expect(isAllowedClientPath(`uploads/${tag}/${id}.pdf`, "user-a")).toBe(true);
    expect(isAllowedClientPath(`uploads/${tag}/${id}.pdf`, "user-b")).toBe(false);
    expect(isAllowedClientPath(`uploads/${tag}/../x.pdf`, "user-a")).toBe(false);
    expect(isAllowedClientPath(`uploads/${tag}/${id}.exe`, "user-a")).toBe(false);
  });
  it("only accepts Blob-store URLs owned by the user", () => {
    const url = `https://abc.private.blob.vercel-storage.com/uploads/${tag}/${id}-AbCdEfGhIjKlMnOpQrStUvWxYz12.pdf`;
    expect(ownedBlobPathname(url, "user-a")).not.toBeNull();
    expect(ownedBlobPathname(url, "user-b")).toBeNull();
    expect(ownedBlobPathname(url.replace("blob.vercel-storage.com", "evil.com"), "user-a")).toBeNull();
  });
});

describe("slugs", () => {
  it("are human-readable", () => {
    expect(slugify("Aarav Sharma")).toBe("aarav-sharma");
    expect(slugify("  Zoë  O'Brien!! ")).toBe("zoe-o-brien");
    expect(slugify("💡")).toBe("student");
  });
});

describe("search ranking", () => {
  it("detects semantic queries", () => {
    expect(looksSemantic("python")).toBe(false);
    expect(looksSemantic("students who did climate research")).toBe(true);
    expect(looksSemantic("robotics?")).toBe(true);
  });
  it("blends 0.6 semantic + 0.4 keyword", () => {
    const ids = blend(
      [{ id: "kw", score: 1 }],
      [
        { id: "sem", score: 0.9 },
        { id: "weak", score: 0.1 },
      ],
    );
    expect(ids).toEqual(["sem", "kw"]); // 0.54 vs 0.40; "weak" is far below the best match
  });
  // Real gemini-embedding-001 similarities measured on the seed profiles.
  const sem = (pairs: [string, number][]) => pairs.map(([id, score]) => ({ id, score }));
  it("keeps the cluster of clearly best semantic matches", () => {
    const climate = sem([
      ["aarav", 0.611],
      ["ananya", 0.586],
      ["sara", 0.573],
      ["rohan", 0.548],
      ["kabir", 0.516],
      ["meera", 0.514],
      ["zara", 0.507],
      ["dev", 0.486],
      ["ishita", 0.483],
      ["vihaan", 0.472],
    ]);
    expect(blend([], climate)).toEqual(["aarav", "ananya", "sara"]);
  });
  it("returns no semantic-only matches when nothing stands out", () => {
    const poetry = sem([
      ["rohan", 0.556],
      ["meera", 0.541],
      ["zara", 0.539],
      ["aarav", 0.538],
      ["dev", 0.531],
      ["kabir", 0.53],
      ["vihaan", 0.526],
      ["ananya", 0.525],
      ["sara", 0.505],
      ["ishita", 0.495],
    ]);
    expect(blend([], poetry)).toEqual([]);
    expect(blend([{ id: "zara", score: 2 }], poetry)).toEqual(["zara"]); // keyword hits always stay
  });
});

describe("consent default", () => {
  it("directoryConsent defaults to false in the schema", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    expect(schema).toMatch(/directoryConsent\s+Boolean\s+@default\(false\)/);
    expect(schema).toMatch(/isBuildemicsResearcher\s+Boolean\s+@default\(false\)/);
  });
});
