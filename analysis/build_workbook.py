"""Builds public/freelancer-tax-pricing-model.xlsx with live formulas.
Run with a Python that has openpyxl: python analysis/build_workbook.py
"""
import json, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.formatting.rule import CellIsRule
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = pathlib.Path(__file__).parent.parent
T = json.load(open(ROOT / "data/stbvv_tables.json"))
wb = Workbook()
BOLD = Font(bold=True)
INPUT = PatternFill("solid", fgColor="E2ECE4")
EUR = '#,##0" €"'
EUR2 = '#,##0.00" €"'
red = PatternFill("solid", fgColor="F4C7C3")


def name(ws, cell, nm):
    wb.defined_names[nm] = DefinedName(nm, attr_text=f"'{ws.title}'!${cell[0]}${cell[1:]}")


# ---- Read me
ws = wb.active
ws.title = "Read me"
lines = [
    "Pricing and capacity model: advisor-backed tax package for VAT-registered sole proprietors (EÜR) in Germany",
    "Independent work sample by Julius Petersen, MSc student at Nova SBE. Not affiliated with or endorsed by Taxfix. As of 28 Nov 2026.",
    "",
    "How to use: change the green cells on 'Inputs'. Every other number is a formula.",
    "Fees follow the StBVV as amended in 2025 (BGBl. 2025 I Nr. 105), tables read from the official XML on gesetze-im-internet.de.",
    "Fee rules: ESt § 24 Abs. 1 Nr. 1, EÜR § 25 Abs. 1, annual VAT § 24 Abs. 1 Nr. 8, GewSt § 24 Abs. 1 Nr. 5, bookkeeping § 33 Abs. 1 with VAT pre-returns included (§ 33 Abs. 8).",
    "Mid fee (Mittelgebühr) = (min + max) / 2 is a convention, not a legal value. Fees are net and before expenses (§ 16).",
    "Advisor hours per client are assumptions. Measure them before setting a price.",
    "Simplifications: all turnover at 19% VAT; EÜR receipts and expenses include VAT; profit stands in for the Gewerbeertrag.",
    "Segment counts: Destatis Umsatzsteuerstatistik (Voranmeldungen) 2024, table 73311, sole proprietors.",
    "Capacity: about 1,250 productive hours per person and year (DATEV rule of thumb). Time fee range: € 16.50 to € 41 per started quarter hour (§ 13 StBVV).",
    "This is not tax or legal advice.",
]
for i, l in enumerate(lines, 1):
    ws.cell(i, 1, l)
ws["A1"].font = Font(bold=True, size=13)
ws.column_dimensions["A"].width = 130

# ---- StBVV tables (lookup on the exclusive lower bound, so MATCH(value, from, 1) finds the "bis" row)
tb = wb.create_sheet("StBVV tables")
col = 1
for key, title in (("A", "Tabelle A (Anlage 1)"), ("B", "Tabelle B (Anlage 2)"), ("C", "Tabelle C (Anlage 3)")):
    rows = T[key]["rows"]
    tb.cell(1, col, title).font = BOLD
    for j, h in enumerate(("from (exclusive)", "bis", "full fee 10/10")):
        tb.cell(2, col + j, h).font = BOLD
    prev = 0
    for i, (bound, fee) in enumerate(rows, 3):
        tb.cell(i, col, prev)
        tb.cell(i, col + 1, bound)
        tb.cell(i, col + 2, fee)
        prev = bound
    last = 2 + len(rows)
    L = lambda c: tb.cell(1, c).column_letter
    rng = lambda c: f"'StBVV tables'!${L(c)}$3:${L(c)}${last}"
    wb.defined_names[f"from_{key}"] = DefinedName(f"from_{key}", attr_text=rng(col))
    wb.defined_names[f"fee_{key}"] = DefinedName(f"fee_{key}", attr_text=rng(col + 2))
    for j in range(3):
        tb.column_dimensions[L(col + j)].width = 16
    col += 4
