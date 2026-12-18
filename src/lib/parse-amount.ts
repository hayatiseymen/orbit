export function parseLocalizedNumber(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/[₺€$"' \u00A0]/g, '')
    .replace(/(?:TRY|TL|USD|EUR)$/i, '');

  if (!/^[+-]?\d[\d.,]*$/.test(cleaned)) {
    return Number.NaN;
  }

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  // Hem nokta hem virgül varsa son gelen ondalık ayırıcıdır ("1.250,50" veya "1,250.50")
  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      return Number(cleaned.replace(/\./g, '').replace(',', '.'));
    }
    return Number(cleaned.replace(/,/g, ''));
  }

  // Sadece nokta varsa ("-1.250", "-12.000", "1.250.000" vs "99.99")
  if (hasDot) {
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      return Number(parts.join(''));
    }
    const intPart = parts[0].replace(/^[+-]/, '');
    const decPart = parts[1];
    if (decPart.length === 3 && intPart !== '0') {
      return Number(parts.join(''));
    }
    return Number(cleaned);
  }

  // Sadece virgül varsa ("-640,50", "+3000,00" vs "1,250,000")
  if (hasComma) {
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      return Number(parts.join(''));
    }
    const intPart = parts[0].replace(/^[+-]/, '');
    const decPart = parts[1];
    if (decPart.length === 3 && intPart !== '0') {
      return Number(parts.join(''));
    }
    return Number(cleaned.replace(',', '.'));
  }

  return Number(cleaned);
}