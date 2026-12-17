# shengchaochen82.github.io

Source of [Shengchao Chen's academic homepage and blog](https://shengchaochen82.github.io/), built with Jekyll and published by GitHub Pages on every push to `main`.

## Where things live

| What | File |
| --- | --- |
| Name, affiliation, profiles, SEO text | `_config.yml` |
| Biography, research interests, honors | `_includes/classic_biography.html`, `_includes/classic_research_interest.html`, `_includes/classic_honors.html` |
| Publications | `_data/publications.yml` |
| Academic services | `_data/services.yml` |
| "Latest Update" line under the header (leave `text` empty to hide it) | `_data/latest_update.yml` |
| Homepage layout and style | `_layouts/classic.html`, `assets/css/classic.css` |
| Blog layout and style | `_layouts/blog.html`, `assets/css/blog.css` |
| Blog posts | `_posts/` |
| Post cover art (inline SVG that follows light and dark mode) | `_includes/covers/` |
| Link-preview cards (1200 × 630) | `assets/img/share/` |
| Browser and home-screen icons | `favicon.ico`, `assets/img/favicon.svg`, `apple-touch-icon.png` |

## Writing a post

Create `_posts/YYYY-MM-DD-slug.md`. It is published at `/blog/slug/`.

```yaml
---
title: "Post title"
description: "One or two sentences for the blog index, search results and link previews."
tags: [agents, reflections]
cover: slug.svg                      # file in _includes/covers/
image: /assets/img/share/slug.png    # 1200 × 630 link-preview card
---
```

Figures with a source credit use `_includes/figure.html`; the comment at the top of that file shows the parameters.

## Generated files

The `jekyll-feed` and `jekyll-sitemap` plugins, both built into GitHub Pages, generate `/feed.xml` (the blog's Atom feed), `/sitemap.xml` and `/robots.txt`.

## Local preview

```sh
bundle install
bundle exec jekyll serve
```

## Credits

The site started from the [Minimal Light](https://github.com/yaoyao-liu/minimal-light) theme by Yaoyao Liu and has since been redesigned.
