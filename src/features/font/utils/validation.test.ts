import { describe, expect, it } from "vitest";
import { progress, sanitizeFileName, validateEnglishName, validateUpload } from "./validation";
describe("font validation",()=>{
  it("validates English font names",()=>{expect(validateEnglishName("Jiyoon-2026")).toBe(true);expect(validateEnglishName("지윤 폰트")).toBe(false);});
  it("calculates bounded progress",()=>{expect(progress(73,146)).toBe(50);expect(progress(200,146)).toBe(100);});
  it("normalizes file names",()=>{expect(sanitizeFileName("내 양식 1.png")).toMatch(/\.png$/);});
  it("rejects unsupported files",()=>{expect(validateUpload(new File(["x"],"bad.exe",{type:"application/x-msdownload"}))).toContain("지원하지 않는");});
});
