# Nepolian Portfolio

[Arnav Mohaniraj Warale’s portfolio](https://arnavwarale.in/) features software and cybersecurity projects, community work in Pune and a 360° museum inspired by the Napoleonic era.

## Run locally

From the repository root, start a static web server.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [the portfolio](http://127.0.0.1:4173/) in your browser. Serving the files over HTTP lets the Web Audio API load the soundtracks. No build step or package installation is required.

## Explore

- Watch the golden lettering burn away, or click, scroll, or press Escape to skip.
- Move the pointer horizontally for parallax. Scroll through the chapters or use the menu.
- Enter the Honours Museum. Drag, swipe, or use the left and right arrow keys to turn. Select an exhibit to read its details. Select a certificate image to open it at full size. Use the circular gate or Escape to leave.
- Use the sound switch to mute or resume playback. Some browsers require a tap before audio starts.

## Project layout

| Path | Contents |
| --- | --- |
| `index.html` | Portfolio text, project links, chapter navigation, and museum exhibits |
| `projects/<slug>/index.html` | Static pages describing each project with links to its repository |
| `robots.txt` and `sitemap.xml` | Crawler instructions and the eight canonical URLs |
| `favicon.svg` and `assets/images/` | Site icon, touch icon, sharing cards and portfolio artwork |
| `styles/` | Main layout, responsive styling, and 3D museum |
| `scripts/main.js` | Chapter transitions, battlefield, clock, and shared audio controls |
| `scripts/intro.js` and `scripts/paper-burn.js` | Letter tracing, camera motion, fire, smoke, and ash |
| `scripts/museum.js` | Museum navigation, exhibit close-ups, and narration |
| `assets/audio/` | Opening track, writing and fire effects, and museum narration |
| `assets/fonts/` | Local WOFF2 fonts and their licenses |

The browser renders the animated sequences in real time with Canvas, JavaScript, and CSS. There are no standalone video files. The site respects the browser’s reduced-motion preference.

## Publishing

GitHub Pages serves the root of `main` at [arnavwarale.in](https://arnavwarale.in/). Keep `CNAME` in the repository. When adding a project, link to its page from Top Campaign, update the previous project’s next link and add the full URL to [the sitemap](https://arnavwarale.in/sitemap.xml). Each project has its own page title, description, canonical URL, structured data and 1200 × 630 sharing card.

## Security

Run `python3 _checks/security.py` to check the HTML policies and local asset paths. Each page declares its Content Security Policy before any resources load. Keep scripts, fonts, media and styles on this site. Only the homepage uses JavaScript. The JSON-LD blocks on the project pages contain search metadata.

Museum images live in `assets/images/honours/`. Each exhibit in `index.html` supplies its own image, title and close-up details. Test both the animated intro and the fallback with JavaScript disabled. Keep credentials outside the repository and the site directory. GitHub Pages serves public files.
