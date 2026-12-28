#!/usr/bin/env python3
"""Writes the downloadable tracker for /guides/linkedin-outreach-tracker.

Everything in the workbook comes from apps/web/src/lib/outreach-tracker.json,
which the guide prints from too. Run this after editing that file:

    python3 scripts/make-outreach-tracker.py      (needs openpyxl)

apps/web/test/outreach-tracker.test.ts fails when the two have drifted apart.
"""
import json
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

WEB = Path(__file__).resolve().parent.parent / "apps/web"
T = json.loads((WEB / "src/lib/outreach-tracker.json").read_text())
ROWS = 1500
WEEKS = 26
HEAD = PatternFill("solid", fgColor="1F2A44")
MADE = PatternFill("solid", fgColor="EEF1F7")


def header(ws, names, widths):
    ws.append(names)
    for i, width in enumerate(widths, 1):
        cell = ws.cell(1, i)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = HEAD
        cell.alignment = Alignment(vertical="center")
        ws.column_dimensions[get_column_letter(i)].width = width
    ws.freeze_panes = "B2"


book = Workbook()
book.properties.creator = "Nora"
book.properties.title = "LinkedIn outreach tracker"
people = book.active
people.title = "People"
header(people, [c[0] for c in T["columns"]], [18, 20, 32, 34, 16, 12, 12, 12, 12, 12, 12, 13, 12, 12, 17, 12])
for r in range(2, ROWS + 2):
    row = T["example"][r - 2]["cells"] if r - 2 < len(T["example"]) else []
    for i, value in enumerate(row, 1):
        if value:
            is_date = i in (6, 7, 8, 9, 10, 11, 13, 14)
            people.cell(r, i, date.fromisoformat(value) if is_date else value)
    people.cell(r, 15, T["next"].replace("{r}", str(r))).fill = MADE
    people.cell(r, 16, T["due"].replace("{r}", str(r))).fill = MADE
    for i in (6, 7, 8, 9, 10, 11, 13, 14, 16):
        people.cell(r, i).number_format = "yyyy-mm-dd"
last = ROWS + 1
pick = DataValidation(type="list", formula1='"' + ",".join(T["outcomes"]) + '"', allow_blank=True)
pick.add(f"L2:L{last}")
people.add_data_validation(pick)
people.conditional_formatting.add(
    f"C2:C{last}", FormulaRule(formula=[T["duplicate"][1:]], fill=PatternFill("solid", bgColor="F6C7C3")))
people.conditional_formatting.add(
    f"A2:P{last}", FormulaRule(formula=[T["overdue"][1:]], fill=PatternFill("solid", bgColor="FDE7B8")))
people.auto_filter.ref = f"A1:P{last}"

weekly = book.create_sheet("Weekly")
header(weekly, [c[0] for c in T["weekly"]], [15, 10, 10, 10, 10, 16, 12])
for r in range(2, WEEKS + 2):
    for i, (_, formula) in enumerate(T["weekly"], 1):
        value = formula.replace("{r}", str(r)).replace("{p}", str(r - 1))
        weekly.cell(r, i, date.fromisoformat(T["firstWeek"]) if (r, i) == (2, 1) else value)
    weekly.cell(r, 1).number_format = "yyyy-mm-dd"
    weekly.cell(r, 6).number_format = "0%"
    weekly.cell(r, 7).number_format = "0%"

out = WEB / "public" / T["file"].lstrip("/")
out.parent.mkdir(parents=True, exist_ok=True)
book.save(out)
print(out, out.stat().st_size, "bytes")
