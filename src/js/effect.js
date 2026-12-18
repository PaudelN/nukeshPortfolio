import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Typed from "typed.js";
clearProps: ("transform", gsap.registerPlugin(ScrollTrigger));

new Typed("#typed", {
  strings: [
    "Full-Stack Developer",
    "Laravel · FastAPI · React · Vue",
    "Learning Data Science and ML",
    "Based in Kathmandu, Nepal",
  ],
  typeSpeed: 45,
  backSpeed: 25,
  backDelay: 1600,
  loop: true,
});

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lenis = new Lenis({ anchors: { offset: -72 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  gsap.utils
    .toArray(
      ".block h2, .stats div, .why article, .journey li, .timeline > li, .proj-grid article, .docs article, .edu li, .contact-grid > *",
    )
    .forEach((el) =>
      gsap.from(el, {
        opacity: 0,
        y: 30,
        duration: 0.7,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      }),
    );

  gsap.to(".progress", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { scrub: 0.2, start: 0, end: "max" },
  });

  gsap.to(".hero-img", {
    yPercent: -8,
    ease: "none",
    scrollTrigger: { trigger: ".hero", scrub: true },
  });
}
