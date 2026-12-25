# Brisq AI: site plan (revision 4, two pages)

Static site, built with Vite + TypeScript, Three.js, GSAP/ScrollTrigger and Lenis, styled with plain CSS.
Open questions live in `TODO.md`. No TODO text appears on the page.

## Audience and words

Brisq AI is an **AI automation agency**. The home page must make that clear within five seconds.
Realtor Engine (lead follow-up for real estate agents) is the first packaged offer and has its
own page, `/realtor-engine/`, for agents who arrive from a message or an email.

Copy never names specific tools, except Google Sheets on the Realtor Engine page. No invented
clients, results or integrations. The dashboard is unfinished, so it is always labelled a preview.

The site says **lead**, **message**, **visit** and **appointment**. It never says "enquiry" or "viewing".
Clinic examples are routine check-ups only and never give medical advice.

## Global system

### Colour

| Role | Value | Notes |
|---|---|---|
| Forest | `#0F3D2E` | Main ground |
| Ink | `#0B241C` | Text on paper |
| Paper | `#F3F0E6` | Light sections |
| Lamplight | `#FFC58A` | The only accent |
| Moss | `#7FA08C` | Lines and shapes only. Never text. |
| Secondary text on paper | `#3E5A4E` | About 6.9:1 |
| Secondary text on forest | `#C9D3C6` | About 7.6:1 |

### Type

- Young Serif for headlines.
- Schibsted Grotesk for everything else: body 17px, 64ch max.
- Headlines are plain sentences in one colour. No eyebrow labels, no numbering, no styled words.

### Motion

