export type CsvCell = string | number;

/**
 * One cell, safe to open in a spreadsheet.
 *
 * Excel and Sheets run a cell that starts with = + - or @ as a formula, and a
 * campaign's name is whatever somebody typed. A leading apostrophe makes it
 * text. Leading spaces and control characters are looked past, because the
 * spreadsheet looks past them too. Numbers are ours and are left alone.
 */
export function csvCell(value: CsvCell): string {
  if (typeof value === "number") return String(value);
  const safe = /^[\s\u0000-\u001f]*[=+\-@\uff1d\uff0b\uff0d\uff20]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows as a file. The mark at the front is what makes Excel read it as UTF-8. */
export function toCsv(rows: readonly (readonly CsvCell[])[]): string {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
