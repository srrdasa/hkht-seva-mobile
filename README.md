# Seva Sathi — HKHT Fundraiser Field App (Mobile Prototype)

The **mobile companion** to the [AI for Seva desktop platform](../HKHT%20Seva%20Growth%20Platform)
(HKHT Hyderabad AI Revenue & Seva Growth Platform). Built for **fundraisers who move location to
location** — the whole CRM in their palm, driven by **voice**.

> **Prototype for dev handoff.** All AI, voice/STT, WhatsApp, payment and CRM calls are **simulated**
> with realistic mock data and latency. No live backend. It shares the desktop app's data model,
> shared IDs and governance rules so both prototypes tell one coherent product story.

## The hero flow — voice capture

1. **Tap the mic** after any meeting and speak: who you met, their number, what they want, the seva,
   the pledge, and what you'll do next. *(Simulated in the prototype — the real app uses device
   speech-to-text + Gemini extraction. A "type instead" fallback is included.)*
2. **AI extracts field-wise data** for review: Name · Contact number · **recognised Contact_ID /
   Donor_ID** (entity match against the CRM with a confidence score, or "new contact will be created")
   · Related seva · Pledge amount · Message/note · **Action/task to be taken** (with due + priority) ·
   Location.
3. **Review & correct** every field inline, then:
   - **Save for later** → your drafts queue (review manually when free), or
   - **Post to CRM** → the **backend AI reviews before ingesting** into the CRM / relationship graph.
     High-confidence notes auto-ingest (contact updated/created, timeline note filed, follow-up task
     created, pledge recorded, all audited). Low-confidence or incomplete notes (e.g. missing mobile —
     WF-006 rule: *no record without a resolved Contact_ID*) are **held for human review**; a steward
     confirms or discards from the Capture Queue.

## Screens (16)

| Area | Screens |
|---|---|
| Field day | **Home** (my day: route, tasks, pledges, queue) · **Today's Route** (visits, check-in, capture-after-visit) |
| Capture | **Voice Capture** (record → extract → review → post) · **Capture Queue** (drafts / pending AI / ingested / flagged) |
| CRM | **Contacts** (search the identity spine) · **Contact 360** (timeline, donor, field notes, governance/RACI/audit) · **Golden Journey** (end-to-end trace incl. field notes) |
| Work | **Tasks** (SLA countdowns, done/snooze) · **Hot Prospects** (AI propensity + recommended ask; HNI → approver handoff) |
| Governance | **Approvals** (role-aware approve/reject on the go) · **Escalations** (context packs, resolve) |
| Platform | **Campaigns** (live asks + performance) · **Dashboard** (loop snapshot) · **Notifications & Alerts** · **More** (persona switch, about) · **Login** (persona picker) |

**Desktop parity:** same JSON data backbone (`/data`, 53 tables), same store & governance actions
(approvals, consent gates, SLA engine, audit, central-billing metering on WhatsApp sends), same shared
IDs. Desktop-only consoles (dedupe, segment studio, billing statements, governance admin) operate on
the same data this app updates from the field.

## Run

```bash
python -m http.server 8766        # from this folder
# open http://localhost:8766
```

Boots from the JSON backend (`/data/*.json` via `js/api.js`); opening via `file://` falls back to the
in-memory seed. Default personas: **Madhava Das / Gauri Devi (Field Fundraiser)** — switch personas in
More → Switch to see role-based access (e.g. Gopal Das to approve donor-sensitive items).

## Architecture

Vanilla HTML/CSS/JS, no build step. `js/util.js`, `js/seed.js`, `js/api.js`, `js/store.js`,
`js/router.js` are shared with the desktop app; `js/components.js` + `js/app.js` + `js/screens/*` are
mobile-native (bottom nav + mic FAB, bottom sheets, 430 px frame). Field-specific state (`captures`,
`visits`, fundraiser personas) is patched in at boot (`App.patchState`). Regenerate data with
`node tools/gen-data.js`.

## For the development team

- Replace the simulated recorder with device STT (Android SpeechRecognizer / iOS SFSpeechRecognizer or
  Whisper) and the extraction stub with a Gemini structured-output call returning the same field schema
  (`captures[].fields`).
- `js/api.js` is the single seam for a real backend (`GET/POST /api/<table>`); screens only talk to
  `App.store`.
- Offline-first is implied by the queue design: drafts and posts survive locally (sessionStorage in the
  prototype) and sync when connectivity returns — the "synced" pill in the header is the status surface.
