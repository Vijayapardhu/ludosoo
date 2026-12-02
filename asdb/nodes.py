import re
import sys

path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
for m in re.finditer(r"<node[^>]*>", xml):
    node = m.group(0)

    def attr(name):
        hit = re.search(name + r'="([^"]*)"', node)
        return hit.group(1) if hit else ""

    text = attr("text")
    desc = attr("content-desc")
    if text or desc:
        print(text, "|", desc, "|", attr("bounds"), "|", attr("clickable"))