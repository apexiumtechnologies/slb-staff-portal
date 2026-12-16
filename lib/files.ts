export const MAX_BYTES = 10 * 1024 * 1024;
export const ALLOWED = new Map([
  ['application/pdf', 'pdf'],
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
]);

/** Checks the file's first bytes, so a renamed file cannot pass as a PDF or image. */
export function sniff(buf: Buffer): string | null {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

export const XLSX_DOCX = new Map([
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx'],
  ['application/vnd.ms-excel', 'xls'],
]);

/** Timesheets may also be Excel files (zip-based xlsx). */
export function sniffTimesheet(buf: Buffer): string | null {
  const s = sniff(buf);
  if (s) return s;
  if (buf[0] === 0x50 && buf[1] === 0x4b) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return null;
}

export const safeName = (n: string) => n.replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';
