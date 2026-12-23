# DARKILLION — Only the Darkest Answers Sink Deeper

A dark, endless-replay trivia game inspired by **Krillion Unlimited** — built with **Next.js 16 (App Router, TypeScript)**, **Vanilla CSS**, a **5-layer pixel-art HTML5 ocean canvas**, and **serverless Vercel-ready multiplayer**.

Instead of rewarding obscure trivia, **DARKILLION** rewards answers that are **dark, relevant, and meaningful in English** — with automatic translation support for **Gujarati (`ગુજરાતી`)**, **Hindi (`हिंदी`)**, **Gujlish**, and **Hinglish**.

## What’s Included

- **253+ handcrafted unique prompts** across **20 categories** (Everyday Life, Relationships, Family & Childhood, Work & Corporate, Money & Ambition, School & Youth, Tech & Internet, Food & Drink, Health & Medicine, Science & Body, Nature & Animals, Places & Travel, History & Society, Crime & Ethics, Traditions & Holidays, Mind & Emotions, Secrets & Lies, Pop Culture, Language & Words, Objects & Things) and **4 difficulties** (`EASY`, `MEDIUM`, `HARD`, `EXPERT`).
- **Standard Mode only**: 7 non-repeating prompts per dive, 3-second read-in, 25-second countdown dial (turns crimson at `<= 10s`), Pass / Auto-submit on timeout, speed breaks ties only.
- **No repeats**: Tracks seen prompt IDs in `localStorage` for solo play and inside room state for multiplayer rematches.
- **6-Tier Darkness Scale**:
  - `VANILLA` — 10 pts (`+100m`)
  - `SUSPICIOUS` — 15 pts (`+150m`)
  - `MORBID` — 30 pts (`+300m`)
  - `BLEAK` — 60 pts (`+600m`)
  - `VICIOUS` — 85 pts (`+850m`)
  - `ABYSSAL` — 100 pts (`+1,000m`)
- **English validation + Hindi/Gujarati translation**:
  - Rejects gibberish (`asdfgh`, random keys, non-words) using a **274,937-word offline English dictionary** (`an-array-of-english-words`).
  - Translates Gujarati, Hindi, Gujlish, and Hinglish into English first (via Gemini/OpenAI when configured, or built-in lexicon + MyMemory fallback), checks English meaning, then judges darkness + relevance!
- **Play with friends using a 6-digit room code**:
  - Private or Public rooms (up to 40 divers).
  - One-click **Copy Code** and **Copy Invite Link** (`/?room=XXXXXX`).
  - Synchronized server-timed read-in & countdown, live lock indicators (spoiler-free), **simultaneous reveal table**, emoji reaction pulses (`💀 🕯️ 🩸 🥶 👀 🪦 🔥`), tie-breaking by speed, and non-repeating rematches.
- **Extras**: Procedural Web Audio dark-ocean synth, post-dive **Autopsy Report** with expandable `VANILLA → ABYSSAL` examples, zero-spoiler share grid, Abyssal Locker cosmetic pixel krill skins, and real/grim depth landmarks down to `7,000m`.

## Tech Stack (Chosen for Smooth Vercel Deployment)

- **Next.js App Router (TypeScript)** — zero-config Vercel deploys + serverless API routes
- **Vanilla CSS** — dark obsidian pixel design system, CRT scanlines, responsive desktop & mobile
- **Upstash Redis REST API** (auto-detected via `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_*`) — true serverless cross-instance room sync on Vercel without flaky WebSockets (automatically falls back to in-memory/temp file storage during local development!)
- **Hybrid Scoring Engine** — instant curated banks (3,200+ graded answers) + optional **Gemini 2.5 Flash** (`GEMINI_API_KEY`) or **OpenAI `gpt-4o-mini`** (`OPENAI_API_KEY`) live AI judge + 274k-word English validator + persistent verdict cache

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Everything works out of the box locally (solo, multiplayer via room code in two browser tabs, English validation, and Gujarati/Hindi translation!).

## Deploy to Vercel (with Friends + AI Judge)

1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
3. Add **Upstash Redis** (Vercel Dashboard → **Storage** → **Create Database** → **Upstash Redis**) so `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are automatically wired up for smooth multiplayer across all friends' phones.
4. *(Recommended)* Add `GEMINI_API_KEY` (free tier from Google AI Studio) or `OPENAI_API_KEY` in **Environment Variables** so ANY creative English, Hindi, or Gujarati phrase gets live AI judging, nuance, and custom dark quips!
5. Redeploy — share your live Vercel URL and a **6-digit room code** (or invite link) with friends!

## Project Structure

- `src/lib/prompts-pack-{1..5}.ts` — 253 handcrafted prompts across 20 categories
- `src/lib/scoring.ts` — Hybrid AI + curated bank + dictionary + translation judge
- `src/lib/lexicon-indic.ts` — Gujarati/Hindi/Gujlish/Hinglish → English translator
- `src/lib/dictionary.ts` — 274k-word offline English validator & typo tolerance
- `src/lib/store.ts` — Upstash Redis / Vercel KV + local dev fallback store
- `src/lib/room-engine.ts` — Synchronized multiplayer room state machine
- `src/app/api/**` — Health, prompts, score, and full room sync REST endpoints
- `src/components/**` — `AbyssCanvas`, `StartScreen`, `ActivePrompt`, `RevealCard`, `AutopsyReport`, `MultiplayerLobby`, `MultiplayerRoom`, `ShopModal`, `DepthRuler`, `PixelIcons`
