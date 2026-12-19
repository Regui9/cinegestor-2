import { gsap } from "gsap";

// Each column is a closed strip. Keep a single DOM node per film, including at the seam.
export function runGallery(view: HTMLElement, canvas: HTMLElement) {
  const items = Array.from(
    canvas.querySelectorAll<HTMLButtonElement>("button"),
  );
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const origin = 1000000;
  let base = 0;
  let frozen = false;
  const playhead = { y: 0 };
  let render = () => {};
  let reveal: (item: HTMLButtonElement) => void;
  const scrub = gsap.quickTo(playhead, "y", {
    duration: 0.58,
    ease: "power3.out",
    onUpdate: () => render(),
  });
  function syncScroll() {
    base = playhead.y;
    view.scrollTop = origin;
  }
  syncScroll();
  function layout() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const compact = width < 760;
    const lanes = Math.min(
      compact ? 2 : 3,
      Math.max(1, Math.floor(items.length / 4)),
    );
    const gap = compact ? 54 : Math.min(width * 0.076, height * 0.16);
    const lengths = Array<number>(lanes).fill(0);
    const tallest = Array<number>(lanes).fill(0);
    const positions = items.map((item, i) => {
      const lane = i % lanes;
      const row = Math.floor(i / lanes);
      const portrait = item.dataset.portrait === "true";
      const sizes = compact ? [42, 47] : [26, 34, 24];
      const x = compact ? [2, 51] : [3, 33, 73];
      const shrink = portrait ? (compact ? 5 : 6) : row % 2 ? 3 : 0;
      item.style.width = sizes[lane] - shrink + "%";
      item.style.left = x[lane] + (row % 2 ? shrink : shrink * 0.45) + "%";
      return { item, lane, frame: item.querySelector("img"), y: 0, h: 0 };
    });
    for (const entry of positions) {
      entry.y = lengths[entry.lane];
      entry.h = entry.item.offsetHeight;
      tallest[entry.lane] = Math.max(tallest[entry.lane], entry.h);
      lengths[entry.lane] += entry.h + gap;
    }
    const tracks = positions.map(({ item, frame, lane, y, h }) => {
      const speed = media.matches
        ? 1
        : (compact ? [0.86, 1.05] : [0.87, 1.07, 0.94])[lane];
      const start =
        (compact ? [0.06, 0.23] : [0.09, 0.24, -0.08])[lane] * height;
      const length = Math.max(lengths[lane], height + tallest[lane]);
      const wrap = gsap.utils.wrap(-h, length - h);
      const place = gsap.quickSetter(item, "y", "px");
      const shift = frame ? gsap.quickSetter(frame, "yPercent") : null;
      function top() {
        const value = y + start - playhead.y * speed;
        return wrap(value);
      }
      return {
        item,
        h,
        top,
        speed,
        paint() {
          const py = top();
          place(py);
          if (py + h < 0 || py > height) return;
          const progress = (py + h / 2) / (height + h);
          shift?.(media.matches ? 0 : (0.5 - progress) * 13);
        },
      };
    });
    render = () => tracks.forEach((track) => track.paint());
    reveal = (item) => {
      const t = tracks.find((t) => t.item === item);
      if (!t || (t.top() >= 0 && t.top() + t.h <= height)) return;
      scrub.tween.pause();
      playhead.y += (t.top() + (t.h - height) / 2) / t.speed;
      syncScroll();
      render();
    };
    render();
  }
  function scroll() {
    if (frozen) return;
    const y = base + view.scrollTop - origin;
    // Recenter native scrolling without changing the virtual position or losing momentum.
    if (Math.abs(view.scrollTop - origin) > origin * 0.8) {
      base = y;
      view.scrollTop = origin;
    }
    if (media.matches) {
      playhead.y = y;
      render();
    } else scrub(y);
  }
  function focus(e: FocusEvent) {
    if (
      !frozen &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(":focus-visible")
    )
      reveal(e.target);
  }
  function keys(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      view.scrollBy({
        top: (e.key === "ArrowDown" ? 1 : -1) * view.clientHeight * 0.32,
      });
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        items[
          gsap.utils.wrap(
            0,
            items.length,
            i < 0 ? 0 : i + (e.key === "ArrowRight" ? 1 : -1),
          )
        ];
      next.focus({ preventScroll: true });
      reveal(next);
    }
  }
  const resize = new ResizeObserver(layout);
  resize.observe(canvas);
  layout();
  media.addEventListener("change", layout);
  view.addEventListener("scroll", scroll);
  view.addEventListener("keydown", keys);
  canvas.addEventListener("focusin", focus);
  return {
    freeze() {
      frozen = true;
      scrub.tween.pause();
    },
    resume() {
      syncScroll();
      frozen = false;
    },
    destroy() {
      scrub.tween.kill();
      resize.disconnect();
      media.removeEventListener("change", layout);
      view.removeEventListener("scroll", scroll);
      view.removeEventListener("keydown", keys);
      canvas.removeEventListener("focusin", focus);
    },
  };
}
