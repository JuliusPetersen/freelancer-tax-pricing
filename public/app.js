import { tiers, economics, advisorFte, segmentFloors, TIME_FEE_PER_HOUR, PRODUCTIVE_HOURS_PER_FTE } from "./model.js";

// Net prices per month, checked on 28 November 2026. Ranges: cheapest to dearest plan that fits a VAT-registered sole proprietor.
const OFFERS = [
  { name: "Lexware Office", kind: "software", lo: 7.9, hi: 32.9, url: "https://www.lexware.de/preise/", note: "Bookkeeping and VAT pre-returns, no annual returns" },
  { name: "Norman", kind: "software", lo: 9, hi: 29, url: "https://norman.finance/de/preise", note: "Yearly billing. Max adds EÜR and income tax, filed by you" },
  { name: "Taxfix Essentials", kind: "software", lo: 19.99, hi: 19.99, url: "https://taxfix.de/en/offer-for-self-employed/", note: "Bookkeeping and VAT pre-returns via ELSTER" },
  { name: "sevdesk", kind: "software", lo: 25.9, hi: 34.9, url: "https://sevdesk.de/preise/", note: "Bookkeeping plans, advisor access only" },
  { name: "Accountable", kind: "software", lo: 29.9, hi: 59.9, url: "https://www.accountable.de/preise/", note: "Steuern to Max, yearly billing, returns filed by you" },
  { name: "Kontist tax service (older)", kind: "advisor", lo: 79, hi: 99, url: "https://kontist.com/en/product/steuerservice-test/", note: "Older offer for Kontist account customers. Main pages now point to partner firms, so the current status is unclear" },
  { name: "b'steuern", kind: "advisor", lo: 159, hi: 374, url: "https://www.bsteuern.com/preise", note: "Einzelunternehmer, 12-month minimum, private income tax extra" },
  { name: "steuerberaten.de", kind: "advisor", lo: 250, hi: 250, url: "https://www.steuerberaten.de/preise/", note: "Often a flat 250 up to 200,000 euro turnover" },
];
const BANDS = segmentFloors(0.35);
const ESSENTIALS = 19.99;
const euro = (v, d = 0) => "€" + v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Price ladder ----------
const svg = document.getElementById("ladder");
const tip = document.getElementById("tip");
let bandIndex = 1;

function showTip(evt, html) {
  tip.innerHTML = html;
  const wrap = svg.parentElement.getBoundingClientRect();
  const r = (evt.target.getBoundingClientRect ? evt.target.getBoundingClientRect() : wrap);
  let x = r.left - wrap.left + r.width / 2 - 120;
  x = Math.max(0, Math.min(x, wrap.width - 260));
  tip.style.left = x + "px";
  tip.style.top = Math.max(0, r.top - wrap.top - 70) + "px";
  tip.classList.add("on");
}
const hideTip = () => tip.classList.remove("on");

