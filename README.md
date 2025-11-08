# Agentic Cinematic Video

A minimal Next.js app that generates an ultra‑realistic, cinematic chase video clip from text using a video generation provider (Replicate when configured), with a graceful client‑side demo fallback.

## Environment

- `REPLICATE_API_TOKEN` — optional; enables real text‑to‑video via Replicate
- `REPLICATE_MODEL` — optional; model identifier/version suitable for text‑to‑video

## Scripts

- `npm run dev` — local dev server
- `npm run build` — production build
- `npm start` — start production server

## Notes

- Without a provider API key, the app runs in demo mode and renders a local placeholder animation so the flow remains usable.
