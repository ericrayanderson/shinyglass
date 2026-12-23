"""Run an example through the installed public API."""
import sys

from shinyglass import glass_demo

app = glass_demo(sys.argv[1], plain=sys.argv[2] == "plain")
app.run(host="127.0.0.1", port=int(sys.argv[3]), launch_browser=False)
