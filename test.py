from datetime import datetime, timezone

from finterion_charts import ChartSpec, Price


def main() -> None:
    timestamps = [
        int(datetime(2023, 3, day, tzinfo=timezone.utc).timestamp() * 1000)
        for day in (11, 12, 13)
    ]

    chart = (
        ChartSpec(theme="finterion-dark")
        .with_bars(
            time=timestamps,
            open=[18986, 19231, 20681],
            high=[19682, 20700, 22727],
            low=[18655, 19097, 20265],
            close=[19219, 20665, 22338],
        )
        .add_panel(Price(id="price", weight=1, type="line", title="BTC/USD"))
    )

    saved = chart.save("btc-line-chart.html")
    print(f"Saved chart to {saved.resolve()}")
    chart.open()


if __name__ == "__main__":
    main()