# bg.kodez.dev — Free AI Background Remover

Static site. Background removal runs in the visitor's browser with
`@imgly/background-removal` (small ISNet model, ~50 MB first download, cached after).
No server, no uploads, no API costs.

Pages:
- `/` background remover
- `/passport-photo-background-remover/`
- `/telegram-sticker-maker/` (512×512 WebP + white outline)
- `/product-photo-background-remover/`
- `/privacy/`, `/terms/`

## Deploy on Cloudflare Pages (free)

1. Push this folder to a GitHub repo (e.g. `PixelSniperX/bg-kodez-dev`).
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Build command: *(leave empty)* · Build output directory: `/` (root).
4. After the first deploy: Custom domains → Add `bg.kodez.dev`.
   Cloudflare creates the DNS record and SSL automatically.
   (`api.kodez.dev` is untouched — this only adds the `bg` subdomain.)

No Git? Use "Upload assets" and drag this folder in instead.

## Monetag setup

1. Sign up at monetag.com as a publisher and add `bg.kodez.dev`.
2. Verify the site (meta tag or file, whichever Monetag asks for).
3. Create zones: start with **In-Page Push** + **Vignette**.
   Add **OnClick (popunder)** later with a low frequency cap if earnings are weak.
4. Paste the Monetag code where marked `<!-- Monetag: ... -->` in each
   page's `<head>` (index.html and the three tool pages).
5. In Payment settings, switch from monthly to **biweekly** payouts and add
   Payoneer or Skrill (PayPal receiving is limited in Sri Lanka).

Rules to keep the account safe: no self-clicks, no bot/incentivised traffic,
no fake download buttons.

## Notes

- `@imgly/background-removal` is AGPL-licensed. Keep the footer attribution and
  publish this site's source (the GitHub repo above covers this).
- Model files load from IMG.LY's CDN by default, so hosting bandwidth stays near zero.
- First-visit model download is ~50 MB; the page warns users and shows progress.
