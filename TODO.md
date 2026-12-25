# Open items

These are kept out of the copy until they are confirmed.

- [ ] **Lead sources.** Which sources does it connect to (website forms, portals)? This is left out of the copy.
- [ ] **Qualifying questions.** Are the qualifying questions set per agent? This is left out of the copy.
- [ ] **Sending address.** Do emails send from the agent's own address? This is left out of the copy.
- [ ] **Founder photo.** Optional. The founder section is designed to work without one.
- [ ] **Open Graph image.** Render the final image from the finished hero scene.
- [ ] **Domain.** Confirm the canonical URL is https://brisqai.in.
- [ ] **Icons and share image.** Generate `og.png` (1200×630), `favicon-32.png` and `apple-touch-icon.png`. `index.html` already links to them. Do this in the final pass.
- [ ] **Real-device testing.** Test on a real mid-range laptop and a real phone. Desktop frame rate was fixed on 25 Dec 2026: the bloom pass, the spot light and two point lights were removed, and their warmth is now painted on. A production build at 1440×900 now reads 69–86fps through the hero, and 57fps in the tunnel; it was 27–29fps before. That was measured in Chromium on this machine, so real hardware still needs checking.

- [ ] **Sunrise fallback picture.** public/sunrise.svg is a simple flat drawing that only shows if WebGL fails. Replace it with a proper still of the sunrise scene in the final pass.
- [ ] **Founder details.** The founder section uses "Founder, Brisq AI" as the title under the name. Confirm the wording.
