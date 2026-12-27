"""Check the public HTML policies without external dependencies or network access."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
COMMON = {
    "default-src": "'none'",
    "base-uri": "'none'",
    "form-action": "'none'",
    "object-src": "'none'",
    "frame-src": "'none'",
    "worker-src": "'none'",
    "style-src": "'self'",
    "style-src-attr": "'none'",
    "img-src": "'self'",
    "font-src": "'self'",
    "require-trusted-types-for": "'script'",
    "trusted-types": "'none'",
}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.home = path == ROOT / "index.html"
        self.policy = None
        self.referrer = None

    def check(self, valid, message):
        if not valid:
            raise ValueError(f"{self.path.relative_to(ROOT)}:{self.getpos()[0]} {message}")

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("http-equiv", "").lower() == "content-security-policy":
            self.check(self.policy is None, "duplicate policy")
            self.policy = {}
            for rule in a["content"].split(";"):
                if rule.strip():
                    name, value = rule.strip().split(None, 1)
                    self.check(name not in self.policy, "duplicate directive")
                    self.policy[name] = value
        if tag == "meta" and a.get("name") == "referrer":
            self.referrer = a["content"]
        if tag in ("link", "script", "body"):
            self.check(self.policy, "policy must precede page resources")
        self.check(tag not in ("base", "object", "embed", "form", "iframe", "style"), tag)
        self.check(not any(k.startswith("on") or k == "style" for k in a), "inline attribute")
        if tag == "script" and a.get("type") != "application/ld+json":
            self.check(self.home and a.get("src"), "unexpected executable script")
        for key in ("src", "href"):
            if key not in a:
                continue
            url = urlsplit(a[key])
            if tag == "a" or (tag == "link" and a.get("rel") == "canonical"):
                self.check(url.scheme in ("https", "mailto") or not (url.scheme or url.netloc),
                           "unexpected link scheme")
            else:
                self.check(not (url.scheme or url.netloc), "resource must be local")
                base = ROOT if url.path.startswith("/") else self.path.parent
                resource = (base / url.path.lstrip("/")).resolve()
                self.check(ROOT in resource.parents and resource.is_file(), "invalid asset path")

    def verify(self):
        self.feed(self.path.read_text(encoding="utf-8"))
        self.close()
        expected = dict(COMMON)
        if self.home:
            expected.update({"script-src": "'self'", "script-src-attr": "'none'", "connect-src": "'self'"})
        else:
            expected["script-src"] = "'none'"
        self.check(self.policy == expected, "unexpected content security policy")
        self.check(self.referrer == "no-referrer", "unexpected referrer policy")


if __name__ == "__main__":
    pages = sorted(ROOT.rglob("*.html"))
    for path in pages:
        Page(path).verify()
    print(f"Security checks passed for {len(pages)} HTML files")
