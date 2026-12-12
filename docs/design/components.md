# Components (spec §8 list) — live at `/design`

Tailwind class names map tokens: `bg-bg`, `bg-surface`, `text-ink` (= token
text), `text-muted` (= text-secondary), `border-separator`, `bg-primary`,
`text-primary-text` (primary as text on grey), `bg-ai`, `bg-ai-soft`,
`bg-success`/`text-success-text` (Ishga tayyor only), `text-danger-text`.
Type: `text-large-title … text-footnote` (13px minimum). Radius:
`rounded-card` 18, `rounded-button` 12, `rounded-input` 10.

| Component | File | Variants / states | A11y |
| --- | --- | --- | --- |
| Button | ui/button.tsx | primary (main actions only), ai (AI only), secondary, plain, ai-plain, destructive; sm/md/lg/pill; loading, disabled | real `<button>`, aria-busy, press scale .97 |
| IconButton | ui/button.tsx | default, active, ai-active | required Uzbek `label` → aria-label + title, aria-pressed |
| SegmentedControl | ui/misc.tsx | 2–4 options | role=tablist/tab, aria-selected |
| Chip | ui/misc.tsx | default, selected, ai-selected | aria-pressed |
| Card | ui/misc.tsx | surface + soft shadow | — |
| Dialog | ui/dialog.tsx | spring open | Radix focus trap, Esc, labelled title |
| Toast | ui/toast.tsx | info, success, error | aria-live polite |
| Skeleton / ai-shimmer | ui/misc.tsx, globals.css | grey / purple | aria-hidden, off under reduced motion |
| Slider | ui/misc.tsx | brush size | Radix, aria-label |
| CompareSlider | studio/render-panel.tsx | before/after | keyboard arrows (library) |
| Avatar | ui/misc.tsx | image / initials | alt or role=img + label |
| Badge, AiLabel | ui/misc.tsx | Qoralama, Nashr qilingan, Ishga tayyor, AI, "AI · N-variant" | text, not colour only |
