"""Preview a trusted local app with python -m shinyglass."""

from argparse import ArgumentParser

from .preview import glass_preview


def main() -> None:
    parser = ArgumentParser(description="Run a trusted Shiny app with glass in memory.")
    parser.add_argument("path", nargs="?", default=".", help="App directory or app.py")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--launch-browser", action="store_true")
    args = parser.parse_args()
    glass_preview(args.path, port=args.port, launch_browser=args.launch_browser)


if __name__ == "__main__":
    main()
