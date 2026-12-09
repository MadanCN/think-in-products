"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { imgProps } from "@/lib/img";
import type { GalleryBlock } from "@/lib/types";
import { CreditLine } from "./Extras";

// How many pictures the mosaic shows before the rest go behind "+N".
const SHOWN = 3;

export const widthStyle = (width?: number) =>
  width && width < 100 ? { maxWidth: `${Math.max(20, width)}%`, marginLeft: "auto", marginRight: "auto" } : undefined;

export function Gallery({ block }: { block: GalleryBlock }) {
  const images = block.images.filter((i) => i.src);
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  const shown = images.slice(0, SHOWN);
  const more = images.length - shown.length;
  const layout = shown.length === 1 ? "one" : shown.length === 2 ? "two" : "three";

  return (
    <figure className="gallery" style={widthStyle(block.width)}>
      <div className={`gallery-grid g-${layout}`}>
        {shown.map((img, i) => (
          <button
            key={img.id}
            type="button"
            className="gallery-tile"
            onClick={() => setOpen(i)}
            aria-label={`Open picture ${i + 1} of ${images.length}${img.alt ? `: ${img.alt}` : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...imgProps(img.src, { sizes: i === 0 ? "(max-width: 760px) 100vw, 640px" : "(max-width: 760px) 50vw, 360px", max: 1200 })} alt={img.alt} loading="lazy" decoding="async" />
            {i === shown.length - 1 && more > 0 ? <span className="gallery-more" aria-hidden="true">+{more}</span> : null}
          </button>
        ))}
        {images.length > 1 ? (
          <span className="gallery-count" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="1.5" y="4.5" width="10" height="10" rx="2" /><path d="M4.5 1.5h8a2 2 0 0 1 2 2v8" /></svg>
            {images.length}
          </span>
        ) : null}
      </div>
      {block.caption || block.credit ? (
        <figcaption>
          {block.caption}
          <CreditLine credit={block.credit} creditUrl={block.creditUrl} />
        </figcaption>
      ) : null}
      {open !== null ? <Lightbox block={{ ...block, images }} start={open} onClose={() => setOpen(null)} /> : null}
    </figure>
  );
}

function Lightbox({ block, start, onClose }: { block: GalleryBlock; start: number; onClose: () => void }) {
  const { images } = block;
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((n) => (n + d + images.length) % images.length), [images.length]);
  const img = images[i];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.showModal();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  // Load the neighbours early so flipping feels instant.
  useEffect(() => {
    for (const d of [1, -1]) {
      const n = images[(i + d + images.length) % images.length];
      if (n) new Image().src = imgProps(n.src, { max: 1920 }).src;
    }
  }, [i, images]);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={`Pictures, ${i + 1} of ${images.length}`}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains("lb-stage")) ref.current?.close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="lb-top">
        <span className="lb-count" aria-live="polite">
          {i + 1} / {images.length}
        </span>
        <button type="button" className="lb-btn lb-close" onClick={() => ref.current?.close()} aria-label="Close" autoFocus>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="lb-stage">
        {images.length > 1 ? (
          <button type="button" className="lb-btn lb-prev" onClick={() => go(-1)} aria-label="Previous picture">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        ) : null}
        <figure className="lb-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={img.id} {...imgProps(img.src, { sizes: "100vw", max: 1920 })} alt={img.alt} />
          {img.caption || img.credit ? (
            <figcaption>
              {img.caption}
              <CreditLine credit={img.credit} creditUrl={img.creditUrl} />
            </figcaption>
          ) : null}
        </figure>
        {images.length > 1 ? (
          <button type="button" className="lb-btn lb-next" onClick={() => go(1)} aria-label="Next picture">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="lb-thumbs" role="group" aria-label="All pictures">
          {images.map((t, n) => (
            <button key={t.id} type="button" className="lb-thumb" aria-current={n === i ? "true" : undefined} aria-label={`Picture ${n + 1}`} onClick={() => setI(n)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...imgProps(t.src, { sizes: "80px", max: 640 })} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </dialog>
  );
}
