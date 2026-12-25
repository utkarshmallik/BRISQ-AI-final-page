# Brisq AI: site plan (revision 3)

Static site, built with Vite + TypeScript, Three.js, GSAP/ScrollTrigger and Lenis, styled with plain CSS.
Open questions live in `TODO.md`. No TODO text appears on the page.

## Audience and words

The site is for any business that gets leads and books appointments. Real estate is the main
example and the first packaged offer (Realtor Engine). Clinics and home services appear as
further examples.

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

## 1. Hero: the town at night

Pinned for about 400vh on desktop and 300vh on mobile.

### Scene

- A model plinth holding about 80 houses on desktop (30 on mobile), plus trees, along a few small streets.
- Houses vary in width, depth, height and roof (gable, hip, flat). All are matte forest green, under a cool moon key light with real shadows.
- The cream "b" building is in the centre. A clear avenue leads to the hole, which the camera flies down.
- The hole holds a lamplight lantern disc.

### Lights never run out

- Scroll sets a target for how many houses are lit (from about 12% to 85%).
- Envelopes light new houses until the target is met.
- The oldest lit houses dim slowly, so the count holds steady and envelopes keep flying.
- A lit house gets warm emissive windows and a soft pool of light on the ground.

### Envelopes

- They leave the hole on arcs to an unlit house.
- Each one is a cream envelope about the width of a small house door, with a visible flap line, so it reads as an envelope and not a dot.

### Mouse

- Small camera parallax.
- A faint warm light follows the cursor over the model.

### Bloom

None. Bloom was removed for performance (it cost about a third of each frame for almost no visible effect). The lantern's warmth is painted into its texture.

### Camera path

Progress values are smoothed by a damped spring.

| p | Camera | On screen |
|---|---|---|
| 0–0.12 | Hero view: three-quarter, about 32° down. The "b" faces the camera, large on the right on desktop and centred and lower on mobile. | Headline, subtext, buttons |
| 0.12–0.55 | Orbits about 140° while descending | Line A at about 0.22, line B at about 0.40 |
| 0.55–0.72 | Lines up with the axis of the hole and pushes in | Nothing but the lantern |
| 0.72–0.94 | Flies through the hole. A screen-space radial wash grows from the hole's projected centre: lamplight, then warm white, then paper. | The light fills the screen |
| 0.94–1 | Solid paper and rendering stops. The next section starts on the same paper. | — |

The fly-through must have no flash, no jump and no visible edge. Test it scrolling slowly, quickly and in reverse.

### Copy

- **H1:** Every lead gets an answer, even at 11:47 pm.
- **Sub:** Brisq AI builds lead follow-up systems for businesses that run on appointments. New leads get an email reply straight away, then steady follow-up.
- **Buttons:** Book a call · Try it as a lead
- **Line A:** A reply goes out the moment someone gets in touch, whatever the hour.
- **Line B:** Then the AI asks qualifying questions and keeps following up by email, until they're ready to book a time with you.

---

## 2. "Be the lead": demo on paper

**H2:** Be the lead for a minute.

**Intro:** Imagine you've just messaged a business at 11:47 pm. Add your name and see the emails you'd get back. This is a scripted example.

**Inputs:** name (Sarah), area (Austin, shown only where it matters), and the business: Real estate / Clinic / Home services.

| Business | Example | Qualifying questions | Booked |
|---|---|---|---|
| Real estate | Jordan, Reid Homes | Budget, and when they hope to move | Call booked |
| Clinic | Maya, Northside Clinic (routine check-up only) | New or returning patient, mornings or afternoons | Check-up booked |
| Home services | Sam, Oakline Repairs (leaking tap) | Slow drip or steady leak, weekdays or weekends | Visit booked |

The area field is hidden for the clinic.

Letters unfold from envelopes in 3D. Older letters fold down to a single line.

### On load

The lead's message is already on the desk. The instant reply with two qualifying questions arrives as soon as the desk comes into view. Follow-up 1 is queued.

### Controls

- **Skip to the next follow-up:** brings in follow-ups at 2, 5 and 9 days.
- **Reply as {name}:**
  1. {name} answers the questions.
  2. The business replies, thanks them and offers Thursday at 10:30 am.
  3. The button becomes **Accept Thursday, 10:30 am**.
  4. Their acceptance appears, then the booked card unfolds (Thursday, 10:30 am, labelled example).
  5. Follow-ups stop.
- **Start over.**

### Labelling

*Example conversation. The businesses, times and wording are illustrative.*

---

## 3. The street: forest, pinned horizontal scroll

