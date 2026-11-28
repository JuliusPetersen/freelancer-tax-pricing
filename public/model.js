// Fee and capacity model for an advisor-backed tax package for VAT-registered sole proprietors (EÜR).
// Law: StBVV as amended 2025 (gesetze-im-internet.de/stbgebv). Every rule used is cited next to the code.
import { TABLES } from "./stbvv-tables.js";

export const VAT_RATE = 0.19;
// StBVV § 13: Zeitgebühr 16.50 to 41 euro per started quarter hour.
export const TIME_FEE_PER_HOUR = { min: 66, max: 164 };
// DATEV rule of thumb for practice planning: about 1,250 productive hours per person and year.
export const PRODUCTIVE_HOURS_PER_FTE = 1250;

// Full fee (10/10) for a Gegenstandswert. Rows are "bis ... Euro": take the first bound >= value.
export function fullFee(table, value) {
  const rows = TABLES[table];
  if (!rows) throw new Error(`unknown table ${table}`);
  if (!(value >= 0)) throw new Error("value must be a number >= 0");
  for (const [bound, fee] of rows) if (value <= bound) return fee;
  const [top, fee] = rows[rows.length - 1];
  // Anlage 3: über 500 000 Euro je angefangene 50 000 Euro 36. Anlage 1: bis 5 Mio je angefangene 50 000 Euro 149.
  if (table === "C") return fee + Math.ceil((value - top) / 50000) * 36;
  if (table === "A" && value <= 5_000_000) return fee + Math.ceil((value - top) / 50000) * 149;
  throw new Error(`value ${value} is above the range this model supports for table ${table}`);
}

const frame = (table, value, lo, hi, months = 1) => {
  const f = fullFee(table, value);
  return { min: (months * lo * f) / 10, max: (months * hi * f) / 10 };
};

// Fee frames per service for one client and year, in euro net of VAT, before Auslagen (§ 16).
// turnover: net VAT-liable turnover. expenses: net business expenses. gewerbe: trade income (needs GewSt return).
export function feeFrames({ turnover, expenses, gewerbe = false, otherIncome = 0 }) {
  for (const [k, v] of Object.entries({ turnover, expenses, otherIncome }))
    if (!(Number.isFinite(v) && v >= 0)) throw new Error(`${k} must be a number >= 0`);
  if (turnover > 600000) throw new Error("turnover above 600,000 euro is outside this model (Bilanz or bigger cases)");
  const profit = Math.max(turnover - expenses, 0);
  // In an EÜR, VAT collected counts as a receipt and input VAT as an expense (simplified: all at 19%).
  const receipts = turnover * (1 + VAT_RATE);
  const outgoings = expenses * (1 + VAT_RATE);
  const services = {
    // § 24 Abs. 1 Nr. 1: ESt-Erklärung 1/10 to 6/10, Tabelle A, Summe der positiven Einkünfte, mindestens 8 000.
    est: { label: "Income tax return (ESt)", rule: "§ 24 Abs. 1 Nr. 1", ...frame("A", Math.max(profit + otherIncome, 8000), 1, 6) },
    // § 25 Abs. 1: EÜR 5/10 to 30/10, Tabelle B, höherer Betrag aus Betriebseinnahmen oder -ausgaben, mindestens 17 500.
    euer: { label: "Profit statement (EÜR)", rule: "§ 25 Abs. 1", ...frame("B", Math.max(receipts, outgoings, 17500), 5, 30) },
    // § 24 Abs. 1 Nr. 8: USt-Jahreserklärung 1/10 to 8/10, Tabelle A, 10 % der Entgelte, mindestens 8 000.
    ustJe: { label: "Annual VAT return", rule: "§ 24 Abs. 1 Nr. 8", ...frame("A", Math.max(0.1 * turnover, 8000), 1, 8) },
  };
  if (gewerbe)
    // § 24 Abs. 1 Nr. 5: GewSt-Erklärung 1/10 to 6/10, Tabelle A, Gewerbeertrag (here: profit), mindestens 8 000.
    services.gewst = { label: "Trade tax return (GewSt)", rule: "§ 24 Abs. 1 Nr. 5", ...frame("A", Math.max(profit, 8000), 1, 6) };
  // § 33 Abs. 1 and 6: Buchführung incl. Kontieren, monthly 2/10 to 12/10, Tabelle C, höherer Betrag aus Einnahmen
  // oder Ausgaben. § 33 Abs. 8: the UStVA fee is included.
  const books = { label: "Bookkeeping with all VAT pre-returns", rule: "§ 33 Abs. 1, 8", ...frame("C", Math.max(receipts, outgoings, 15000), 2, 12, 12) };
  return { profit, receipts, outgoings, services, books };
}