tb.cell(1, col, "Above the last row: Tabelle C + 36 € per started 50,000 € above 500,000 €; Tabelle A + 149 € per started 50,000 € above 600,000 €.")


def fee(table, value_expr):
    """Full fee for a Gegenstandswert. The small offset makes a value equal to a bound land in that bound's row."""
    look = f"INDEX(fee_{table},MATCH(({value_expr})-0.005,from_{table},1))"
    if table == "C":
        return f"IF(({value_expr})>500000,512+CEILING((({value_expr})-500000)/50000,1)*36,{look})"
    if table == "A":
        return f"IF(({value_expr})>600000,3404+CEILING((({value_expr})-600000)/50000,1)*149,{look})"
    return look


# ---- Inputs
inp = wb.create_sheet("Inputs", 1)
inputs = [
    ("Net turnover per year (€)", 60000, "turnover", EUR),
    ("Net business expenses per year (€)", 21000, "expenses", EUR),
    ("Trade income, files GewSt (Ja/Nein)", "Nein", "gewerbe", None),
    ("VAT rate", 0.19, "vat", "0%"),
    ("Taxfix platform fee per month (€)", 19.99, "platform", EUR2),
    ("Advisor hours per client, annual returns only (assumption)", 3, "hours_annual", "0.0"),
    ("Advisor hours per client, full service (assumption)", 8, "hours_full", "0.0"),
    ("Clients for the capacity check", 10000, "clients", "#,##0"),
    ("Productive hours per advisor and year (DATEV)", 1250, "productive_hours", "#,##0"),
    ("Lowest legal time fee per hour (§ 13 StBVV)", 66, "time_fee_min", EUR),
    ("Expense ratio for the segment sheet", 0.35, "expense_ratio", "0%"),
    ("Full-service price per month (€)", 109, "price", EUR2),
    ("Advisor fee inside that price per year (€, assumption)", 900, "advisor_fee", EUR),
    ("Taxfix cost to serve per client and year (€, assumption)", 60, "cost_to_serve", EUR),
    ("Payment fees (share of billings, assumption)", 0.02, "payment_fee", "0%"),
    ("Cost to win a client (€, assumption)", 150, "cac", EUR),
    ("Share of the 50k to 100k band reached (assumption)", 0.01, "reach", "0.0%"),
]
inp["A1"], inp["B1"] = "Input", "Value"
inp["A1"].font = inp["B1"].font = BOLD
for i, (label, val, nm, fmt) in enumerate(inputs, 2):
    inp.cell(i, 1, label)
    c = inp.cell(i, 2, val)
    c.fill = INPUT
    if fmt:
        c.number_format = fmt
    name(inp, f"B{i}", nm)
dv = DataValidation(type="list", formula1='"Ja,Nein"', allow_blank=False)
inp.add_data_validation(dv)
dv.add("B4")
dv2 = DataValidation(type="decimal", operator="between", formula1="0", formula2="600000")
inp.add_data_validation(dv2)
dv2.add("B2")
inp.column_dimensions["A"].width = 58
inp.column_dimensions["B"].width = 16
inp["A21"] = "Derived"
inp["A21"].font = BOLD
derived = [
    ("Profit", "=MAX(turnover-expenses,0)", "profit"),
    ("EÜR receipts incl. VAT", "=turnover*(1+vat)", "receipts"),
    ("EÜR expenses incl. VAT", "=expenses*(1+vat)", "outgoings"),
]
for i, (label, f, nm) in enumerate(derived, 22):
    inp.cell(i, 1, label)
    inp.cell(i, 2, f).number_format = EUR
    name(inp, f"B{i}", nm)

# ---- Fees
fs = wb.create_sheet("Fees", 2)
heads = ["Service", "Rule", "Gegenstandswert", "Full fee 10/10", "Min tenths", "Max tenths", "Months", "Min per year", "Max per year", "Mid per year", "In tier"]
for j, h in enumerate(heads, 1):
    fs.cell(1, j, h).font = BOLD
