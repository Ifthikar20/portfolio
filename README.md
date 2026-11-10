# ifthikarali.dev

Portfolio of Ifthikar Ali. A static site built with [Astro](https://astro.build): four pages, no backend.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # writes the site to dist/
```

Needs Node 22.23.4 or newer (`.nvmrc` pins 24).

## Changing what the site says

| To change | Edit |
| --- | --- |
| Name, links, the title block beside the opening statement | `src/data/site.ts` |
| Experience, education, certifications, focus, writing | `src/data/site.ts` |
| Projects, their write-ups, and the order of tiles | `src/data/projects.ts` |
| Colours, type, spacing | the tokens at the top of `src/styles/global.css` |

Two things in `src/data/site.ts` are marked `TODO`: the Bank of America dates and a line about the work,
and the founding year of the two products. LinkedIn does not show these to signed-out visitors, so they
were left for you to fill in.

## Adding app screenshots

Drop image files into a folder and they become tiles. No code change needed.

| Folder | Appears in |
| --- | --- |
| `src/assets/tutornote/app/` | the Tutornote grid, after the wordmark |
| `src/assets/cansee/` | the Cansee grid, before the code-drawn tiles |

Files are shown in name order (`01-…`, `02-…`). The caption comes from the file name, unless you add an
entry for it in `CAPTIONS` in `src/data/projects.ts`. Videos go in `public/media/<project>/` and need an
entry in `src/data/projects.ts` (copy an existing `kind: 'video'` tile).

## How the pieces fit

- `src/pages/` — the pages: work (home), information, contact, 404.
- `src/components/` — header, footer, a project section, a tile, the viewer, and the two companions
  (Bit, the pixel walker, and the tag that trails the cursor).
- `src/scripts/` — the behaviour, one file per feature: `reveal`, `projects` (grid density, write-ups),
  `media` (video tiles), `live` (the code-drawn Cansee tiles), `lightbox`, `clock`, `cursor`, `bit`, `certs`.
- Everything respects `prefers-reduced-motion`, and the content is readable with JavaScript turned off.

## Deploying: AWS Amplify Hosting, domain on Cloudflare

The repo already contains `amplify.yml` (build settings) and `customHttp.yml` (cache and security headers).

1. **Push this folder to GitHub** (a private repo is fine).
2. **Create the app.** AWS console → Amplify → *Create new app* → GitHub → pick the repo and the `main`
   branch. Amplify reads `amplify.yml`; accept the detected settings and deploy. You get a URL like
   `https://main.d1234abcd.amplifyapp.com`.
3. **Add the domain.** In the app: *Hosting → Custom domains → Add domain* → `ifthikarali.dev` →
   *Manual configuration* (the domain is not in Route 53). Keep both `ifthikarali.dev` and `www`, and tick
   the redirect from `www` to the root. Amplify then shows the DNS records it needs:
   - one CNAME that proves you own the domain, for the TLS certificate
     (name like `_3f2a….ifthikarali.dev`, value ending in `acm-validations.aws`);
   - one record for `www` and one for the root, both pointing at a `….cloudfront.net` address.
4. **Create those records in Cloudflare.** Cloudflare dashboard → `ifthikarali.dev` → *DNS → Records*:
   - delete any existing `A`, `AAAA` or `CNAME` records for `@` and `www` (a parking page, for example);
   - add the certificate CNAME exactly as shown;
   - add `CNAME  www  →  <the cloudfront.net address>`;
   - add `CNAME  @    →  <the cloudfront.net address>` (Cloudflare allows a CNAME at the root and flattens it).

   Set **Proxy status to "DNS only"** (grey cloud) on all three. Amplify already serves the site from
   CloudFront with its own certificate; putting Cloudflare's proxy in front can break certificate issuance
   and renewal.
5. **Wait.** The domain row in Amplify moves through *Pending verification* to *Available*, usually within
   30 minutes. `.dev` domains are HTTPS-only, which the Amplify certificate covers.
6. **Use the site's own 404 page.** *Hosting → Rewrites and redirects → Add rule*: source `/<*>`,
   target `/404.html`, type `404 (Rewrite)`.

After that, every push to `main` rebuilds and publishes the site.
