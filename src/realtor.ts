import "./styles/hero.css";
import "./styles/demo.css";
import "./styles/street.css";
import "./styles/dashboard.css";
import "./styles/video.css";
import "./styles/pricing.css";
import "./styles/faq.css";
import "./styles/closing.css";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reduce, lenis, scrollToY, initCore } from "./core";
import { initDemo } from "./demo/demo";
import { initStreet } from "./street/street";
import { initDashboard } from "./dashboard/dashboard";
import { initVideo } from "./sections/video";
import { initPricing } from "./sections/pricing";
import { initFaq } from "./sections/faq";
import { initClosing } from "./sections/closing";

/* Realtor Engine: for agents arriving from a message or an email. No 3D up top, so it loads fast. */
const video = initVideo({ reduce });
const street = initStreet({ reduce });
initDashboard({ reduce });
initPricing({ reduce });
initFaq({ reduce });
initClosing({ reduce });
initCore();
initDemo({ reduce, scrollTo: scrollToY });

(window as unknown as { __brisq: unknown }).__brisq = { lenis, street, video, ScrollTrigger };
