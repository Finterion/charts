"""Offline interactive table specifications for Python and Jupyter."""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from datetime import date
from math import isinf, isnan
from typing import TYPE_CHECKING, Any

from .builder import Theme, ThemeName

if TYPE_CHECKING:
    from pandas import DataFrame

_MAX_SAFE_INTEGER = 2**53 - 1
_TableCell = str | int | float | bool | None


def _cell(value: object) -> _TableCell:
    if value is None or isinstance(value, (str, bool)):
        return value
    if isinstance(value, int):
        return value if abs(value) <= _MAX_SAFE_INTEGER else str(value)
    if isinstance(value, float):
        if isnan(value):
            return None
        if isinf(value):
            raise ValueError("infinite numbers are not supported")
        return value
    if isinstance(value, date):
        return value.isoformat()
    raise TypeError(f"unsupported cell type {type(value).__name__}")


class TableSpec:
    def __init__(
        self,
        columns: Sequence[str],
        rows: Iterable[Sequence[object]],
        *,
        title: str = "Data table",
        theme: ThemeName | Theme = Theme.tradingview_dark,
        branding: bool = True,
        page_size: int | None = None,
        annotations: Iterable[dict[str, Any]] = (),
    ) -> None:
        if isinstance(columns, str) or not columns or any(
            not isinstance(label, str) or not label.strip() for label in columns
        ):
            raise ValueError("columns must contain at least one non-empty string label")
        if not isinstance(title, str) or not title.strip():
            raise ValueError("title must be a non-empty string")
        if theme not in tuple(Theme):
            raise ValueError(f"unsupported table theme: {theme!r}")
        if not isinstance(branding, bool):
            raise TypeError("branding must be a boolean")
        if page_size is not None and (
            isinstance(page_size, bool)
            or not isinstance(page_size, int)
            or not 1 <= page_size <= _MAX_SAFE_INTEGER
        ):
            raise ValueError("page_size must be a positive safe integer")

        self._columns = list(columns)
        self._title = title
        self._theme = theme
        self._branding = branding
        self._page_size = page_size
        self._rows: list[list[_TableCell]] = []
        for index, row in enumerate(rows):
            if isinstance(row, (str, bytes)) or len(row) != len(self._columns):
                raise ValueError(f"row {index + 1} must have {len(self._columns)} cells")
            try:
                self._rows.append([_cell(value) for value in row])
            except (TypeError, ValueError) as exc:
                raise type(exc)(f"row {index + 1}: {exc}") from exc
        self._annotations: list[dict[str, Any]] = []
        seen: set[tuple[int, int]] = set()
        for note in annotations:
            if not isinstance(note, dict):
                raise TypeError("table annotation must be a dictionary")
            row, column = note.get("row"), note.get("column")
            if (
                type(row) is not int or not 0 <= row < len(self._rows)
                or type(column) is not int or not 0 <= column < len(self._columns)
            ):
                raise ValueError("table annotation must reference a valid zero-based source cell")
            if (
                note.get("severity") not in ("info", "warning", "error")
                or not all(isinstance(note.get(key), str) and note[key].strip() for key in ("label", "message"))
                or ("code" in note and not isinstance(note["code"], str))
            ):
                raise ValueError("table annotation requires severity, label and message")
            if (row, column) in seen:
                raise ValueError("table supports one annotation per cell")
            seen.add((row, column))
            self._annotations.append(dict(note))

    @classmethod
    def from_dataframe(
        cls,
        frame: DataFrame,
        *,
        title: str = "Data table",
        theme: ThemeName | Theme = Theme.tradingview_dark,
        branding: bool = True,
        page_size: int | None = None,
        annotations: Iterable[dict[str, Any]] = (),
    ) -> TableSpec:
        """Use DataFrame columns in order; call reset_index() to include the index."""
        import numpy as np
        from pandas import isna
        from pandas.api.types import is_scalar

        def scalar(value: object) -> object:
            if value is None or isinstance(value, (str, bool, int, float)):
                return value
            if is_scalar(value) and isna(value):
                return None
            if isinstance(value, np.generic):
                return value.item()
            return value

        return cls(
            [str(label) for label in frame.columns],
            (tuple(scalar(value) for value in row) for row in frame.itertuples(index=False, name=None)),
            title=title,
            theme=theme,
            branding=branding,
            page_size=page_size,
            annotations=annotations,
        )

    def to_dict(self) -> dict[str, Any]:
        result: dict[str, Any] = {
            "kind": "table",
            "title": self._title,
            "theme": str(self._theme),
            "branding": self._branding,
            "columns": self._columns,
            "rows": self._rows,
        }
        if self._page_size is not None:
            result["pageSize"] = self._page_size
        if self._annotations:
            result["annotations"] = self._annotations
        return result

    def display_in_jupyter(self, *, width: int | str = "100%", height: int | str | None = None) -> Any:
        from .display import display_inline

        if height is None:
            visible_rows = min(len(self._rows), self._page_size or len(self._rows))
            # Allow for the title, header, footer, and horizontal scrollbar.
            height = min(480, 140 + 36 * max(1, visible_rows))
        return display_inline(self, width=width, height=height)

    def _repr_html_(self) -> str:
        return self.display_in_jupyter()._repr_html_()
