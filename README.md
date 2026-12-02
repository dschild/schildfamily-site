# The Schild Family Archive

A free, static family history website for the Schild family.

Plain HTML/CSS, no build step, no frameworks. Hosted for free on GitHub Pages.

The homepage introduces the archive and features selected stories. The surname
research lives at /the-schild-name/; /#the-name remains a stable link to its
homepage introduction. The /history/ pages contain stories, profiles,
places, a timeline, and a research archive.

## Structure

- `index.html` — Home
- `style.css` — shared styles
- `app.js` — small progressive-enhancement script (mobile nav, scroll-reveal)
- `assets/shield.svg` — the Schild shield motif used across the site
- `assets/origins-map.svg` — custom infographic for the surname distribution section

## About the shield motif

The shield design (azure field, red horizontal band, three small silver escutcheons) is inspired by a heraldic blazon historically associated with the Schild / Schildt name. It is decorative and has **not** been verified as a grant of arms belonging to this specific family line. See the note on the Home page.

## Editing

Edit the HTML and shared history data in a local checkout. For root-relative
links, run `python3 -m http.server 8765` from the repository root and open
`http://localhost:8765/`. For social metadata or structured-data updates run:

```sh
python3 scripts/inject_social_meta.py
python3 scripts/inject_schema_org.py
```

The schema script uses Node to read the shared history data. Both metadata
scripts can be rerun from any working directory. Do not add portraits until the
archive has verified the rights to use them.

To take down Christmas decorations, remove the `seasonal-christmas.css`
link and the `hero--christmas` class from the homepage and remove the lights,
banner, motion input and label, and snow element immediately before
`.hero-inner`. Keep the permanent crest, headline, archive links, and story cards.
