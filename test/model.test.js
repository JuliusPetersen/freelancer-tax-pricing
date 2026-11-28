import { test } from "node:test";
import assert from "node:assert/strict";
import { fullFee, feeFrames, tiers, economics, advisorFte, segmentFloors } from "../public/model.js";

test("table lookups match the StBVV 2025 text", () => {
  // Values read from gesetze-im-internet.de, Anlagen 1 to 3.
  assert.equal(fullFee("A", 8000), 514);
  assert.equal(fullFee("A", 8001), 560);
  assert.equal(fullFee("A", 45000), 1215);
  assert.equal(fullFee("B", 17500), 166);
  assert.equal(fullFee("B", 75000), 338);
  assert.equal(fullFee("C", 15000), 72);
  assert.equal(fullFee("C", 500000), 512);
  assert.equal(fullFee("C", 500001), 548); // über 500 000 je angefangene 50 000 Euro 36
  assert.equal(fullFee("A", 650000), 3404 + 149);
});

test("minimum values apply (ESt and USt-JE at least 8,000, EÜR at least 17,500)", () => {
  const f = feeFrames({ turnover: 10000, expenses: 9000 });
  assert.equal(f.services.est.min, 51.4); // 1/10 of 514
  assert.equal(f.services.ustJe.max, 411.2); // 8/10 of 514
  assert.equal(f.services.euer.min, 83); // 5/10 of 166
});

test("worked example: freelancer, 60k turnover, 24k expenses", () => {
  const t = tiers({ turnover: 60000, expenses: 24000 });
  // ESt A(36,000) falls in the row "bis 40 000" = 1,125: 112.5 to 675. EÜR B(71,400)=338: 169 to 1,014. USt-JE A(8,000)=514: 51.4 to 411.2.
  assert.equal(Math.round(t.annualOnly.min * 100) / 100, 332.9);
  assert.equal(Math.round(t.annualOnly.max * 100) / 100, 2100.2);
  // Books C(71,400)=158 per month: 12 x 31.6 = 379.2 to 12 x 189.6 = 2,275.2
  assert.equal(Math.round(t.frames.books.min * 10) / 10, 379.2);
  assert.ok(Math.abs(t.fullService.min - 712.1) < 1e-9);
  assert.ok(!("gewst" in t.frames.services));
});

test("trade income adds the GewSt return", () => {
  const t = tiers({ turnover: 60000, expenses: 24000, gewerbe: true });
  assert.ok(Math.abs(t.frames.services.gewst.min - 112.5) < 1e-9);
});

test("bad input is rejected with a clear message", () => {
  assert.throws(() => feeFrames({ turnover: -1, expenses: 0 }), /turnover/);
  assert.throws(() => feeFrames({ turnover: NaN, expenses: 0 }), /turnover/);
  assert.throws(() => feeFrames({ turnover: 700000, expenses: 0 }), /outside this model/);
  assert.throws(() => fullFee("Z", 10), /unknown table/);
  assert.throws(() => economics({ priceMonthly: -5, advisorFeeYear: 0, advisorHours: 1 }), /priceMonthly/);
  assert.throws(() => segmentFloors(1.2), /expense ratio/);
});

test("expenses above turnover give zero profit, not a negative value", () => {
  const f = feeFrames({ turnover: 30000, expenses: 40000 });
  assert.equal(f.profit, 0);
  assert.equal(f.services.est.min, 51.4);
});

test("economics and capacity", () => {
  const e = economics({ priceMonthly: 50, advisorFeeYear: 360, advisorHours: 4, platformCostYear: 60, paymentFeePct: 0.02 });
  assert.equal(e.revenueYear, 600);
  assert.equal(e.platformFeeYear, 240);
  assert.equal(e.advisorPerHour, 90);
  assert.ok(Math.abs(e.contributionYear - 168) < 1e-9);
  assert.equal(advisorFte(10000, 5), 40);
  assert.equal(economics({ priceMonthly: 10, advisorFeeYear: 0, advisorHours: 0 }).advisorPerHour, Infinity);
});

test("segment floors rise with turnover", () => {
  const s = segmentFloors(0.35);
  for (let i = 1; i < s.length; i++) assert.ok(s[i].fullServiceMin > s[i - 1].fullServiceMin);
  assert.equal(s.reduce((n, x) => n + x.soleProprietors, 0), 1654474);
});
