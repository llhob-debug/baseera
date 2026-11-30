// Accept a decimal or a correctly grouped amount in Arabic or Western numerals.
export function financialNumber(raw: string, min = 0, max = Number.MAX_SAFE_INTEGER): number | null {
  const normalized = raw.trim()
    .replace(/[٠-٩]/g, char => String(char.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, char => String(char.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, ".").replace(/٬/g, ",").replace(/−/g, "-")
    .replace(/[\u061c\u200e\u200f]/g, "");
  const decimal = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  if (!decimal.test(normalized)) return null;
  const value = Number(normalized.replace(/,/g, ""));
  return Number.isFinite(value) && value >= min && value <= max ? value : null;
}
