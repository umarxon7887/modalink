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

## Platform components (platform spec §8)

| Component | File | Notes |
| --- | --- | --- |
| MatchBadge, WhyFit, AiSummaryBar | platform/match.tsx | purple; badge always shows the number; AI text rendered as plain text |
| OfferCard | offers/offer-card.tsx | type badge, title, price · deadline · place, tags, match + action at `mt-auto` |
| ApplicationCompareCard | offers/responses-view.tsx | `grid-rows-subgrid` so rows align across cards |
| KanbanBoard | offers/responses-view.tsx | @dnd-kit pointer + keyboard (column-jump getter) + "Keyingi bosqichga o'tkazish" |
| ChatView, MessageBubble, WorkAttachment, ConversationList | chat/*.tsx | aria-live polite; polling 3 s + Realtime; unread badge |
| PostCard, PollPost | community/post-card.tsx | like, one-level comments, poll percentages |
| NotificationBell | layout/notification-bell.tsx | popover, Esc/click-outside, unread count |
| OrgHeader, StatCard | org/*.tsx | logo or initials, verified badge, equal-width stats |
| InfoPill, VoteButton, JudgeSelect, ScoreBar | community/contest.tsx | ≤3 votes, 1–10 judging |
| SlotPicker | fair/fair-actions.tsx | radiogroup of 10-minute slots |
| RoleCard | platform/role-card.tsx | "Men dizaynerman" / "Men biznesman" |

Colour rule (decisions #15): blue = non-AI actions, purple = AI, green = only availability states. `primary-hover` #0064CC for AA.
| AiMixer, MixBubble | community/room-actions.tsx, chat/chat-view.tsx | purple AI panel/message; picture is the checkbox label |
| FirstWorks | auth/first-works.tsx | 3 upload slots, AI style summary result (role=status) |
| ViewBeacon | work/view-beacon.tsx | one POST per page load, server dedups |
