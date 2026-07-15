const ALLOWED_TYPES = new Set(["image/jpeg","image/png","image/webp","application/pdf"]);
export const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
export function validateEnglishName(value:string){ return /^[A-Za-z0-9-]+$/.test(value); }
export function validateUpload(file:File){
  if(!ALLOWED_TYPES.has(file.type)) return "지원하지 않는 파일 형식입니다.";
  if(file.type !== "application/pdf" && file.size > MAX_IMAGE_SIZE) return "최대 파일 크기 15MB를 초과했습니다.";
  if(file.type === "application/pdf" && file.size > 30*1024*1024) return "PDF 최대 파일 크기 30MB를 초과했습니다.";
  return null;
}
export function sanitizeFileName(name:string){ return name.normalize("NFKD").replace(/[^A-Za-z0-9._-]/g,"-").replace(/-+/g,"-").slice(-100); }
export function progress(completed:number,total:number){ return total === 0 ? 0 : Math.min(100,Math.round(completed/total*100)); }

