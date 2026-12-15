import json
import re
from datetime import datetime
from html import unescape

import pytest

from finterion_charts import TableSpec


def test_dataframe_preserves_order_and_normalizes_pandas_values():
    pd = pytest.importorskip("pandas")
    frame = pd.DataFrame({
        "qty": pd.Series([2, None], dtype="Int64"),
        "done": pd.Series([False, None], dtype="boolean"),
        "time": pd.to_datetime(["2025-01-02", None], utc=True),
        "symbol": pd.Series(["BTC", None], dtype="string"),
    }, index=[0, 1])
    spec = TableSpec.from_dataframe(frame, title="Trade fills", branding=False, page_size=50).to_dict()
    assert spec["columns"] == ["qty", "done", "time", "symbol"]
    assert spec["rows"] == [[2, False, "2025-01-02T00:00:00+00:00", "BTC"], [None] * 4]
    assert spec["pageSize"] == 50
    assert spec["title"] == "Trade fills"
    assert spec["branding"] is False


def test_offline_table_injects_all_rows_as_data_without_pagination_by_default():
    pytest.importorskip("IPython")
    text = '<!--<script></script> & "BTC"'
    table = TableSpec(["label", "id", "time"], [(text, 2**53 + 1, datetime(2025, 1, 2))])
    html = unescape(table._repr_html_().split('srcdoc="', 1)[1].split('"', 1)[0])
    payload = re.search(r"window\.__FINTERION_SPEC__ = JSON\.parse\((.*?)\);</script>", html)
    assert payload is not None
    assert "<" not in payload[1]
    spec = json.loads(json.loads(payload[1]))
    assert spec["kind"] == "table"
    assert spec["branding"] is True
    assert spec["rows"] == [[text, str(2**53 + 1), "2025-01-02T00:00:00"]]
    assert "pageSize" not in spec


def test_rejects_mismatched_rows_and_invalid_page_size():
    with pytest.raises(ValueError, match="row 2 must have 1 cells"):
        TableSpec(["qty"], [(1,), (2, 3)])
    with pytest.raises(ValueError, match="page_size"):
        TableSpec(["qty"], [], page_size=True)


def test_annotation_is_independent_of_missing_cell_value():
    note = {"row": 0, "column": 0, "severity": "warning", "label": "Unavailable", "message": "No usable windows."}
    spec = TableSpec(["Sharpe"], [(None,)], annotations=[note]).to_dict()
    assert spec["rows"] == [[None]]
    assert spec["annotations"] == [note]
    with pytest.raises(ValueError, match="source cell"):
        TableSpec(["Sharpe"], [(None,)], annotations=[dict(note, row=1)])


def test_notebook_height_fits_short_tables_and_respects_overrides():
    pytest.importorskip("IPython")
    short = TableSpec(["qty"], [(1,), (2,), (3,), (4,)])
    assert "height:284px;" in short._repr_html_()
    long = TableSpec(["qty"], [(n,) for n in range(100)])
    assert "height:480px;" in long._repr_html_()
    paged = TableSpec(["qty"], [(n,) for n in range(100)], page_size=4)
    assert "height:284px;" in paged._repr_html_()
    assert "height:420px;" in short.display_in_jupyter(height=420)._repr_html_()
