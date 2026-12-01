// Months are ISO dates on the first of the month ("2026-03-01"), as stored in the database.
// All arithmetic is done on year/month numbers, never Date objects, to avoid time-zone shifts.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

function parseIsoDate(value: string): { year: number; month: number; day: number } {
  const match = ISO_DATE.exec(value);
  if (!match) throw new Error(`expected an ISO date (YYYY-MM-DD), got ${JSON.stringify(value)}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function toIsoMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

export function addMonths(isoMonth: string, count: number): string {
  const { year, month } = parseIsoDate(isoMonth);
  const index = year * 12 + (month - 1) + count;
  return toIsoMonth(Math.floor(index / 12), (index % 12) + 1);
}

/** First day of the current month in Portugal, as an ISO date. */
export function currentMonth(now: Date = new Date()): string {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
  })
    .format(now)
    .split("-");
  return `${year}-${month}-01`;
}

/** Today's date in Portugal, as an ISO date. */
export function today(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(now);
}

/** The month a new payment should start from: right after the paid-through month, else this month. */
export function nextMonthToPay(paidThrough: string | null, now: Date = new Date()): string {
  return paidThrough ? addMonths(paidThrough, 1) : currentMonth(now);
}

/** "março de 2026" */
export function formatMonth(isoMonth: string): string {
  const { year, month } = parseIsoDate(isoMonth);
  return `${MONTH_NAMES[month - 1]} de ${year}`;
}

/** "mar." — for compact tables. */
export function formatMonthShort(monthNumber: number): string {
  const name = MONTH_NAMES[monthNumber - 1];
  return name.length <= 4 ? name : `${name.slice(0, 3)}.`;
}

/** "05/01/2026" */
export function formatDate(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate.slice(0, 10));
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

const euroFormatter = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });

export function formatEuro(amount: number): string {
  return euroFormatter.format(amount);
}