- Five filled, flat-colour SVG buildings that match the 3D town: forest-tone bodies, paper trims and lamplight windows. A mix: a house, a clinic, a shopfront, a townhouse and an office.
- An envelope carries the light along the street. As it reaches each building, the windows light up one by one and a pool of light settles at the door.
- Captions sit on solid forest under each building, at full contrast at every scroll position.
- Reduced motion: no pin; the buildings and captions stack, all lit.

**H2:** What happens when a lead comes in.

| Step | Copy |
|---|---|
| A lead comes in. | Someone gets in touch, at whatever hour suits them. |
| It gets a reply. | An email goes back straight away, while they're still thinking about it. |
| It gets qualified. | The AI asks qualifying questions, so you know who's serious before you spend time. |
| It gets followed up. | Steady follow-up emails keep the conversation going, so nobody goes cold because you were busy. |
| It gets booked. | When they're interested, they book an appointment. You turn up to the conversation. |

---

## 4. Dashboard: on paper

- A Brisq-branded product frame that looks like a tool someone opens every day, tagged "Example data".
- 12 example leads, mixed: mostly real estate, plus clinic and home-services leads. No lead sources (not confirmed yet).
- Filters: All / Needs you / Following up / Booked, with FLIP row animation when the filter changes.
- Selecting a row shows that lead's timeline (message received, reply sent, follow-ups, booked).
- Mobile: rows become a readable list, not a squashed table.
- **H2:** Every lead, in one place.
- **Body:** Each lead is tracked in Google Sheets, with a Brisq dashboard on top. You can see who has replied, who is being followed up, and who has booked.

---

## 5. Built for businesses that book appointments: forest

**H2:** Built for businesses that book appointments.

**Body:** Real estate is our first packaged offer. The same follow-up system can be set up for other businesses where a new lead turns into a booked appointment, such as a clinic booking routine check-ups or a home-services team booking visits.

Three short examples, each a plain sentence (no icon cards):
- **Real estate:** a buyer asks about a home, gets answers, and books a call.
- **Clinics:** someone asks about a routine check-up and books a time.
- **Home services:** someone needs a repair and books a visit.

---

## 6. Pricing: lamplight ground, ink text, USD only

**H2:** Realtor Engine, three ways to pay.

| Option | Price | Description |
|---|---|---|
| Flat | $2,000 a month | |
| Shared | $1,000 a month + $100 per booked appointment | "A lower fixed fee, with part of the cost tied to results." Never called the cheapest or best value. |
| Pay per booking | $0 a month + $200 per booked appointment | |

- A slider (0–25, starting at 6) drives three bars on one shared scale and names the option that costs the least. Shared is never the lowest on its own, so it is never named.
- At 10, all three cost $2,000, shown as a tie: "all three cost $2,000 a month".
- Button: Book a call.
- Under the plans: "Not in real estate? Book a call and we'll price it for your business."

---

## 7. Founder and questions: on paper

There's no photo. The section is a typographic layout: large serif initials "UM" with the lamplight dot, the note, and a signature line (Utkarsh Mallik, Founder, Brisq AI).

**H2:** You'll work with Utkarsh.

**Body:** "I build every system myself. The person you speak to on the call is the person who sets yours up."

### FAQ

The FAQ is an accordion with four questions.

1. **How does Brisq AI contact my leads?** By email. New leads get a reply straight away, then steady follow-up emails.
2. **Where are my leads tracked?** In Google Sheets, with a Brisq dashboard on top.
3. **What happens when a lead is interested?** They book an appointment with you.
4. **Do you only work with real estate?** No. Real estate is our first packaged offer, but the same follow-up system can be set up for other businesses that book appointments.

---

## 8. Closing: the town at sunrise

- The hero's own scene with a "sunrise" palette: pale sky, cream houses and a forest "b", with long soft shadows from one low sun. Built when the section gets near; it renders only while on screen, and only when scrolling moves it.
- **H2:** Let's answer your next lead.
- Button: Book a call.
- **Footer:** logo, Book a call link, © 2026 Brisq AI.

---

## Meta

- **Title:** Brisq AI | Lead follow-up systems
- **Description:** Brisq AI builds lead follow-up systems for businesses that run on appointments. New leads get an email reply straight away, then steady follow-up.
- Open Graph image and favicon from the "b" mark.

## Process

1. Build the hero.
2. Take Playwright screenshots at 1440 and 390, at 0/25/50/75/90/100% of the hero.
3. Critique, fix, then show.
4. Build the remaining sections one at a time with the same check.
5. Final pass on performance, mobile, accessibility and copy.
