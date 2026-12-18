# Frontend refinement plan

Turns the first frontend sketch into a page ready to show people. Everything happens in
`frontend/`, with no change to the API or the backend; the mock in `lib/mock.ts` stays until
`/api/ask` exists.

**Decided:**
- **The flow is landing page → sign-in screen → dashboard.** This app is the dashboard: the chat.
  Sign-in lives on the landing page, not here, so the chat needs only **Log out**.
- **There are no accounts yet** (system design §1). Log out is in the interface only today; real
  sign-in is a later step.
- The look comes from your other site; its link or files are needed for item 7.

**Status (2026-12-17):** items 1, 3, 4, 5 and 6 are built and `npm run build` passes. Item 7 waits
for your site. Still to do: the device checks in item 4, and a commit.

---

## Order of work

Content and layout first, the look last, so nothing is styled twice.

| # | item | size | needs | status |
|---|---|---|---|---|
| 1 | Header: remove the status badge, add Log out | S | — | built |
| 5 | Cleaner footer | S | — | built |
| 6 | Limits warning, once at the top of the chat | S | — | built |
| 3 | Chat layout with simple words and a clear outcome | L | 6 | built |
| 4 | Works on phone, tablet and desktop | M | 3 | built; checks to run |
| 7 | Apply the design system from your site | M | your site's link or files | waiting |

---

## 1. Header

- Remove "Ready · 3,896 provisions".
- **Keep the `/api/health` call on page load, but hidden.** It wakes a cold function while the
  person types (system design §6.4). If it fails, nothing shows until they ask.
- **The header:** the name on the left; **New chat** (item 3) and **Log out** on the right. There
  is no Sign in button: a person reaches the chat only by signing in on the landing page.
- **What Log out does today:**
  1. clears the chat thread;
  2. sends the person to the landing page, at the address in `NEXT_PUBLIC_LANDING_URL`;
  3. until the landing page exists, that variable is empty and Log out goes to `/`, a fresh empty
     chat.
- **What it will do with real sign-in, later:** it also ends the session before leaving. The
  button and its place stay the same, so only that call is added.
- On a phone, Log out moves into a small menu (⋯) next to New chat, to keep the header on one line.
- No auth code and no new packages today.

| | today | with real sign-in (later) |
|---|---|---|
| Landing page | your other site | same |
| Sign-in screen | not built | on the landing page |
| Dashboard (this chat) | open to anyone with the link | only after sign-in |
| Log out | clears the chat, goes to the landing page | also ends the session |

**Files:** `components/site.tsx`; `.env.development` gets `NEXT_PUBLIC_LANDING_URL=`.
**Done when:**
- the header shows the name, New chat and Log out;
- Log out clears the thread and leaves the page;
- the health call still runs, as the browser's network tab shows.

## 3. Chat layout

**Layout**
- A thread: the question on the right, the answer card on the left, newest at the bottom,
  scrolling to it automatically.
- The question box is fixed at the bottom of the screen.
- A **New chat** button clears the thread.
- The thread lives only in the page: reload clears it. Nothing is stored, as system design §1
  requires.
- **Each question is answered on its own.** The API takes one question with no history, so
  "what about after 26 weeks?" will not work. The box says so under it: "Each question is
  answered on its own, so include the details each time. Leave out names and policy or claim
  numbers."

**Empty chat: show what you get**
- Title: "Ask about Ontario auto insurance rules"
- The intro paragraph under today's title ("Answers come only from 20 Ontario laws…") is removed.
- Three short points:
  - a plain-language answer
  - the exact rule it comes from
  - a link to read that rule on ontario.ca
- The three example questions, as cards.

**Simple words**

| now | new |
|---|---|
| Answered from the law | Answer found |
| Not covered by these documents | No answer in these rules |
| Outside what this tool can do | Can't help with this |
| Sources | Where this comes from |
| Searching the law and checking for exclusions | Finding the rules that apply… |
| Read it on ontario.ca | Read the full rule |
| Consolidated July 1, 2026 | Law as of July 1, 2026 |

**A clear outcome on every answer**
- The status line comes first: Answer found, No answer in these rules, or Can't help with this.
- When an answer is found, the status line also says how many rules it used, e.g. "Based on
  2 rules".
- Then the answer, with its numbered source chips, then the sources.
- A refusal shows its own words, not the API's fixed line ("This corpus does not address
  that."): "The rules this tool searches don't answer that question." It then says what to try
  next: "Try asking about accident benefits, coverage or claims under Ontario auto insurance."
  Any unverified web pages come after that.

