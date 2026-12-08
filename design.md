# Preflight — design direction

**Direction selected: the marked-up ticket.** This file is the landing design source of truth. The [product brief](docs/product-brief.md) owns scope; the existing devnet and wallet guardrails are unchanged.

## Product and audience

Preflight is for crypto users who understand YES/NO markets but want to know what their order will cost, what it could return, and who decides the result before they connect or sign. Let a new visitor learn without connecting a wallet; do not make experienced users read a tutorial to reach Markets. The desired feeling is calm, exact, and tactile: closer to reading a marked-up trade ticket than looking at an exchange ad. The product should earn trust through legible terms, not claims of safety or a shiny interface.

## Composition first

**Landing: Decide/Learn.** On a wide screen, set a short editorial headline on the left and one large, annotated trade ticket on the right. The ticket is the visual identity and the proof: show the market headline price beside the estimated effective price, then the order size, estimate, and archival disclosure below. Save resolution for its own section. No metric grid, duplicated checklist, token art, or ambient glow. The existing landing tells visitors about the three checks in two places without illustrating them; the ticket makes one concrete example do that work.

- **Hero:** “Know your price before you sign.” Body: “See the estimated price at your order size, how many shares you could get, and what decides the outcome.” The eyebrow names prediction markets. Primary action **Explore markets**; secondary text link **Watch the demo**. The landing needs no wallet or RPC request to explain itself. Keep Devnet visible; funding and wallet prompts belong in the trading context.
- **Ticket:** a labeled historical devnet example, not a fake interactive panel. Use **58.7¢ market price → ~61.4¢ estimated per YES share** for **5 mUSDC → ~8.14 YES shares**, from the same captured quote (see `spikes/001-motionlib-opener/README.md`, or the archived demo capture at 0:19). Put the estimate on a muted green annotation while keeping both values comparable. The ticket's bottom rule carries the order math and “Archived devnet quote · Not a fill.” Explain that fees and price impact can change the effective price, without claiming a breakdown for this capture. Keep specific market terms out of the hero until their source can be matched to the quote. No fictional quote movement, countdown, or `Live` badge.
- **Below the fold:** an editorial ledger under “Read the order, not just the odds.” Three full-width ruled rows show **Price at your size → Minimum shares → How it resolves**. At wide widths, use a number, headline, explanation, and a narrow margin note identifying where to find the detail; on phones, stack those within each row. The notes say “In the trade ticket” or “In trade review,” not synthetic data. End with an inset green call-to-action band and a plain “Devnet · Test assets only” label. Keep the section at `#how-it-works` and move keyboard focus to its heading when arriving from navigation.
- **Markets: Explore → Operate.** Browse and select first, then operate on a focused ticket. **Positions: Monitor.** Put status, side, shares, and confirmed receipts before explanation. Neither surface gets a marketing hero. Defer these redesigns until the landing lands.

## Visual system — “The marked-up ticket”

Warm stock, charcoal ink, and a single deep green for the main action and quote emphasis. Use the same alignment, numerals, and rule weights through the page so the overlay reads like one ticket. Preserve the Preflight diamond as a small registration mark, not a visual centerpiece. Light only in the first pass; no theme toggle or partially redesigned dark mode. Share token definitions as CSS custom properties when implementing; scope the first pass to the landing.

| Semantic token | Value | Use |
| --- | --- | --- |
| `--surface-page` | `#F2F0E6` | Main canvas |
| `--surface-ticket` | `#FAF8EF` | Ticket and secondary surfaces |
| `--ink` | `#181C17` | Primary copy and numbers |
| `--ink-muted` | `#50584C` | Captions and supporting text |
| `--action` / `--on-action` | `#244833` / `#FAF8EF` | Primary button; use green with a text label for statuses |
| `--focus` | `#1B6245` | 2px outline with 3px offset; separate pale ring on dark controls when needed |
| `--line` / `--control-line` | `#D0CEC0` / `#7E8273` | Decorative rules / visible functional boundaries |
| `--error` / `--warning` | `#962F22` / `#774700` | State text with a label or icon; never color alone |

Calculated contrast: primary text on canvas **15.10:1**, muted text on canvas **6.47:1**, primary button **9.63:1**, control border on canvas **3.45:1**. Recheck rendered states, including hover, focus and pending, before shipping.

