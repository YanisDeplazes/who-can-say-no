# Who can say no to being seen?

## Parts

```
tv/       the screen (Astro). Words: src/text.js. Settings: src/settings.js
relay/    the phone story (relay/phone) and the relay (relay/src/worker.js)
demo/     the demo, built from the two above
```

The relay passes short messages and stores nothing. No picture goes through it. The selfie stays on the phone, and the TV only finds faces.

## Run

```
npm run install:all
npm run dev:relay    # phone page, http://localhost:8787
npm run dev:tv       # screen, http://localhost:4321
```

No webcam? Add `?demo&fake` to the screen address.

## Put it live

1. `cd relay && npx wrangler login && npm run deploy`
2. `openssl rand -base64 24`, then `npx wrangler secret put RELAY_KEY`
3. Open the screen once with `?relay=https://<your-worker>&relay_key=THE_KEY`. It remembers both.

The key sits inside the screen's page. Never commit `.env` or `.dev.vars`, and never publish a `tv/dist` built with a real key.

After the show, `relay/after-show/` holds a redirect so old QR codes don't hit an error page.

## Demo

```
npm run demo           # writes demo-site/
npm run demo:preview   # http://localhost:8080
```