- Custom easings: `heavy` (camera), `paper` (letters), `settle` (rows, bars).
- Lighting budget: one moon light with a frozen shadow map. Warm light is painted (light pools, emissive windows, the cursor's pool), never extra real-time lights.
- One fixed WebGL canvas, shared by the hero and the closing scene. It renders only while one of them is on screen.
- Pixel ratio capped at 1.75.
- Instanced houses, trees and envelopes.
- Static shadows rendered once, then frozen.

### Fallbacks

- **Reduced motion:** a still frame, no pin, normal scrolling.
- **No WebGL:** an SVG illustration of the town.
- **Load order:** the headline and buttons are in the HTML, visible before the 3D loads.

---

## Pages and files

| URL | File | Script |
|---|---|---|
| `/` | `index.html` | `src/home.ts` |
| `/realtor-engine/` | `realtor-engine/index.html` | `src/realtor.ts` |

Both are real HTML files in the build, so they open directly by URL on any static host. `/realtor-engine` (no slash) redirects to `/realtor-engine/` in dev and preview, through `public/_redirects` (Netlify, Cloudflare Pages) and `vercel.json`, and a one-line script on the home page catches hosts that serve the home page for unknown paths.

Footer: Brisq AI, What we build, How we work, Realtor Engine, Book a call, year.
Shared pieces (nav, mobile menu, video section, footer) live once in `partials/` and are
included into both pages at build time. Shared start-up code is in `src/core.ts`.

## Nav (both pages)

Logo · What we build · How we work · Realtor Engine · **Book a call**

- Desktop: links inline. Phones and narrow screens: a "Menu" button opens a full-screen forest
  panel with the same links in large type, then Book a call. Esc or the close button shuts it;
  focus stays inside while it is open.
- On the Realtor Engine page "What we build" and "How we work" go to the home page sections.

---

# Page 1: Home (`/`)

**Title:** Brisq AI | AI automation agency
**Description:** Brisq AI is an automation agency. We build systems that answer leads, connect your tools and take repetitive work off your team.

## 1. Hero: the town at night (unchanged scene and fly-through)

- **H1:** The busywork gets done, even at 11:47 pm.
- **Sub:** Brisq AI is an automation agency. We build systems that answer leads, connect your tools and take repetitive work off your team.
- **Buttons:** Book a call · See what we build (scrolls to "What we build")
- **Line A:** Every light is a job that got done without anyone staying late.
- **Line B:** We find the repetitive work in your business and build a system to do it.

### Hero Scene

- A model plinth holding about 80 houses on desktop (30 on mobile), plus trees, along a few small streets.
- Houses vary in width, depth, height and roof (gable, hip, flat). All are matte forest green, under a cool moon key light with real shadows.
- The cream "b" building is in the centre. A clear avenue leads to the hole, which the camera flies down.
- The hole holds a lamplight lantern disc.

### Hero Lights never run out

- Scroll sets a target for how many houses are lit (from about 12% to 85%).
- Envelopes light new houses until the target is met.
- The oldest lit houses dim slowly, so the count holds steady and envelopes keep flying.
- A lit house gets warm emissive windows and a soft pool of light on the ground.

### Hero Envelopes

- They leave the hole on arcs to an unlit house.
- Each one is a cream envelope about the width of a small house door, with a visible flap line, so it reads as an envelope and not a dot.

### Hero Mouse

- Small camera parallax.
- A faint warm light follows the cursor over the model.

### Hero Bloom

None. Bloom was removed for performance (it cost about a third of each frame for almost no visible effect). The lantern's warmth is painted into its texture.

### Hero Camera path

Progress values are smoothed by a damped spring.

| p | Camera | On screen |
|---|---|---|
| 0–0.12 | Hero view: three-quarter, about 32° down. The "b" faces the camera, large on the right on desktop and centred and lower on mobile. | Headline, subtext, buttons |
| 0.12–0.55 | Orbits about 140° while descending | Line A at about 0.22, line B at about 0.40 |
| 0.55–0.72 | Lines up with the axis of the hole and pushes in | Nothing but the lantern |
| 0.72–0.94 | Flies through the hole. A screen-space radial wash grows from the hole's projected centre: lamplight, then warm white, then paper. | The light fills the screen |
| 0.94–1 | Solid paper and rendering stops. The next section starts on the same paper. | — |

The fly-through must have no flash, no jump and no visible edge. Test it scrolling slowly, quickly and in reverse.


## 2. What we build (paper; replaces "Built for businesses that book appointments")

The fly-through lands on paper, so this section is on paper. One street-corner illustration in
the street's flat style, three systems on one pavement line, no cards:

| System | Drawing | Copy |
|---|---|---|
| **Lead follow-up** (most room) | The house; an envelope lands at its door and the windows light | Every new lead gets a reply, the right questions and steady follow-up by email. |
| **Workflow automation** | Two buildings with a line strung between their roofs; sheets of paper travel along it from one to the other | Your tools pass information to each other, so nobody has to copy and paste it. |
| **Ecommerce automation**, tagged *In development* | The shopfront with parcels at the door and scaffolding on one side | Follow up on abandoned carts and keep an eye on orders and stock. |

## 3. The demo, as one example (paper)

- **H2:** Try one for yourself.
- **Intro:** This is our lead follow-up system. Imagine you've just messaged a business at 11:47 pm. Add your name and see the emails you'd get back. This is a scripted example.
- Same demo as before (Real estate / Clinic / Home services), businesses marked "(example)".

## 4. The street: how we work (forest, pinned horizontal scroll)

Same street, same envelope and lighting. The clinic's cross sign is left off on this page.

- **H2:** How we work with you.

| Step | Copy |
|---|---|
| We talk. | You show us where the time goes. |
| We map it. | We agree what to automate and what stays with you. |
| We build it. | We connect it to the tools you already use. |
| We test it. | You see it working before it goes live. |
| We switch it on. | The work starts getting done. |

## 5. Realtor Engine video (see "Video section" below)

- **H2:** Watch Realtor Engine handle a lead.
- **Line:** Our first packaged offer: lead follow-up for real estate agents.
- **Link:** See Realtor Engine → `/realtor-engine/`

## 6. Questions (paper)

H2 "Questions" on the left, the list on the right (one column on phones). No founder block.

1. **What do you automate?** Work that follows the same steps every time. Today that means replying to new leads and following them up by email, and passing information between the tools you already use. Ecommerce automation, for abandoned carts, orders and stock, is in development.
2. **Do I need any technical knowledge?** No. We build the system, connect it to your tools and test it with you. You see it working before it goes live.
3. **What does it cost?** It depends on the system. Book a call, tell us what you'd like to take off your plate, and we'll price it for your business. Realtor Engine has fixed prices on its page.
4. **Do you only work with real estate?** No. Realtor Engine, for real estate agents, is our first packaged offer. We build systems for other businesses too.

## 7. Sunrise ending and footer

- **H2:** What should we take off your plate?
- Button: Book a call. Footer: logo, Book a call link, year.

No pricing and no dashboard on the home page. The dashboard only appears inside the video.

---

# Page 2: Realtor Engine (`/realtor-engine/`)

**Title:** Realtor Engine | Lead follow-up for real estate agents | Brisq AI
**Description:** Realtor Engine replies to new leads, asks qualifying questions, follows up by email and helps them book a time with you.

## 1. Short hero (forest, a still picture of the town: no 3D, no pin)

- **H1:** Every lead gets an answer, even at 11:47 pm.
- **Sub:** Realtor Engine replies to new leads, asks qualifying questions, follows up by email and helps them book a time with you.
- **Buttons:** Book a call · Watch the demo (scrolls to the video)
- The picture is a rendered still of the hero town, with a phone crop. About 90% of the screen tall.

## 2. Video section (directly after the hero)

- **H2:** Watch Realtor Engine handle a lead.

## 3. Demo, set to real estate (paper)

- **H2:** Be the lead for a minute.
- **Intro:** Imagine you've just messaged an agent at 11:47 pm. Add your name and see the emails you'd get back. This is a scripted example.
- The business picker is removed; it is always Reid Homes (example).

## 4. The street: what happens when a lead comes in (forest)

Original copy: A lead comes in / It gets a reply / It gets qualified / It gets followed up / It gets booked.

## 5. Dashboard preview (paper)

- **H2:** Every lead, in one place.
- **Body:** Today, every lead is tracked in a Google Sheet, so you can see who has replied, who is being followed up and who has booked. We're building this dashboard to sit on top of it.
- Tag on the frame: **Preview · example data**. All twelve example leads are real estate.
- Foot: Preview with made-up names and times, to show how the dashboard will work.

## 6. Pricing (lamplight, unchanged)

Flat $2,000 · Shared $1,000 + $100 per booked appointment · Pay per booking $200 per booked appointment.
Slider 0–25 from 6, tie at 10, "Not in real estate?" line, Book a call.

## 7. Questions (paper)

Same layout as on home. Realtor questions:

1. **How does Realtor Engine contact my leads?** By email. New leads get a reply straight away, then steady follow-up emails.
2. **Where are my leads tracked?** In a Google Sheet that tracks every lead. A Brisq dashboard is in development.
3. **What happens when a lead is interested?** They book an appointment with you.
4. **Do I need any technical knowledge?** No. We set it up, connect it and test it with you before it goes live.

## 8. Sunrise ending and footer

- **H2:** Let's answer your next lead. Button: Book a call.

---

# Video section (one component, both pages)

Files: `public/video/realtor-engine-demo-1080.mp4` (desktop), `realtor-engine-demo-720.mp4`
(phones), `realtor-engine-poster.jpg`. 16:9, 48 s, voiceover, captions burned in, background #0E261B.

### Design

- A building front at night in the street's flat style, on forest. Its largest window is the
  video: 16:9, up to about 1100px wide. Inside is filled with #0E261B so the video has no edge.
- Slim cream frame, a sill, a soft painted pool of lamplight under the sill. Smaller windows
  around it (a row above, a column each side on desktop), a cornice on top, pavement below.
- As it scrolls in (once, no pin): the small windows light one by one, and a cream blind lifts
  to reveal the video.
- Phones: the window is nearly full width, the side columns go, one short row of windows stays.
- Controls sit **under** the window, on the sill, so they never cover the captions:
  **Watch with sound** (restarts from the start, unmuted), play/pause, mute, a slim progress bar,
  time, fullscreen. All keyboard and touch operable, 44px targets.
- **Note:** Example lead and sample data. The dashboard shown is a preview.

### Playback

- Nothing but the poster loads until the section is within about one screen.
- Starts with sound once the blind is up and at least half the video is visible. Browsers refuse sound until the visitor has tapped or pressed a key on the page; until then it plays muted and the first tap or key turns the sound on. Pauses when it leaves.
  Resumes on return unless the visitor paused it. No loop.
- At the end: the poster comes back with **Watch again** and **Book a call**.
- If the browser blocks autoplay, a play button shows on the poster.
- Reduced motion: no blind, no autoplay, windows already lit, the poster and a play button.
- While the video plays, the 3D scenes (hero and sunrise) stop rendering.

## Process

1. Commit a backup before each restructure.
2. Take Playwright screenshots of both pages at 1440 and 390 (video: blind closed, half open, playing, finished).
3. Critique, fix, then show.
4. Build the remaining sections one at a time with the same check.
5. Final pass on performance, mobile, accessibility and copy.