**Files:** `app/page.tsx` (the thread state); `components/answer.tsx`, `ask-form.tsx`,
`status.tsx`, `sources.tsx`; new `components/thread.tsx`; the refusal wording is in
`lib/copy.ts`.
**Done when:** three questions in a row (answer, refusal, stop) read as one conversation in the
mock, and every card's first line says what happened.

## 4. Phone, tablet and desktop

| width | check |
|---|---|
| 360 px, small phone | no sideways scrolling; long rule names (`O. Reg. 34/10 s. 18(1)`) wrap; example cards stack |
| 390–430 px, phone | question box stays above the keyboard and clears the iPhone home bar (`env(safe-area-inset-bottom)`); text in the box at least 16 px, so iOS does not zoom in |
| 768 px, tablet | thread stays centred, at most ~720 px wide |
| 1280 px, desktop | same layout as tablet, with more white space |

- Every button and source chip has a tap area of at least 44 × 44 px.
- The page uses `100dvh`, so mobile browser bars do not hide the question box.
- Test in Chrome's device toolbar (iPhone SE, iPhone 15, Pixel 7, iPad, desktop) and, if one is
  at hand, a real phone.

**Built:**
- the viewport fits the iPhone home bar and lets Android keyboards resize the page;
- tighter card padding on phones;
- long rule names, links and words wrap;
- tap areas of at least 44 px on chips, links and buttons.

**Still to run:** the device toolbar checks and Lighthouse.

**Files:** most components; `app/layout.tsx` for the viewport setting.
**Done when:** every check in the table passes, and Lighthouse's mobile accessibility score is
at least 90.

## 5. Cleaner footer

- One line instead of three paragraphs: **Not legal or insurance advice · Not an official
  version of the law · Privacy · Source code**
- **Privacy** opens a short panel: personal details are removed before Google Vertex AI, which
  runs on a global endpoint; logs are kept 30 days; the chat is not saved.
- "Not an official version" stays visible on the page. The King's Printer licence requires that
  statement.
- In the chat layout the footer sits below the thread, not under the fixed question box.

**Files:** `components/site.tsx`.
**Done when:** the footer is one line on desktop, two at most on a phone.

## 6. Limits warning

- **One line, shown once at the top of the chat,** above the empty chat and above the
  conversation. It is not repeated on each answer card:

  > ⚠ **Information, not advice.** It explains Ontario's rules but can't recommend coverage or
  > say if you're covered. Check the linked rule.

- The API's longer disclaimer (`policy_rules.json`) is not shown. The footer carries its two
  required parts on every screen: "Not legal or insurance advice" and "Not an official version of
  the law".
- **Trade-off:** `docs/agent_architecture.md`, risk 6, asks for the disclaimer "on every answer".
  It now shows once per chat. A one-line disclaimer at the bottom of each card would restore it.
- The wording lives in `lib/copy.ts`, so it is changed in one place.

**Files:** `components/thread.tsx` (`LimitsNotice`), `app/page.tsx`, `lib/copy.ts`.
**Done when:** the line shows at the top of the chat, and no answer card repeats it.

## 7. Design system from your site

- **Needs:** the site's link or files: colours, fonts, corner radius, spacing, and how buttons
  and cards look.
- **Where it goes:**
  - the theme variables in `app/globals.css`, which every shadcn component reads;
  - the font in `app/layout.tsx` (`next/font`, bundled at build, no request at page load).
- **Status colours become theme variables too.** The hard-coded green, amber and slate of the
  status lines and the "Unverified" badge become `--success`, `--warning` and `--muted`, so
  every colour comes from one place.

**Files:** `app/globals.css`, `app/layout.tsx`; components that use hard-coded colours
(`answer.tsx`, `web-results.tsx`, `site.tsx`).
**Done when:** no component names a colour directly, and the page matches your site
side by side.

---

## Done for today

- [x] 1 Header · [x] 5 Footer · [x] 6 Warning · [x] 3 Chat · [x] 4 Devices (built)
  · [ ] 7 Design system
- [x] `npm run build` passes
- [ ] Each state checked in the mock at 360, 768 and 1280 px: answer, refusal, stop, 429, 503,
  504
- [ ] Committed

**Not in this plan:**
- the landing page and its sign-in screen;
- real sign-in, and with it a dashboard closed to signed-out visitors;
- any API or backend change;
- dark mode;
- streamed answers;
- saved chat history.