services = [
    ("Income tax return (ESt)", "§ 24 Abs. 1 Nr. 1", "MAX(profit,8000)", "A", 1, 6, 1, "annual"),
    ("Profit statement (EÜR)", "§ 25 Abs. 1", "MAX(receipts,outgoings,17500)", "B", 5, 30, 1, "annual"),
    ("Annual VAT return", "§ 24 Abs. 1 Nr. 8", "MAX(0.1*turnover,8000)", "A", 1, 8, 1, "annual"),
    ("Trade tax return (GewSt)", "§ 24 Abs. 1 Nr. 5", "MAX(profit,8000)", "A", 1, 6, 1, "annual"),
    ("Bookkeeping with all VAT pre-returns", "§ 33 Abs. 1, 8", "MAX(receipts,outgoings,15000)", "C", 2, 12, 12, "books"),
]
for i, (label, rule, gv, table, lo, hi, months, tier) in enumerate(services, 2):
    fs.cell(i, 1, label)
    fs.cell(i, 2, rule)
    fs.cell(i, 3, f"={gv}").number_format = EUR
    fs.cell(i, 4, f"={fee(table, f'C{i}')}").number_format = EUR
    fs.cell(i, 5, lo)
    fs.cell(i, 6, hi)
    fs.cell(i, 7, months)
    active = 'IF(gewerbe="Ja",1,0)' if "GewSt" in label else "1"
    fs.cell(i, 8, f"={active}*G{i}*E{i}*D{i}/10").number_format = EUR2
    fs.cell(i, 9, f"={active}*G{i}*F{i}*D{i}/10").number_format = EUR2
    fs.cell(i, 10, f"=(H{i}+I{i})/2").number_format = EUR2
    fs.cell(i, 11, tier)
for c, w in zip("ABCDEFGHIJK", (38, 18, 16, 14, 11, 11, 8, 14, 14, 14, 8)):
    fs.column_dimensions[c].width = w

# ---- Tiers
ts = wb.create_sheet("Tiers", 3)
for j, h in enumerate(["", "Middle tier (annual returns)", "Full service"], 1):
    ts.cell(1, j, h).font = BOLD
rows = [
    ("Advisor fee per year at the legal minimum", '=SUMIF(Fees!K2:K6,"annual",Fees!H2:H6)', '=B2+Fees!H6', EUR),
    ("Advisor fee per year at the Mittelgebühr", '=SUMIF(Fees!K2:K6,"annual",Fees!J2:J6)', '=B3+Fees!J6', EUR),
    ("Advisor fee per year at the maximum", '=SUMIF(Fees!K2:K6,"annual",Fees!I2:I6)', '=B4+Fees!I6', EUR),
    ("Price per month at the floor (minimum + platform fee)", "=B2/12+platform", "=C2/12+platform", EUR2),
    ("Advisor hours per client (input)", "=hours_annual", "=hours_full", "0.0"),
    ("Advisor earnings per hour at the floor", '=IF(B6>0,B2/B6,"n/a")', '=IF(C6>0,C2/C6,"n/a")', EUR),
    ("Hours the floor fee pays at the lowest time fee", "=B2/time_fee_min", "=C2/time_fee_min", "0.0"),
    ("Taxfix platform revenue per client and year", "=platform*12", "=platform*12", EUR),
    ("Advisor FTE needed for the client count", "=clients*B6/productive_hours", "=clients*C6/productive_hours", "0.0"),
]
for i, (label, a, b, fmt) in enumerate(rows, 2):
    ts.cell(i, 1, label)
    ts.cell(i, 2, a).number_format = fmt
    ts.cell(i, 3, b).number_format = fmt
ts.column_dimensions["A"].width = 52
ts.column_dimensions["B"].width = 26
ts.column_dimensions["C"].width = 16
ts.conditional_formatting.add("B7:C7", CellIsRule(operator="lessThan", formula=["time_fee_min"], fill=red))
ts["A12"] = "Red in row 7: the advisor earns less per hour than the lowest legal time fee. Raise the price or cut the hours."