const sum = (list, key) => list.reduce((s, x) => s + x[key], 0);
const withMid = (min, max) => ({ min, max, mid: (min + max) / 2 }); // Mittelgebühr: a convention, not in the law

// Two advisor tiers: annual returns only (client books in the app) and full service (advisor books too).
export function tiers(profile) {
  const f = feeFrames(profile);
  const annual = Object.values(f.services);
  const annualOnly = withMid(sum(annual, "min"), sum(annual, "max"));
  const fullService = withMid(annualOnly.min + f.books.min, annualOnly.max + f.books.max);
  return { frames: f, annualOnly, fullService };
}

// Per-client economics for one tier.
// priceMonthly: what the client pays per month (net). advisorFeeYear: the advisor's agreed fee inside that price.
// advisorHours: advisor time per client and year. platformCostYear: Taxfix's own cost to serve (support, infra, ELSTER).
export function economics({ priceMonthly, advisorFeeYear, advisorHours, platformCostYear = 0, paymentFeePct = 0 }) {
  for (const [k, v] of Object.entries({ priceMonthly, advisorFeeYear, advisorHours, platformCostYear, paymentFeePct }))
    if (!(Number.isFinite(v) && v >= 0)) throw new Error(`${k} must be a number >= 0`);
  const revenueYear = priceMonthly * 12;
  const platformFeeYear = revenueYear - advisorFeeYear;
  const advisorPerHour = advisorHours > 0 ? advisorFeeYear / advisorHours : Infinity;
  const contributionYear = platformFeeYear - platformCostYear - revenueYear * paymentFeePct;
  return {
    revenueYear,
    platformFeeYear,
    advisorPerHour,
    contributionYear,
    // Hours the advisor fee pays for at the bottom of the § 13 time fee.
    hoursAtMinTimeFee: advisorFeeYear / TIME_FEE_PER_HOUR.min,
  };
}

// Advisor full-time equivalents needed for a client base.
export function advisorFte(clients, hoursPerClient, productiveHours = PRODUCTIVE_HOURS_PER_FTE) {
  if (!(clients >= 0 && hoursPerClient >= 0 && productiveHours > 0)) throw new Error("invalid capacity input");
  return (clients * hoursPerClient) / productiveHours;
}

// Destatis Umsatzsteuerstatistik (Voranmeldungen) 2024, table 73311, sole proprietors (natürliche Personen).
export const SEGMENTS = [
  { label: "22k to 50k", lo: 22001, hi: 50000, soleProprietors: 464790 },
  { label: "50k to 100k", lo: 50000, hi: 100000, soleProprietors: 440721 },
  { label: "100k to 250k", lo: 100000, hi: 250000, soleProprietors: 497199 },
  { label: "250k to 500k", lo: 250000, hi: 500000, soleProprietors: 251764 },
];

// Statutory floor per turnover band at the band's midpoint, for a given expense ratio.
export function segmentFloors(expenseRatio = 0.35, gewerbe = false) {
  if (!(expenseRatio >= 0 && expenseRatio < 1)) throw new Error("expense ratio must be between 0 and 1");
  return SEGMENTS.map((s) => {
    const turnover = (s.lo + s.hi) / 2;
    const t = tiers({ turnover, expenses: turnover * expenseRatio, gewerbe });
    return { ...s, turnover, annualOnlyMin: t.annualOnly.min, fullServiceMin: t.fullService.min };
  });
}
