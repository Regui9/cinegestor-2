import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s from "./air.module.css";

gsap.registerPlugin(ScrollTrigger);

// CSS sticky owns the viewport. The timeline only animates its contents.
export function mountCamera(
  track: HTMLElement,
  showRemote: (visible: boolean) => void,
) {
  const find = (name: string) =>
    track.querySelector<HTMLElement>("." + s[name])!;
  const studio = find("studio"),
    set = find("set"),
    rim = find("rim"),
    glass = find("glass");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let context: gsap.Context | undefined;
  const panel = find("panel");
  let remote = false;
  function controls(next: boolean) {
    if (remote === next) return;
    remote = next;
    showRemote(next);
  }
  function build() {
    context?.revert();
    if (reduced.matches) {
      panel.inert = false;
      controls(false);
      return;
    }
    const w = studio.clientWidth,
      h = studio.clientHeight;
    const portrait = matchMedia(
      "(max-width:740px) and (orientation:portrait)",
    ).matches;
    const width = set.offsetWidth;
    const scale = Math.min(
      portrait ? 1.22 : 1.52,
      w / glass.offsetWidth,
      h / glass.offsetHeight,
    );
    // Once the lens is square to the tube, grow the glass itself so text and
    // imagery retain their proportions even on very wide or tall displays.
    const x = scale * (width / 2 - rim.offsetLeft - rim.offsetWidth / 2);
    const y =
      scale * (set.offsetHeight / 2 - rim.offsetTop - rim.offsetHeight / 2);
    context = gsap.context(() => {
      gsap.set(glass, { width: glass.offsetWidth, height: glass.offsetHeight });
      const tl = gsap.timeline({
        defaults: { ease: "sine.inOut" },
        onUpdate() {
          controls(tl.progress() > 0.65);
          const covered = tl.progress() > 0.79;
          if (panel.inert !== covered) panel.inert = covered;
        },
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.36,
        },
      });
      tl.fromTo(
        set,
        {
          x: portrait ? 0 : -0.02 * width,
          rotationX: portrait ? -2 : -6,
          rotationY: portrait ? -8 : -18,
          scale: 1,
        },
        {
          x: 0,
          rotationX: -3,
          rotationY: portrait ? -5 : -13,
          scale: 1.045,
          duration: 15,
          ease: "sine.in",
        },
        0,
      )
        .to(
          set,
          {
            scale: portrait ? 1.09 : 1.14,
            rotationX: 0,
            rotationY: -4,
            duration: 20,
          },
          15,
        )
        .to(
          set,
          {
            x: portrait ? 0 : -width * 0.095,
            y: portrait ? -h * 0.09 : -h * 0.018,
            rotationY: portrait ? 0 : 9,
            rotationX: portrait ? 6 : 1,
            scale: portrait ? 1.18 : 1.33,
            duration: 20,
          },
          35,
        )
        .to(set, { x, y, scale, rotationY: 0, rotationX: 0, duration: 20 }, 55)
        .to(
          glass,
          {
            width: w / scale + 2,
            height: h / scale + 2,
            borderRadius: 0,
            duration: 22,
          },
          68,
        )
        .to(
          find("desk"),
          { yPercent: 45, opacity: 0.2, duration: 62, ease: "power1.in" },
          0,
        )
        .to(
          find("broadcast"),
          { autoAlpha: 0, yPercent: -45, duration: 14 },
          32,
        )
        .to(find("guide"), { autoAlpha: 0, duration: 8 }, 51)
        .to(find("strip"), { autoAlpha: 1, y: 0, duration: 10 }, 90);
      controls(tl.progress() > 0.65);
    }, track);
  }
  build();
  const resize = new ResizeObserver(build);
  resize.observe(studio);
  reduced.addEventListener("change", build);
  return () => {
    resize.disconnect();
    reduced.removeEventListener("change", build);
    context?.revert();
  };
}
