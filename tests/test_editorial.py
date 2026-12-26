"""Offline checks for generated editorial pages. Run with python3 -m unittest discover -s tests -p test_editorial.py."""
import importlib.util
import pathlib
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('build_pages', ROOT / 'tools/build-pages.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class EditorialBuildTest(unittest.TestCase):
    def test_published_only_safe_html_and_sitemap(self):
        posts = [
            dict(slug='mobile-guide', title='راهنمای موبایل', body='## نکات\n<script>alert(1)</script>',
                 seo_title='عنوان سئو', seo_description='توضیح راهنما', status='published',
                 published_at='2026-01-02T10:00:00Z', updated_at='2026-02-03T10:00:00Z'),
            dict(slug='secret', title='Draft', body='private', status='draft'),
            dict(slug='../escape', title='Bad', body='bad', status='published'),
        ]
        cat = dict(categories=[], authors=[], collections=[], wallpapers=[], _blog=posts)
        with tempfile.TemporaryDirectory() as out:
            builder.build(cat, out, 'https://wallzz.ir')
            base = pathlib.Path(out)
            article = (base / 'blog/mobile-guide/index.html').read_text()
            self.assertIn('&lt;script&gt;alert(1)&lt;/script&gt;', article)
            self.assertIn('<h2>نکات</h2>', article)
            self.assertIn('BlogPosting', article)
            self.assertIn('content="article"', article)
            self.assertIn('https://wallzz.ir/blog/mobile-guide/', article)
            self.assertFalse((base / 'blog/secret').exists())
            self.assertFalse((base / 'escape').exists())
            sitemap = (base / 'sitemap.xml').read_text()
            ET.fromstring(sitemap)
            self.assertIn('/blog/mobile-guide/', sitemap)
            self.assertIn('2026-02-03', sitemap)
            self.assertNotIn('/blog/secret/', sitemap)

    def test_related_links_only_use_published_catalog_ids(self):
        cat = dict(categories=[dict(slug='nature', name='طبیعت')], authors=[], collections=[],
                   wallpapers=[dict(id='forest-1', title='جنگل مه‌آلود', category='nature', media={'main':'forest.jpg'}),
                               dict(id='car-1', title='ماشین مسابقه', media={'main':'car.jpg'})],
                   _blog=[dict(slug='forest-guide', title='جنگل مه آلود', body='متن راهنما', status='published',
                               published_at='2026-01-01', updated_at='2026-01-02'),
                          dict(slug='secret', title='پیش‌نویس', status='draft')])
        with tempfile.TemporaryDirectory() as out:
            builder.build(cat, out, 'https://wallzz.ir')
            base = pathlib.Path(out)
            article = (base / 'blog/forest-guide/index.html').read_text()
            wall = (base / 'w/forest-1/index.html').read_text()
            self.assertIn('href="/w/forest-1/"', article)
            self.assertNotIn('href="/w/car-1/"', article)
            self.assertIn('href="/blog/forest-guide/"', wall)
            self.assertFalse((base / 'blog/secret').exists())

    def test_blog_index_is_paginated(self):
        posts = [dict(slug='post-%d' % i, title='عنوان %d' % i, body='متن', status='published',
                      published_at='2026-01-01', updated_at='2026-01-02') for i in range(50)]
        with tempfile.TemporaryDirectory() as out:
            builder.build(dict(categories=[], authors=[], collections=[], wallpapers=[], _blog=posts), out, 'https://wallzz.ir')
            base = pathlib.Path(out)
            self.assertTrue((base / 'blog/page/2/index.html').exists())
            self.assertIn('/blog/page/2/', (base / 'sitemap.xml').read_text())

    def test_empty_blog_noindex(self):
        with tempfile.TemporaryDirectory() as out:
            builder.build(dict(categories=[], authors=[], collections=[], wallpapers=[]), out, 'https://wallzz.ir')
            page = (pathlib.Path(out) / 'blog/index.html').read_text()
            self.assertIn('noindex,follow', page)
            self.assertNotIn('/blog/', (pathlib.Path(out) / 'sitemap.xml').read_text())


if __name__ == '__main__':
    unittest.main()
