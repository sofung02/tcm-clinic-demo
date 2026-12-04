/**
 * Generates an Excel-compatible UTF-8 CSV with BOM (\uFEFF) so Traditional Chinese
 * renders cleanly on both Windows and macOS Excel without mojibake.
 */
export function toCsvWithBom(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const escapeCell = (val: string | number | boolean | null | undefined) => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ];

  return "\uFEFF" + lines.join("\r\n");
}
