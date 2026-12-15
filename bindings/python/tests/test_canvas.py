import html
import json
import re

import pytest

from finterion_charts import ChartCanvas, ChartSpec, Indicator, Theme, decode_spec, encode_spec


def chart():
    return (
        ChartSpec()
        .with_bars(time=[1, 2], open=[1, 1], high=[2, 2], low=[0, 0], close=[1, 1])
        .add_panel(Indicator.panel(id="z", weight=1, values=[-2, 1]))
    )


def embedded_spec(document):
    payload = re.search(r"window\.__FINTERION_SPEC__ = JSON\.parse\((.*?)\);</script>", document)
    return json.loads(json.loads(payload[1]))


@pytest.mark.parametrize("layout", ["single", "grid"])
@pytest.mark.parametrize("selector", ["dropdown", "tabs", "multiselect", "checkboxes"])
def test_canvas_contract(layout, selector):
    first, second = chart(), chart()
    canvas = ChartCanvas(
        "Symbols", {"BTC/EUR": first, "ETH/EUR": second},
        layout=layout, selector={"type": selector, "label": "Symbol"},
        selected=["ETH/EUR"], chart_height=600,
    )
    spec = canvas.to_dict()
    assert spec["kind"] == "canvas"
    assert spec["charts"]["BTC/EUR"] == first.to_dict()
    assert spec["selected"] == ["ETH/EUR"]
    assert spec["chartHeight"] == 600
    assert decode_spec(encode_spec(spec)) == spec


@pytest.mark.parametrize("theme", [*Theme, "tradingview-light"])
def test_canvas_theme_override_roundtrips_and_preserves_chart_themes(theme):
    child = chart()
    before = child.to_dict()
    canvas = ChartCanvas("Strategies", {"First": child}, theme=theme)
    spec = canvas.to_dict()
    assert spec["theme"] == str(theme)
    assert spec["charts"]["First"] == before
    assert decode_spec(encode_spec(spec)) == spec
    assert "theme" not in ChartCanvas("Inherited", {"First": child}).to_dict()


@pytest.mark.parametrize("kwargs", [
    {"title": ""}, {"charts": {}}, {"charts": {"": chart()}},
    {"charts": {"x": 1}}, {"layout": "rows"}, {"columns": 0},
    {"columns": True}, {"chart_height": -1}, {"layout_toggle": 1},
    {"selector": {"type": "bad"}}, {"selector": {"type": "tabs", "extra": "bad"}},
    {"selected": ["missing"]}, {"selected": ["BTC", "BTC"]},
    {"theme": "unknown"}, {"theme": True}, {"theme": {}},
])
def test_invalid_canvas(kwargs):
    with pytest.raises((ValueError, TypeError)):
        ChartCanvas(**({"title": "Charts", "charts": {"BTC": chart()}} | kwargs))


def test_inline_canvas_uses_one_self_contained_iframe():
    canvas = ChartCanvas('Symbols </script><script>alert("x")</script>', {"BTC": chart(), "ETH": chart()})
    output = canvas.display_in_jupyter(height=800)._repr_html_()
    assert output.count("<iframe ") == 1
    srcdoc = html.unescape(re.search(r'srcdoc="([^"]+)"', output)[1])
    assert embedded_spec(srcdoc) == canvas.to_dict()
    assert "</script><script>alert" not in srcdoc
    assert "height:800px" in output
    assert json.loads(json.dumps(canvas.to_dict()))["charts"]["ETH"] == chart().to_dict()


def test_mutated_chart_is_revalidated_before_display():
    canvas = ChartCanvas("Symbols", {"BTC": chart()})
    canvas.columns = -1
    with pytest.raises(ValueError, match="columns"):
        canvas.display_in_jupyter()