function drawLadder() {
  const W = svg.parentElement.clientWidth;
  const padL = 8, padR = 16, rowH = 44, top = 34;
  const H = top + OFFERS.length * rowH + 34;
  const max = 400;
  const x = (v) => padL + (Math.min(v, max) / max) * (W - padL - padR);
  const b = BANDS[bandIndex];
  const floors = [
    { v: b.annualOnlyMin / 12 + ESSENTIALS, label: "Middle tier floor" },
    { v: b.fullServiceMin / 12 + ESSENTIALS, label: "Full service floor" },
  ];
  let s = "";
  // grid and axis
  for (let v = 0; v <= max; v += 50) {
    s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 28}" stroke="var(--rule)" stroke-width="1"/>`;
    if (W > 480 || v % 100 === 0) s += `<text x="${x(v)}" y="${H - 10}" text-anchor="middle">${euro(v)}</text>`;
  }
  // floor markers (drawn under the offers)
  floors.forEach((f, i) => {
    const fx = x(f.v);
    s += `<line x1="${fx}" x2="${fx}" y1="${top - 6}" y2="${H - 28}" stroke="var(--ink)" stroke-width="2"/>`;
    const anchor = fx > W - 140 ? "end" : "start";
    const dx = anchor === "end" ? -6 : 6;
    s += `<text class="floor-lbl" x="${fx + dx}" y="${i === 0 ? 14 : 28}" text-anchor="${anchor}">${f.label} ${euro(f.v)}</text>`;
  });
  OFFERS.forEach((o, i) => {
    const y = top + i * rowH + 26;
    const c = o.kind === "advisor" ? "var(--advisor)" : "var(--software)";
    const fill = o.kind === "advisor" ? c : "var(--paper)";
    const label = `${o.name} ${o.lo === o.hi ? euro(o.lo, 2) : euro(o.lo, 2) + " to " + euro(o.hi, 2)}`;
    s += `<text class="lbl" x="${x(o.lo)}" y="${y - 12}">${o.name}</text>`;
    if (o.hi > o.lo) s += `<line x1="${x(o.lo)}" x2="${x(o.hi)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2"/>`;
    for (const v of o.lo === o.hi ? [o.lo] : [o.lo, o.hi])
      s += `<circle cx="${x(v)}" cy="${y}" r="5" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
    // invisible, focusable hit target bigger than the mark
    s += `<rect class="hit" data-i="${i}" tabindex="0" role="img" aria-label="${label}. ${o.note}" x="${x(o.lo) - 10}" y="${y - 24}" width="${Math.max(x(o.hi) - x(o.lo) + 20, 24)}" height="34" fill="transparent"/>`;
  });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("height", H);
  svg.innerHTML = s;
  svg.querySelectorAll(".hit").forEach((el) => {
    const o = OFFERS[+el.dataset.i];
    const html = `<strong>${o.name}</strong><br>${o.lo === o.hi ? euro(o.lo, 2) : euro(o.lo, 2) + " to " + euro(o.hi, 2)} a month<br>${o.note}`;
    el.addEventListener("mouseenter", (e) => showTip(e, html));
    el.addEventListener("focus", (e) => showTip(e, html));
    el.addEventListener("mouseleave", hideTip);
    el.addEventListener("blur", hideTip);
  });
}

const bandsEl = document.querySelector(".bands");
BANDS.forEach((b, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = `€${b.label}`;
  btn.setAttribute("aria-pressed", String(i === bandIndex));
  btn.addEventListener("click", () => {
    bandIndex = i;
    bandsEl.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", String(j === i)));
    drawLadder();
  });
  bandsEl.appendChild(btn);
});

document.getElementById("offers-table").innerHTML =
  `<thead><tr><th>Offer</th><th>Per month, net</th><th>Who does the work</th></tr></thead><tbody>` +
  OFFERS.map((o) => `<tr><td><a href="${o.url}">${o.name}</a><br><small>${o.note}</small></td><td>${o.lo === o.hi ? euro(o.lo, 2) : euro(o.lo, 2) + " to " + euro(o.hi, 2)}</td><td>${o.kind === "advisor" ? "Steuerberater" : "You, with software"}</td></tr>`).join("") +
  `</tbody>`;

// ---------- Calculator ----------
const $ = (id) => document.getElementById(id);
const num = (id) => {
  const raw = $(id).value.trim().replace(/[\s.](?=\d{3}\b)/g, "").replace(",", ".");
  return raw === "" ? NaN : Number(raw);
};

function renderCalc() {
  const err = $("err");
  err.textContent = "";
  const fail = (msg) => { err.textContent = msg; for (const id of ["fees", "tiers", "capacity"]) $(id).innerHTML = ""; };
  const turnover = num("turnover"), expenses = num("expenses"), platform = num("platform");
  const hA = num("hoursAnnual"), hF = num("hoursFull");
  const bad = [["turnover", turnover], ["expenses", expenses], ["platform fee", platform], ["hours for annual returns", hA], ["hours for full service", hF]]
    .filter(([, v]) => !(Number.isFinite(v) && v >= 0)).map(([k]) => k);
  if (bad.length) return fail(`Enter a number of zero or more for: ${bad.join(", ")}.`);
  let t;
  try { t = tiers({ turnover, expenses, gewerbe: $("kind").value === "trade" }); }
  catch (e) { return fail(turnover > 600000 ? "This model covers turnover up to 600,000 euro. Enter a smaller amount." : e.message); }

  if ($("kind").value === "trade" && (t.frames.profit > 80000 || turnover > 800000))
    err.textContent = "Traders with more than 80,000 euro profit must keep double-entry books (§ 141 AO). The EÜR fees below then understate the work.";
  const rows = [...Object.values(t.frames.services), t.frames.books];
  $("fees").innerHTML =
    `<caption class="note" style="caption-side:bottom;text-align:left;padding-top:6px">Statutory fee frames per year, net, before expenses (§ 16). Mid is the usual Mittelgebühr convention, not a legal value.</caption>` +
    `<thead><tr><th>Service</th><th>Rule</th><th>Min</th><th>Mid</th><th>Max</th></tr></thead><tbody>` +
    rows.map((r) => `<tr><td>${r.label}</td><td>${r.rule}</td><td>${euro(r.min)}</td><td>${euro((r.min + r.max) / 2)}</td><td>${euro(r.max)}</td></tr>`).join("") +
    `</tbody>`;

  const tierView = (title, desc, frame, hours) => {
    const priceMonthly = frame.min / 12 + platform;
    const e = economics({ priceMonthly, advisorFeeYear: frame.min, advisorHours: hours });
    const rate = e.advisorPerHour;
    const verdict = !Number.isFinite(rate) ? "Enter advisor hours to see the hourly rate."
      : rate >= TIME_FEE_PER_HOUR.min
        ? `At ${hours} hours the advisor earns ${euro(rate)} an hour, at or above the lowest legal time fee of ${euro(TIME_FEE_PER_HOUR.min)}.`
        : `At ${hours} hours the advisor earns only ${euro(rate)} an hour, below the lowest legal time fee of ${euro(TIME_FEE_PER_HOUR.min)}. The price must rise or the hours fall.`;
    return `<div class="tier"><h3 style="margin-top:0">${title}</h3><p class="note" style="margin:0">${desc}</p><dl>
      <dt>Advisor fee at the legal minimum</dt><dd>${euro(frame.min)} a year</dd>
      <dt>Price with platform fee</dt><dd>${euro(priceMonthly, 2)} a month</dd>
      <dt>Advisor time this pays for at ${euro(TIME_FEE_PER_HOUR.min)} an hour</dt><dd>${e.hoursAtMinTimeFee.toFixed(1)} h</dd>
      <dt>Advisor fee at the Mittelgebühr</dt><dd>${euro(frame.mid)} a year</dd></dl>
      <p class="verdict">${verdict}</p></div>`;
  };
  $("tiers").innerHTML =
    tierView("Middle tier", "You book in the app. The advisor files EÜR, annual VAT and income tax returns.", t.annualOnly, hA) +
    tierView("Full service", "The advisor also does the books and all VAT pre-returns.", t.fullService, hF);
  const fteA = advisorFte(10000, hA), fteF = advisorFte(10000, hF);
  $("capacity").textContent = `10,000 clients need about ${Math.round(fteA)} advisor full-time equivalents in the middle tier and ${Math.round(fteF)} in full service, at ${PRODUCTIVE_HOURS_PER_FTE.toLocaleString("en-GB")} productive hours per person and year (DATEV rule of thumb). Not all of these hours need a Steuerberater.`;
}
$("profile").addEventListener("input", renderCalc);
$("profile").addEventListener("change", renderCalc);

// ---------- Taxfix economics per full-service client ----------
const PAYMENT_FEE = 0.02; // card and SEPA fees, a guess
function renderPnl() {
  const err = $("pnl-err");
  const price = num("price"), advisorFee = num("advisorFee"), cost = num("cost"), cac = num("cac");
  const platform = num("platform"), hours = num("hoursFull");
  const bad = [["price", price], ["advisor fee", advisorFee], ["cost to serve", cost], ["cost to win a client", cac]]
    .filter(([, v]) => !(Number.isFinite(v) && v >= 0)).map(([k]) => k);
  if (bad.length) { err.textContent = `Enter a number of zero or more for: ${bad.join(", ")}.`; $("pnl-out").innerHTML = $("pnl-size").textContent = ""; return; }
  err.textContent = advisorFee > price * 12 ? "The advisor fee is higher than the yearly price. Taxfix would lose money on every client." : "";
  const e = economics({ priceMonthly: price, advisorFeeYear: advisorFee, advisorHours: Number.isFinite(hours) ? hours : 0, platformCostYear: cost, paymentFeePct: PAYMENT_FEE });
  const payback = e.contributionYear > 0 ? cac / (e.contributionYear / 12) : Infinity;
  const rows = [
    ["Client pays per year", e.revenueYear],
    ["Advisor fee", -advisorFee],
    ["Payment fees (2%, a guess)", -e.revenueYear * PAYMENT_FEE],
    ["Taxfix cost to serve", -cost],
  ];
  $("pnl-out").innerHTML = `<tbody>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v < 0 ? "−" : ""}${euro(Math.abs(v))}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td>Taxfix contribution per client and year</td><td>${e.contributionYear < 0 ? "−" : ""}${euro(Math.abs(e.contributionYear))}</td></tr>
    <tr><td>Months to earn back the cost to win a client</td><td>${Number.isFinite(payback) ? payback.toFixed(1) : "never"}</td></tr></tfoot>`;
  const band = BANDS[1], clients = Math.round(band.soleProprietors * 0.01);
  const fte = Number.isFinite(hours) ? advisorFte(clients, hours) : NaN;
  $("pnl-size").textContent = `Scale check: 1% of the ${band.soleProprietors.toLocaleString("en-GB")} sole proprietors in the €50k to 100k band is ${clients.toLocaleString("en-GB")} clients. ` +
    `That is ${euro(clients * e.revenueYear / 1e6, 1)} million in yearly billings, ${euro(clients * e.contributionYear / 1e6, 1)} million contribution for Taxfix` +
    (Number.isFinite(fte) ? ` and about ${Math.round(fte)} advisor full-time equivalents at ${hours} hours per client.` : ".") +
    (Number.isFinite(platform) && platform * 12 > e.platformFeeYear ? " Taxfix keeps less here than from an Essentials subscription alone." : "");
}
$("pnl").addEventListener("input", renderPnl);
$("profile").addEventListener("input", renderPnl);

// ---------- Segments ----------
$("segments").innerHTML =
  `<thead><tr><th>Turnover band</th><th>Sole proprietors</th><th>Middle tier floor per month</th><th>Full service floor per month</th></tr></thead><tbody>` +
  BANDS.map((b) => `<tr><td>€${b.label}</td><td>${b.soleProprietors.toLocaleString("en-GB")}</td><td>${euro(b.annualOnlyMin / 12)}</td><td>${euro(b.fullServiceMin / 12)}</td></tr>`).join("") +
  `</tbody><tfoot><tr><td>Total</td><td>${BANDS.reduce((n, b) => n + b.soleProprietors, 0).toLocaleString("en-GB")}</td><td colspan="2">Advisor fee only, before the platform fee</td></tr></tfoot>`;

drawLadder();
renderCalc();
renderPnl();
let resizeTimer;
window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawLadder, 120); });
