# Lucas Possamai’s portfolio

The site is static HTML, CSS and JavaScript. GitHub Pages serves the same files you run locally. No package installation, API keys or build step are required.

## Preview locally

From the repository root, run the following with Make and Python 3 installed.

```sh
make serve
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). Refresh after editing. Stop the server with Ctrl+C. Use `make serve PORT=3000` to choose another port.

Without Make, run `python3 -m http.server 8080 --bind 127.0.0.1`. Use the HTTP address so the browser can load JavaScript modules.

## Check changes

Run `make check` with Node.js and Python 3. It checks JavaScript syntax, section navigation, internal links, accessible label references, local files and SVG parsing. It works offline and does not require a running server.

For a quick browser check, switch themes and reload, try the navigation at a phone width, and open **View architecture**. Tab through the components or use the picker on a phone. Escape closes the diagram.

The fonts and artwork are local. Writing fetches up to six recent posts from dev.to and links to the profile if the request fails. Cloudflare and PostHog analytics only load on the production hostname.
