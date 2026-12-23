import tempfile
import unittest
from pathlib import Path

from tools.site_links import check


class PublishedLinks(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.site = Path(folder.name) / "docs"
        self.site.mkdir()
        self.index = self.site / "index.html"

    def test_checkout_files_cannot_mask_missing_published_assets(self):
        sibling = self.site.parent / "pkgdown" / "assets"
        sibling.mkdir(parents=True)
        (sibling / "walkthrough.html").touch()
        for href in ("../pkgdown/assets/walkthrough.html", "%2e%2e/pkgdown/assets/",
                     "/pkgdown/assets/", "file:///tmp/example.html"):
            with self.subTest(href=href):
                self.index.write_text(f'<a href="{href}">Video</a>')
                with self.assertRaisesRegex(ValueError, "outside the published site"):
                    check(self.site)

    def test_nested_pages_and_public_links(self):
        gallery = self.site / "gallery"
        gallery.mkdir()
        (gallery / "index.html").write_text(
            '<a href="../index.html#hello">Home</a><p id="a-b">Apps</p>'
        )
        self.index.write_text(
            '<a id="hello" href="gallery/?app=maps#a%2Db">Gallery</a>'
            '<a href="/shinyglass/gallery/index.html">Apps</a>'
            '<a href="https://ericrayanderson.github.io/shinyglass/gallery/">Public</a>'
            '<a href="https://example.com">Outside</a>'
        )
        self.assertEqual(check(self.site), (2, 4))

    def test_reports_all_broken_targets(self):
        self.index.write_text(
            '<video poster="missing.png"></video><a id="x" href="#gone">Go</a>'
            '<b id="x">Duplicate</b>'
        )
        with self.assertRaises(ValueError) as report:
            check(self.site)
        for reason in ("missing file", "missing fragment", "2 elements with id 'x'"):
            self.assertIn(reason, str(report.exception))

    def test_only_the_separately_published_quality_page_can_be_absent(self):
        self.index.write_text('<a href="quality/index.html">Results</a>')
        self.assertEqual(check(self.site), (1, 0))
        self.index.write_text('<a href="quality/typo.html">Results</a>')
        with self.assertRaisesRegex(ValueError, "missing file"):
            check(self.site)
        (self.site / "quality").mkdir()
        self.index.write_text('<a href="quality/">Results</a>')
        with self.assertRaisesRegex(ValueError, "missing file"):
            check(self.site)
        (self.site / "quality" / "index.html").touch()
        self.assertEqual(check(self.site), (2, 1))
