"""Independent workbook checks. Run with python tests/check_excel.py (Node and openpyxl)."""
from datetime import datetime
from io import BytesIO
from pathlib import Path
import subprocess
from zipfile import ZipFile

from openpyxl import load_workbook


def build(template="", lang="fr"):
    code = """
      import {excel} from './dist/excel.mjs'
      const report = {
        lang:process.argv[2], title:'Test', created:'2026-03-01T10:32:45Z',
        sections:[{heading:'Transcript',body:'word '.repeat(13000)+'END'}],
        table:{name:'Example',headers:['ID','Total','Notes'],rows:[['003',0.25,'=1+1']]},
        actions:[{task:'Check',owner:'Team',due:'2026-03-02',status:'En cours'}],
        sources:['File.csv']
      }
      const blob = await excel(report,{template:process.argv[1]})
      process.stdout.write(new Uint8Array(await blob.arrayBuffer()))
    """
    binary = subprocess.check_output(
        ["node", "--input-type=module", "-e", code, template, lang],
        cwd=Path(__file__).resolve().parents[1],
    )
    stream = BytesIO(binary)
    with ZipFile(stream) as book:
        assert book.testzip() is None
    workbook = load_workbook(stream)
    for sheet in workbook:
        assert sheet["A1"].hyperlink.target == f"https://trace.nurturingravioli64.chatgpt.site/?lang={lang}"
        assert len(sheet._images) == 1
        assert sheet.freeze_panes in ("A4", "A6")
    return workbook


if __name__ == "__main__":
    report = build()
    assert report.sheetnames == ["Synthèse", "Données", "Actions", "Sources"]
    assert "".join(c.value for c in report["Synthèse"]["A"][4:]) == "word " * 13000 + "END"
    data = report["Données"]
    assert data["A6"].value == "003"
    assert data["B6"].value == 0.25
    assert data["C6"].value == "=1+1" and data["C6"].data_type == "s"
    assert data.auto_filter.ref == "A5:C6"
    assert report["Actions"]["C6"].value == datetime(2026, 3, 2)
    assert report["Actions"]["E6"].data_type == "f"
    assert report["Sources"]["B7"].value == "File.csv"
    for template in ("schedule", "budget", "recruitment", "kpi", "actions", "custom"):
        sheet = build(template, "en").active
        assert sheet.max_row == 35
        assert sheet.auto_filter.ref.startswith("A5:")
        assert sheet["B4"].data_type == "f"
        assert sheet["A6"].value is None
    print("Excel report and all six templates validated.")