def test_url_mode_encodes_the_whole_canvas():
    canvas = ChartCanvas("Symbols", {"BTC": chart(), "ETH": chart()})
    iframe = canvas.display_in_jupyter(mode="url", base="https://example.test/embed")
    assert decode_spec(iframe.src.split("#spec=", 1)[1]) == canvas.to_dict()
    assert 'allow="fullscreen"' in iframe._repr_html_()
    assert "allowfullscreen" in iframe._repr_html_()


def test_display_helpers_accept_canvas_objects():
    from finterion_charts.display import display_inline, display_spec

    canvas = ChartCanvas("Symbols", {"BTC": chart()})
    assert embedded_spec(html.unescape(display_inline(canvas)._repr_html_())) == canvas.to_dict()
    iframe = display_spec(canvas, base="https://example.test/embed")
    assert decode_spec(iframe.src.split("#spec=", 1)[1]) == canvas.to_dict()


@pytest.mark.parametrize("spec", [chart(), ChartCanvas('Symbols </script>', {"__proto__": chart()})])
def test_save_and_open_offline_html(spec, tmp_path, monkeypatch):
    from finterion_charts import display

    monkeypatch.delenv("WSL_DISTRO_NAME", raising=False)
    monkeypatch.setattr(display.platform, "release", lambda: "6.8.0-generic")
    calls = []

    def launch(url):
        calls.append(url)
        return True

    monkeypatch.setattr(display.webbrowser, "open_new_tab", launch)
    monkeypatch.setattr(display, "mkdtemp", lambda **kwargs: str(tmp_path))

    target = tmp_path / "saved chart.html"
    assert spec.save(target) == target
    assert not calls
    document = target.read_text(encoding="utf-8")
    assert embedded_spec(document) == spec.to_dict()
    assert '<script type="module">' in document
    assert not re.search(r"<script\b[^>]*\bsrc=", document)

    temporary = spec.open()
    assert temporary.read_text(encoding="utf-8") == document
    assert calls == [temporary.as_uri()]


def test_open_reports_missing_browser(tmp_path, monkeypatch):
    from finterion_charts import display

    monkeypatch.delenv("WSL_DISTRO_NAME", raising=False)
    monkeypatch.setattr(display.platform, "release", lambda: "6.8.0-generic")
    monkeypatch.setattr(display, "mkdtemp", lambda **kwargs: str(tmp_path))
    monkeypatch.setattr(display.webbrowser, "open_new_tab", lambda url: False)

    with pytest.raises(RuntimeError, match="No browser could be launched"):
        chart().open()
    assert (tmp_path / "chart.html").is_file()


def test_open_uses_windows_browser_from_wsl_without_windows_path(tmp_path, monkeypatch):
    from finterion_charts import display

    profile = tmp_path / "chart preview"
    profile.mkdir()
    windows_path = r"\\wsl.localhost\Ubuntu\tmp\chart preview\chart.html"
    launcher = "/mnt/c/Windows/System32/rundll32.exe"
    calls = []

    def convert(args, *, text):
        assert text
        if args == ["wslpath", "-u", r"C:\Windows\System32\rundll32.exe"]:
            return launcher + "\n"
        assert args == ["wslpath", "-w", str(profile / "chart.html")]
        return windows_path + "\n"

    def launch(args, *, check):
        assert check
        calls.append(args)

    monkeypatch.delenv("WSL_DISTRO_NAME", raising=False)
    monkeypatch.setenv("BROWSER", "gio")
    monkeypatch.setattr(display.platform, "release", lambda: "6.6.87.2-microsoft-standard-WSL2")
    monkeypatch.setattr(display, "mkdtemp", lambda **kwargs: str(profile))
    monkeypatch.setattr(display, "which", lambda name: None)
    monkeypatch.setattr(display.subprocess, "check_output", convert)
    monkeypatch.setattr(display.subprocess, "run", launch)

    path = chart().open()
    assert embedded_spec(path.read_text(encoding="utf-8")) == chart().to_dict()
    assert calls == [[launcher, "url.dll,FileProtocolHandler", windows_path]]
