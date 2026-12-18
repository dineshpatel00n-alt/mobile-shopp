# Project memory

## Product intent & audience

- Multi-tenant SaaS app for Indian mobile shop owners ("Shri Balaji Mobile Point" is the demo shop): inventory (accessories + spare parts), stock purchases, sales, repair jobs, udhaari (credit ledger), expenses, staff, reports, notifications, daily diary.
- Roles: owner, staff, super_admin (platform-level; can suspend/reactivate shops, toggle per-shop feature flags, set max_staff limits). Phone + password auth routed by role; suspended-shop check on login.
- Progress: Phases 1–3 complete. Staff Management, Reports (PDF/CSV export), auto-notifications, Profile Settings with logo upload, Super Admin Panel, and voice search are all live. Build and type-check pass.

## Brand personality & voice

- Warm, local-shop friendly tone; UI copy mixes English/Hindi/Hinglish ("Aaj ki Sale", "Munaafa", "Maal Aaya", "Vasooli", "Galla").
- Instant 1-tap header language switcher (English, Hindi, Hinglish); all screens support all three locales, including voice-feature labels and notification drawer strings.
- Register screen uses strictly neutral platform branding (not shop branding).

## Visual design & UX direction

- Design system: "Sage Dream" palette; day/night mode via circular wipe animation.
- Glassmorphic modals, spotlight-hover cards, animated number tickers, shimmer CTAs, skeleton loaders, toggleable micro-sounds.
- Navigation: floating pill bottom-nav on mobile, collapsible icon rail on desktop; cinematic splash with shop logo; 3-step animated owner-registration wizard generating unique store code.
- Owner dashboard: bento grid, 5 KPI tickers, Direct-vs-Repair donut, Sales-vs-Expense trend, quick actions wired to Repair Jobs / Udhaari / Daily Diary.
- Repair Jobs UX: 8 visual issue icon chips, status pipeline (Received → Repairing → Ready → Delivered) with animated progress pills, attach-parts via fuzzy search (auto stock deduct), editable final bill, WhatsApp "Phone Ready" 1-tap button.
- Udhaari UX: interactive summary card (tap → date/customer-wise ledger), partial/full collection with pending/partial/settled status, WhatsApp reminder button per card.
- Daily Diary: sectioned (sale components with icons, udhaari-given as amber card, expenses with 7 category quick-add, maal aaya auto-sync, Galla opening-cash calc, Munaafa per-item profit breakdown).
- Notification drawer: full-height right slide-over rendered via a portal that is always mounted at screen root; `AnimatePresence` lives *inside* the portal. Each notification shows type icon (stock/wrench/rupee/megaphone), title, message, date-time; tap marks read; "Mark All Read" in drawer header; WhatsApp button on udhaari reminders does not mark the notification read.
- Voice search pattern: inline mic button inside search bars (inventory + dashboard Quick Sale) with live transcription filtering; voice-led form fill in Udhaari modal ("Fill by Voice") parsing Hindi number words and Devanagari digits.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react only (per `.bolt/prompt`); `@/` path alias.
- Backend: Supabase multi-tenant schema secured by RLS; `shop-logos` storage bucket; demo seed data (Oppo A3 Pro catalog, Vivo/Samsung folders, earphones, cables, adapters, memory cards).
- Auth: demo owner and super-admin accounts exist for testing — credentials in secure storage/seeds only, never in memory or source.
- Overlay/portal rule (hardened after bug): render portals at screen root with the portal itself always mounted; put `AnimatePresence` inside the portal, never wrap the portal in an animation wrapper. Wrapping caused an invisible full-screen layer to persist after exit animation, blocking all header clicks (notification bell dead). Audit other modals/drawers for the same nesting risk.
- Permission gating: staff without `can_view_cost_and_profit` never see purchase price, profit/Munaafa, or cost cards; nav tabs/routes filter by permission, unauthorized routes redirect to dashboard.
- Feature flags: super admin toggles per shop (Repair Jobs, Udhaari, Reports, Custom Logo) hide tabs/routes for that shop's users; custom logo off hides profile upload button.
- Max staff limit (default 5) disables "Add Staff" when reached.
- Notification system: header bell refreshes every 30s; auto-generated alerts every 60s for low stock, phone ready, udhaari due (WhatsApp button), price fluctuation on restock.
- Accounting rule: no double-counting — repair delivery logs only remaining balance; udhaari-given never counts in Daily Sale; Daily Sale = Cash + Online/UPI + Vasooli; dashboard Today's Sale includes vasooli.
- Voice search: Web Speech API only (no new packages); recognition language mapped to locale (English India / Hindi); graceful degradation with mic hidden + message when unsupported.

## Open questions & assumptions

- Quality tier pricing (OG/Diamond/Crown/Copy) may need per-tier margin defaults.
- Hinglish is a distinct locale string set; verify wording across all screens, including voice labels and notification drawer.
- Assumed single-store-per-owner; multi-store ownership not yet designed.
- Voice: Hinglish recognition accuracy unverified with real users; no interim/transcript-error handling spec; iOS Safari Web Speech support uncertain.
- Verify notification polling cadence, drawer read-state persistence across sessions, and sound/theme preference persistence; production hardening (polling rate limits, storage quota) not yet addressed.
- Audit remaining modals/drawers for the portal-vs-`AnimatePresence` nesting risk fixed on the notification drawer.