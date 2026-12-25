# Open items

These are kept out of the copy until they are confirmed.

- [ ] **Lead sources.** Which sources does it connect to (website forms, portals)? This is left out of the copy.
- [ ] **Qualifying questions.** Are the qualifying questions set per agent? This is left out of the copy.
- [ ] **Sending address.** Do emails send from the agent's own address? This is left out of the copy.
- [ ] **Open Graph image.** Render the final image from the finished hero scene.
- [ ] **Domain.** Confirm the canonical URL is https://brisqai.in.
- [x] **Icons and share images.** `og.png`, `og-realtor-engine.png` (1200×630), `favicon-32.png` and `apple-touch-icon.png` are in `public/`; `node scripts/share-images.mjs` re-renders them.
- [ ] **Real-device testing.** Test on a real mid-range laptop and a real phone. Desktop frame rate was fixed on 25 Dec 2026: the bloom pass, the spot light and two point lights were removed, and their warmth is now painted on. A production build at 1440×900 now reads 69–86fps through the hero, and 57fps in the tunnel; it was 27–29fps before. That was measured in Chromium on this machine, so real hardware still needs checking.

- [ ] **Sunrise fallback picture.** public/sunrise.svg is a simple flat drawing that only shows if WebGL fails. Replace it with a proper still of the sunrise scene in the final pass.

## Two-page restructure (25 Dec 2026)

- [x] **Video files.** Added 25 Dec 2026 from Realtor_Engine_demo_landscape.mp4 (1920×1080, 47.8 s). The 1080 file is the original, rearranged to start playing sooner (12.2 MB). The 720 file is re-encoded for phones (4.1 MB). The poster is the frame at 21 s, showing the reply email. The window is filled with #070906, the video's own background colour (it isn't #0E261B), so it has no visible edge.
- [ ] **Video wording vs. the site's rules.** The video says "New enquiry" and "Book the viewing"; shows Gmail, Google Calendar, Google Sheets and Google review icons; has a "Deal closed → Ask for review" step; names "Website form" and "Property portal" as lead sources; and is set at 9:47 PM while the site says 11:47 pm. Decide whether to re-cut the video or accept these.
- [ ] **Hosting.** Tell us which host serves brisqai.in. Netlify and Cloudflare Pages read `public/_redirects`; Vercel reads `vercel.json`; GitHub Pages and S3 website hosting add the slash themselves. Turn off any "single-page app" fallback that serves `index.html` for every path. After deploying, check that `https://brisqai.in/realtor-engine` lands on the Realtor Engine page. Share previews only show once `og.png` is live at that address.
