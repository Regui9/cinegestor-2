"use client";

import { useEffect, useRef, useState } from "react";

type YouTube = {
  Player: new (
    iframe: HTMLIFrameElement,
    options: {
      events: {
        onError: (event: { data: number }) => void;
        onAutoplayBlocked: () => void;
        onStateChange: (event: { data: number }) => void;
      };
    },
  ) => { destroy(): void };
};

let pending: Promise<YouTube> | undefined;

// Load only after a viewer asks for playback. The iframe can also play
// independently if the browser blocks the extra JavaScript API.
function loadYouTube() {
  const host = window as Window & {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (!pending) {
    pending = new Promise<YouTube>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      host.onYouTubeIframeAPIReady = () => {
        if (host.YT?.Player) resolve(host.YT);
      };
      script.onerror = () => {
        script.remove();
        pending = undefined;
        reject(new Error("Player API unavailable"));
      };
      document.head.append(script);
    });
  }
  return pending;
}

const errors: Record<number, string> = {
  100: "This trailer has been removed or made private.",
  101: "The owner only allows playback on YouTube.",
  150: "The owner only allows playback on YouTube.",
  153: "YouTube could not verify this site's identity. Open the trailer on YouTube.",
};

export function Trailer({
  id,
  title,
  alternatives = [],
}: {
  id: string;
  title: string;
  alternatives?: string[];
}) {
  const ids = [...new Set([id, ...alternatives])].filter((value) =>
    /^[A-Za-z0-9_-]{11}$/.test(value),
  );
  const [index, select] = useState(0);
  const selected = ids[index];
  if (!selected) return <p role="status">Official trailer unavailable</p>;

  return (
    <>
      <Embed key={selected} id={selected} title={title} />
      {ids.length > 1 && (
        <button type="button" onClick={() => select((index + 1) % ids.length)}>
          Next official trailer ({index + 1}/{ids.length})
        </button>
      )}{" "}
      <a
        href={`https://www.youtube.com/watch?v=${selected}`}
        target="_blank"
        rel="noopener"
      >
        Watch on YouTube ↗
      </a>
    </>
  );
}

function Embed({ id, title }: { id: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [message, report] = useState("");
  useEffect(() => {
    let disposed = false;
    let player: InstanceType<YouTube["Player"]> | undefined;
    loadYouTube()
      .then((api) => {
        if (disposed || !frame.current) return;
        player = new api.Player(frame.current, {
          events: {
            onError: ({ data }) =>
              report(
                errors[data] ?? "This video cannot play here. Try YouTube.",
              ),
            onAutoplayBlocked: () =>
              report("Press Play in the YouTube player to start."),
            onStateChange: ({ data }) => {
              if (data === 1) report("");
            },
          },
        });
      })
      .catch(() => {
        if (!disposed) report("Use the player controls or open YouTube.");
      });
    return () => {
      disposed = true;
      player?.destroy();
    };
  }, []);

  // This component is only mounted by an explicit action in the browser.
  const params = new URLSearchParams({
    autoplay: "1",
    playsinline: "1",
    enablejsapi: "1",
    origin: window.location.origin,
  });
  return (
    <>
      <iframe
        ref={frame}
        title={title + " official trailer"}
        src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      {message && <p role="status">{message}</p>}
    </>
  );
}
