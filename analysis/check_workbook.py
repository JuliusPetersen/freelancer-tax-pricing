"""Recalculates the workbook with the `formulas` package and compares it with the JavaScript model's values.
Usage: python analysis/check_workbook.py   (needs: pip install formulas openpyxl)
"""
import formulas, pathlib
xl = formulas.ExcelModel().loads(str(pathlib.Path(__file__).parent.parent / "public/freelancer-tax-pricing-model.xlsx")).finish()
sol = xl.calculate()
def get(sheet, cell):
    return next(v.value[0][0] for k, v in sol.items() if k.upper().endswith(f"{sheet.upper()}'!{cell}") or k.upper().endswith(f"]{sheet.upper()}!{cell}"))
# Expected values from public/model.js (test/model.test.js and segmentFloors(0.35)) for the default inputs.
expected = {("TIERS", "B2"): 332.9, ("TIERS", "C2"): 712.1, ("TIERS", "C4"): 4375.4,
            ("SEGMENTS", "K2"): 48.158, ("SEGMENTS", "K3"): 68.125, ("SEGMENTS", "K4"): 108.808, ("SEGMENTS", "K5"): 158.658,
            ("TAXFIX P&L", "B6"): 109*12*0.98-900-60}
bad = [(k, get(*k), v) for k, v in expected.items() if abs(get(*k) - v) > 0.01]
print("workbook matches the JS model" if not bad else f"MISMATCH: {bad}")
raise SystemExit(1 if bad else 0)
