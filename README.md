# Aqua Leads — website

Modern redesign of [aqualeadsinternational.com](https://aqualeadsinternational.com): a static site (HTML, CSS, vanilla JS) with no build step needed to run it.

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `ariums.html` | All arium types and aquarium collections |
| `collection.html?c=…` | Projects for one type (`scenarium`, `aquarium`, `paludarium`, `terrarium`, `vivarium`, `pond`, `landscape`, `marine`, `biotope`, `lowt`, `hight`, `zero`, `lowm`, `highm`) |
| `livestock.html`, `accessories.html`, `products.html`, `import-export.html` | Shop pages |
| `interior.html` | Interior projects |
| `education.html`, `conservation.html`, `article.html?id=…` | Articles |

## Live content

Projects, live stock, accessories, products, interior work and articles load in the browser from the existing Aqua Leads API (`https://aqualeads-project.onrender.com/api/...`), the same backend and admin panel the old site uses. Anything added in the admin panel appears here automatically. See `js/catalog.js`.

The API runs on a free Render plan that sleeps when idle, so the first visit can take up to a minute; the pages show a "waking up" message meanwhile.

## Editing the menu and footer

The shared menu and footer live in `tools/build_pages.py`. After changing them (or any inner page), run:

```
python tools/build_pages.py
```

This rewrites the inner pages and refreshes the menu and footer inside `index.html`. Bump `CSS_V` in that file when you change CSS or JS, so browsers fetch the new files.

## Media

- Photos load from `https://aqualeadsinternational.com/images/` and from Cloudinary.
- Background videos are in `videos/`: free clips from [Pexels](https://www.pexels.com/license/) (free for commercial use, no attribution required). `js/main.js` picks 720p on phones, 1080p on laptops and 4K on large screens with a fast connection, and skips video for data-saver and reduced-motion users.

## Run locally

```
python -m http.server 5510
```

Then open http://localhost:5510.