# ---- Taxfix P&L per full-service client
pl = wb.create_sheet("Taxfix P&L", 4)
pl["A1"], pl["B1"] = "Per full-service client and year", "€"
pl["A1"].font = pl["B1"].font = BOLD
plrows = [
    ("Client pays", "=price*12", EUR),
    ("Advisor fee", "=-advisor_fee", EUR),
    ("Payment fees", "=-price*12*payment_fee", EUR),
    ("Taxfix cost to serve", "=-cost_to_serve", EUR),
    ("Taxfix contribution", "=SUM(B2:B5)", EUR),
    ("Months to earn back the cost to win a client", '=IF(B6>0,cac/(B6/12),"never")', "0.0"),
    ("Advisor fee per hour at the full-service hours", '=IF(hours_full>0,advisor_fee/hours_full,"n/a")', EUR),
    ("Advisor fee vs legal minimum for the profile on Inputs", "=advisor_fee-Tiers!C2", EUR),
    ("Clients at the chosen reach of the 50k to 100k band", "=ROUND(Segments!B3*reach,0)", "#,##0"),
    ("Yearly billings at that reach", "=B10*B2", EUR),
    ("Taxfix contribution at that reach", "=B10*B6", EUR),
    ("Advisor FTE needed at that reach", "=B10*hours_full/productive_hours", "0.0"),
]
for i, (label, f, fmt) in enumerate(plrows, 2):
    pl.cell(i, 1, label)
    pl.cell(i, 2, f).number_format = fmt
pl["B6"].font = pl["A6"].font = BOLD
pl.column_dimensions["A"].width = 58
pl.column_dimensions["B"].width = 18
pl.conditional_formatting.add("B8", CellIsRule(operator="lessThan", formula=["time_fee_min"], fill=red))
pl.conditional_formatting.add("B9", CellIsRule(operator="lessThan", formula=["0"], fill=red))
pl["A15"] = "Red in row 8: advisor earns less than the lowest legal time fee. Red in row 9: advisor fee below the StBVV minimum, so the § 4a test applies."

# ---- Scenarios: advisor hourly rate for full-service prices and hours
sc = wb.create_sheet("Scenarios", 4)
sc["A1"] = "Advisor earnings per hour, full service: (price per month - platform fee) x 12 / hours"
sc["A1"].font = BOLD
sc["A2"] = "Price per month (rows) / advisor hours per year (columns)"
hours = [4, 6, 8, 10, 12]
prices = [59, 69, 79, 89, 99, 119, 149]
for j, h in enumerate(hours, 2):
    sc.cell(3, j, h).font = BOLD
for i, p in enumerate(prices, 4):
    sc.cell(i, 1, p).number_format = EUR
    sc.cell(i, 1).font = BOLD
    for j in range(2, 2 + len(hours)):
        L = sc.cell(3, j).column_letter
        sc.cell(i, j, f"=MAX($A{i}-platform,0)*12/{L}$3").number_format = EUR
sc.conditional_formatting.add(f"B4:F{3 + len(prices)}", CellIsRule(operator="lessThan", formula=["time_fee_min"], fill=red))
sc.column_dimensions["A"].width = 14

# ---- Segments
sg = wb.create_sheet("Segments", 5)
heads = ["Turnover band", "Sole proprietors 2024", "Midpoint turnover", "Expenses", "Profit", "ESt min", "EÜR min", "USt-JE min", "Books min", "Middle tier floor / month", "Full service floor / month"]
for j, h in enumerate(heads, 1):
    sg.cell(1, j, h).font = BOLD
