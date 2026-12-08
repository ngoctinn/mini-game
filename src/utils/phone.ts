export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

export function validateVietnamesePhone(raw: string): boolean {
  const normalized = normalizePhone(raw);
  return /^0(3|5|7|8|9)\d{8}$/.test(normalized);
}

export function maskPhone(raw: string): string {
  const clean = normalizePhone(raw);
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 4)}***${clean.slice(-3)}`;
}
