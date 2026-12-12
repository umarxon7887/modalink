# Recon: inspiration patterns for ModaLink Studio

Source of truth: `modalink-studio-spec.md` section 2. This file records what was
checked on public home pages (2026-12-12, one fetch per site, no crawling, no
code/assets/copy taken) and which single pattern each site contributes.
Clean-room rule: we rebuild **UX patterns only**. All code, copy, icons
(lucide, MIT) and demo art in this repo are original.

## Sources

| Site | Read? | Pattern taken (only this) | Studio screen |
| --- | --- | --- | --- |
| https://vizcom.com/ | partial | Sketch vs render as stacked layers (Sketch / Render); prompt panel with a primary generate button under the canvas | Editor layout (S03) |
| https://www.newarc.ai/ | 403 | (from spec) mask → short text → only masked area changes; Explore → Present → Share stages; free credits message | Brush tool (F3), studio nav |
| https://www.cotonai.com/ | yes | Mark the image instead of writing a long prompt; result lands as a *draft* with approve / redo | Brush tool, result card states |
| https://thenewblack.ai/ | yes (text) | Tool catalogue as cards with one-line descriptions; credit cost per action | Studio home (S02), buttons "Render · 1 kredit" |
| https://www.raspberry.ai/ | partial | Board of colourways; palette presets in the colour picker | Variants tab (F2) |
| https://www.makethedot.com/ | yes | Reusable palettes carried into later generations | Moodboard (later, "Tez orada") |
| https://www.mercer.design/ | yes | AI paintbrush; share links that open without an account; style model per designer | Share (F8), style summary |
| https://www.clo3d.com/ | yes | Ready-made garment blocks to start from (no 3D) | Templates (F9) |
| https://www.behance.net/ | 403 | (from spec) vertical project story: moodboard → sketch → render → final | Project page /w/[slug] |
| https://dribbble.com/ | empty (JS) | (from spec) clean card grid, Save on hover | My works, Katalog cards |

## Screen inventory

| ID | Screen | Route | States |
| --- | --- | --- | --- |
| S01 | Landing | `/` | — |
| S02 | Studio home | `/studio` | empty works, filled, loading |
| S03 | Editor | `/studio/[workId]` | no sketch, sketch only, rendering (skeleton + staged text), render, compare, brush mode, error |
| S04 | Publish dialog + success | modal in S03 | form, publishing, success |
| S05 | Project page | `/w/[slug]` | public, link-only, not found |
| S06 | Designer profile | `/d/[handle]` | no works, works + style summary |
| S07 | Katalog | `/katalog` | loading, results, no results |
| S08 | Lesson | `/learn/[lesson]` | — |
| S09 | Sign-in / onboarding | `/kirish`, `/profil/yangi` | magic link sent, profile form |

## Flows

```
F01 Designer sketch → render → publish (demo chain, spec §1 steps 1-8)
    S02 → S03 (upload/draw, describe, Render) → variants → brush edit → advisor → S04 → S05/S06
    edge: file > 10 MB, wrong type, AI timeout, credit limit soft warning, refresh mid-flow
F02 Business searches Katalog → opens work → contacts designer
    S07 (query) → S05 → contact link
    edge: no results, link-only work must not appear
F03 Undo AI change / time-travel in History tab
```

## What cannot / will not be cloned

skip: 3D garment simulation (CLO), team cursors (Raspberry), brand model
fine-tuning (Mercer), any original logos, screenshots or marketing copy.

## Size

M (hackathon: ~3 days). Hard parts: (1) brush-mask edit quality with an
image model that has no real mask param, (2) reliable 3-minute demo offline
(DEMO_MODE), (3) Uzbek natural-language search with English-only embeddings.