bands = [("22k to 50k", 22001, 50000, 464790), ("50k to 100k", 50000, 100000, 440721), ("100k to 250k", 100000, 250000, 497199), ("250k to 500k", 250000, 500000, 251764)]
for i, (lbl, lo, hi, n) in enumerate(bands, 2):
    sg.cell(i, 1, lbl)
    sg.cell(i, 2, n).number_format = "#,##0"
    sg.cell(i, 3, (lo + hi) / 2).number_format = EUR
    sg.cell(i, 4, f"=C{i}*expense_ratio").number_format = EUR
    sg.cell(i, 5, f"=MAX(C{i}-D{i},0)").number_format = EUR
    sg.cell(i, 6, f"=1*{fee('A', f'MAX(E{i},8000)')}/10").number_format = EUR
    sg.cell(i, 7, f"=5*{fee('B', f'MAX(C{i}*(1+vat),D{i}*(1+vat),17500)')}/10").number_format = EUR
    sg.cell(i, 8, f"=1*{fee('A', f'MAX(0.1*C{i},8000)')}/10").number_format = EUR
    sg.cell(i, 9, f"=12*2*{fee('C', f'MAX(C{i}*(1+vat),D{i}*(1+vat),15000)')}/10").number_format = EUR
    sg.cell(i, 10, f"=(F{i}+G{i}+H{i})/12").number_format = EUR2
    sg.cell(i, 11, f"=(F{i}+G{i}+H{i}+I{i})/12").number_format = EUR2
sg.cell(7, 1, "Source: Destatis, Umsatzsteuerstatistik (Voranmeldungen) 2024, table 73311, natural persons. Floors are advisor fees only, freelancer case (no GewSt).")
for c, w in zip("ABCDEFGHIJK", (14, 20, 16, 12, 12, 10, 10, 11, 11, 22, 22)):
    sg.column_dimensions[c].width = w

# ---- Offers
of = wb.create_sheet("Offers", 6)
heads = ["Offer", "Low €/month net", "High €/month net", "Who does the work", "Note", "Source (seen 28 Nov 2026)"]
for j, h in enumerate(heads, 1):
    of.cell(1, j, h).font = BOLD
offers = [
    ("Lexware Office", 7.9, 32.9, "You", "Bookkeeping and VAT pre-returns", "https://www.lexware.de/preise/"),
    ("Norman", 9, 29, "You", "Yearly billing; Max adds EÜR and income tax", "https://norman.finance/de/preise"),
    ("Taxfix Essentials", 19.99, 19.99, "You", "Bookkeeping and VAT pre-returns", "https://taxfix.de/en/offer-for-self-employed/"),
    ("sevdesk", 25.9, 34.9, "You", "Bookkeeping plans", "https://sevdesk.de/preise/"),
    ("Accountable", 29.9, 59.9, "You", "Steuern to Max, yearly billing", "https://www.accountable.de/preise/"),
    ("Kontist tax service (older)", 79, 99, "Steuerberater", "Older offer for Kontist account customers; main pages now point to partner firms", "https://kontist.com/en/product/steuerservice-test/"),
    ("b'steuern", 159, 374, "Steuerberater", "12-month minimum, private ESt extra", "https://www.bsteuern.com/preise"),
    ("steuerberaten.de", 250, 250, "Steuerberater", "Often flat up to 200,000 € turnover", "https://www.steuerberaten.de/preise/"),
    ("Taxfix Expert (VAT-registered)", None, None, "Steuerberater", "Waitlist, no price published", "https://taxfix.de/umsatzsteuerpflichtig-steuerberater/"),
]
for i, row in enumerate(offers, 2):
    for j, v in enumerate(row, 1):
        c = of.cell(i, j, v)
        if j in (2, 3) and v is not None:
            c.number_format = EUR2
for c, w in zip("ABCDEF", (30, 14, 14, 16, 52, 52)):
    of.column_dimensions[c].width = w

for sheet in wb.worksheets:
    sheet.sheet_view.showGridLines = sheet.title not in ("Read me",)
    for row in sheet.iter_rows():
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=sheet.title == "Read me")
out = ROOT / "public/freelancer-tax-pricing-model.xlsx"
wb.save(out)
print("saved", out)
