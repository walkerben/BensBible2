# Deploy Ben's Bible Web

The web app is a static site. Build it from `web/`:

```bash
npm install
npm run build
```

`npm run build` copies `assets/bibles/kjv/` into `web/public/bibles/kjv/` and writes a self-contained `web/dist/`.

## Base path

Set `VITE_BASE_PATH` when the app is not hosted at the domain root.

```bash
VITE_BASE_PATH=/BensBible2/ npm run build
```

The default is `/`. All scripture fetches, the manifest, and the service worker resolve from `import.meta.env.BASE_URL`. Routing uses hash URLs such as `#/read/John/3`, so a static host does not need rewrite rules.

## Host settings

| Host | Build command | Output | Notes |
|---|---|---|---|
| Cloudflare Pages | `npm run build` | `web/dist` | Root directory `web`. Leave SPA fallback off; hash routes do not need it. |
| Vercel | `npm run build` | `web/dist` | Framework preset Other. Root `web`. |
| Netlify | `npm run build` | `web/dist` | Base directory `web`. No redirect rules required. |
| GitHub Pages | `VITE_BASE_PATH=/BensBible2/ npm run build` | `web/dist` | Publish `web/dist` without deleting the existing `privacy-policy.html` and `support.html`. Keep those two files at the Pages root, or copy them into `web/dist` after the build. |
| S3 / CloudFront | `npm run build` | `web/dist` | Upload the contents of `dist`. Default root object `index.html`. |
| Grok Build | `npm run build` | `web/dist` | Serve `web/dist` as a static app. |

## Local preview

```bash
npm run build
npm run preview
```
