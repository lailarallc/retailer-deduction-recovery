"""A billback inside the trade allowance is never added to trade (platform ruling 20261223-2316).

No database: the query text is checked here. The platform's
tests/test_consumer_claims_filter.py runs the same filter on Postgres.
"""
import importlib.util
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = (ROOT / "scripts" / "20_export_json.py").read_text(encoding="utf-8")


def _export():
    spec = importlib.util.spec_from_file_location("export_json", ROOT / "scripts" / "20_export_json.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Con:
    """Answers each query by the table it reads."""

    def __init__(self, disputes):
        self.disputes, self.sent = disputes, []

    def cursor(self):
        return self

    def execute(self, sql, params=None):
        self.sent.append(sql)
        self.rows = []
        if sql.endswith("disp"):
            self.rows = self.disputes
        elif sql.endswith(") d"):
            self.rows = [{"deduction_id": "D1", "partner_id": "P", "order_id": None, "deduction_type": "short_ship",
                          "deduction_amount": 10, "deduction_date": "2025-01-01", "remittance_id": "R", "channel_type": "retailer"}]
        return self

    def fetchall(self):
        return self.rows


DISPUTE = {"deduction_id": "D1", "dispute_id": "X", "filed_date": None, "outcome": "won", "recovered_amount": 4,
           "closed_date": None, "labor_hours": 1}


def test_both_tables_are_read_only_through_the_filter():
    body = SRC.split("def build_summary", 1)[1]
    assert not re.search(r"(FROM|JOIN) int_all_(deductions|disputes)", body)
    mod = _export()
    assert "(to_jsonb(a) ->> 'inside_trade_allowance') IS DISTINCT FROM 'true'" in mod.DEDUCTIONS
    assert mod.DEDUCTIONS in mod.DISPUTES


def test_disputed_amount_is_exported_only_where_the_database_has_it():
    mod = _export()
    today = mod.build_deductions(Con([DISPUTE]))[0]["dispute"]
    assert "disputed_amount" not in today  # today's file does not change
    after = mod.build_deductions(Con([{**DISPUTE, "disputed_amount": 5}]))[0]["dispute"]
    assert after["disputed_amount"] == 5
