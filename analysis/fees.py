"""StBVV fee frames for a VAT-liable sole proprietor (EÜR). Tables from gesetze-im-internet.de (BGBl. 2025 I Nr. 105)."""
import json, math, pathlib
T = json.load(open(pathlib.Path(__file__).parent.parent / "data/stbvv_tables.json"))

def full_fee(table, value):
    rows = T[table]["rows"]
    for bound, fee in rows:
        if value <= bound:
            return fee
    top, fee = rows[-1]
    if table == "C":  # über 500 000 je angefangene 50 000 Euro 36
        return fee + math.ceil((value - top) / 50000) * 36
    if table == "A":  # bis 5 Mio je angefangene 50 000 Euro 149 (inputs here stay far below)
        return fee + math.ceil((value - top) / 50000) * 149
    raise ValueError("value above supported range")

VAT = 0.19
def services(turnover, expenses, gewerbe=False, other_income=0):
    """Return {service: (min, max)} in euro per year, net of VAT, before Auslagen."""
    profit = max(turnover - expenses, 0)
    receipts, outgoings = turnover * (1 + VAT), expenses * (1 + VAT)  # EÜR counts VAT as receipt/expense
    s = {}
    s["est"] = [f * full_fee("A", max(profit + other_income, 8000)) / 10 for f in (1, 6)]
    s["euer"] = [f * full_fee("B", max(receipts, outgoings, 17500)) / 10 for f in (5, 30)]
    s["ust_je"] = [f * full_fee("A", max(0.1 * turnover, 8000)) / 10 for f in (1, 8)]
    if gewerbe:
        s["gewst"] = [f * full_fee("A", max(profit, 8000)) / 10 for f in (1, 6)]
    s["books"] = [12 * f * full_fee("C", max(receipts, outgoings, 15000)) / 10 for f in (2, 12)]  # §33(1), UStVA included (§33(8))
    return s

def tiers(turnover, expenses, gewerbe=False):
    s = services(turnover, expenses, gewerbe)
    annual = [sum(v[i] for k, v in s.items() if k != "books") for i in (0, 1)]
    full = [annual[i] + s["books"][i] for i in (0, 1)]
    mid = lambda r: (r[0] + r[1]) / 2
    return {"annual_only": annual + [mid(annual)], "full_service": full + [mid(full)]}

if __name__ == "__main__":
    for u, e, g in [(60000, 24000, False), (35000, 12000, False), (75000, 30000, True), (150000, 75000, True)]:
        t = tiers(u, e, g)
        print(u, e, g, {k: [round(x) for x in v] for k, v in t.items()}, "per month:", {k: round(v[0]/12,1) for k,v in t.items()})