- **Type:** Newsreader variable for display (optical sizing; reserve italics for editorial emphasis), Manrope for UI/body and DM Mono for prices and timestamps. The Google Fonts upstream directories for all three carry SIL OFL 1.1; retain license files when redistributing and load only used styles, with `font-display: swap`. Size the two headline phrases to fit their column (36–76px at ~1.01 line height in the study); section headings 28–44px; body 16–18px at ~1.55; labels 13–14px, sentence case by default. Use tabular numerals for quote comparisons. Capitalize YES/NO by convention, not entire paragraphs.
- **Spacing:** 4, 8, 12, 16, 24, 32, 48, 64, 96px; 1px rules; 4px control and 8px ticket radius. Content max 1240px, 24px mobile gutters and 48–64px wide-screen gutters. The hero uses a 5/7 split with a clear gutter at 1024px and up. Below it, stack headline, action, then ticket. At narrow phone widths, let ticket text wrap and values stack rather than shrinking labels or clipping units.
- **Motion:** one optional price reveal, under 300ms after an intentional interaction if the comparison becomes interactive later. Both values are present in the landing's static ticket. No scroll-jacking, looping effects, or autoplay. Motion must preserve old/updated context and have a reduced-motion equivalent. Consider a cinematic piece only if it explains a concrete decision better than the still.
- **Copy:** direct, specific, no hype. Use “Estimated effective price,” “Minimum shares if filled,” and “Payout if YES resolves,” not “best price,” “guaranteed shares,” or “earnings.” Say “Manual resolution” where applicable; never imply an oracle enforces a rule when it does not. Show devnet, published close, and what the source or authority does. Use numbers paired with units, not floating stats.

## Navigation and state contracts

**Catalog expansion (no redesign):** keep the current single chronological Market Board and one trade ticket. Use a short source or event label on each row. In review, show that market’s own stated condition and reference, with the manual-resolution disclosure. Check desktop and phone layouts without adding separate lists, fixtures, or mock prices.

Keep existing hash routes and market deep links. Landing → Markets → select market → set side and amount → review refreshed quote → connect/sign when required → pending → confirmed receipt and position. Preserve the market/order context when returning from wallet or review. Make Back, the landing link, and active destination predictable. On mobile, keep the selected ticket near its trigger or send focus to its heading when selection opens it. Do not use a sticky CTA that covers content, hides errors, or blocks keyboard focus.

| State | Contract |
| --- | --- |
| Loading / refreshing | Reserve space; say what is loading. If retaining an older quote, label it stale and stop it from being signed. |
| Empty | Distinguish no markets, no filter matches, no positions, and disconnected wallet. Offer the right next action: clear filters, open Markets, or connect wallet. |
| Network / wallet error | Explain what failed and offer retry or reconnect. Preserve inputs where safe. Never replace real data with a silent demo fallback. |
| Invalid order / market | Inline validation beside the amount; distinguish insufficient funds, closed/resolved market, stale quote, and invalid market. Name the recovery step. |
| Awaiting wallet / pending | Separate awaiting approval from sent/pending. Prevent repeated submission. Announce state changes without stealing focus. |
| Confirmed / rejected | Only call the trade confirmed when verified. Show confirmed amount, shares and receipt distinctly from the earlier estimate. On cancellation, return to review and preserve the order where safe. |

Keyboard, visible focus, meaningful names and headings, text alternatives, a labeled review dialog with focus return, appropriate status announcements, 44px touch targets, and reduced motion are baseline. Do not encode side or state using color alone.

## References and rollout

1. [Los Feliz Engineering](https://lfe.org/), found in [Godly’s typographic collection](https://godly.website/websites/typographic): borrow the confidence of a brief, type-led opening. Don't copy its single-column composition or oversized text treatment across the rest of the page.
2. [Mercury, via Landdding](https://landdding.com/l/online-business-banking-for-startups-small-businesses--scaling-companies-fgf4mj): let a concrete product artifact back up the pitch next to the main action. Use just the trade ticket, not Mercury's centered composition, application form, or full dashboard.

[FontInLogo](https://fontinlogo.com/) remains a typography research source. Use [60fps.design](https://60fps.design/) for mobile order and feedback states. Keep [GetLayers](https://getlayers.ai/) and Motion Library for motion studies when they help explain a specific product action.

1. **Settle the direction with a standalone hero study.** Compare the ticket and headline on desktop and mobile before writing app code.
2. **Build just the landing hero.** Use the current React/Vite app. Check it in the browser at 1440 and 390px before building below the fold; fix hierarchy, copy, contrast, and overflow first.
3. **Finish and QA the landing.** Browser gate: 320, 390, 768, 1024 and 1440px; screenshots top and below fold; 200% zoom; keyboard, focus and reduced motion; click primary and secondary links and test Back; check clean load and readable fallback if fonts fail. Confirm the example stays labeled and does not require a wallet. Have someone unfamiliar with the product explain why the two prices differ.
4. **Then redesign Markets, trade review, and Positions one surface at a time.** Exercise all meaningful states in a real browser with tagged local fixtures for stale/error/loading and devnet-only authorization for the signed path. Visual QA and functional evidence both count; a green build alone does not clear a surface.

**Baseline inspected:** current hosted landing at `1440px` and `390px`; no horizontal overflow at either size. The repeated proof/checklist and equal-weight wallet/funding controls are design issues to address, not claims of browser breakage.

**Study verified:** the local standalone study loaded all three fonts in Chromium with no horizontal overflow from phone to desktop. Keyboard order and CTA destinations were checked before integration.

**Integrated landing verified:** checked the paper palette, quote, and review sequence at 320, 390, 768, 1024 and 1440px, plus the effective layout at twice the device scale. Tested heading focus, keyboard navigation to Markets, Back, reduced motion, and a direct guide link with the webfont CDN blocked. Markets and Positions keep their existing theme and wallet controls. First-time visitor comprehension has not yet been tested with users.
