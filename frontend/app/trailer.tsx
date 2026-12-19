"use client";

// Only mounted after the viewer requests playback. Keep the direct link
// available even if the browser blocks the embed or YouTube limits playback.
export function Trailer({ id, title }: { id: string; title: string }) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id))
    return <p role="status">Official trailer unavailable</p>;

  return (
    <>
      <iframe
        title={title + " official trailer"}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <a
        href={`https://www.youtube.com/watch?v=${id}`}
        target="_blank"
        rel="noopener"
      >
        Watch on YouTube ↗
      </a>
    </>
  );
}
