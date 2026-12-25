import "./styles/hero.css";
import "./styles/demo.css";
import "./styles/street.css";
import "./styles/appointments.css";
import "./styles/video.css";
import "./styles/faq.css";
import "./styles/closing.css";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reduce, lenis, scrollToY, initCore } from "./core";
import { initHero } from "./hero/hero";
import { initDemo } from "./demo/demo";
import { initStreet } from "./street/street";
import { initAppointments } from "./sections/appointments";
import { initVideo } from "./sections/video";
import { initFaq } from "./sections/faq";
import { initClosing } from "./sections/closing";

/* Home: what Brisq AI is, what it builds, how it works, and Realtor Engine as the first offer. */
const hero = initHero({ reduce });
initAppointments({ reduce });
const street = initStreet({ reduce });
const video = initVideo({ reduce });
initFaq({ reduce });
initClosing({ reduce });
initCore();
initDemo({ reduce, scrollTo: scrollToY });

(window as unknown as { __brisq: unknown }).__brisq = { lenis, hero, street, video, ScrollTrigger };
