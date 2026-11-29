"use client";

import Image from "next/image";
import { useEffect, useState, type JSX } from "react";

export function DocsImageLightbox({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption?: string;
}): JSX.Element {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  return (
    <>
      <div className="dap-img-wrap">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="dap-img-btn"
          aria-label={`Expand screenshot: ${alt}`}
        >
          <Image
            src={src}
            alt={alt}
            width={1440}
            height={900}
            style={{ width: "100%", height: "auto" }}
            unoptimized
          />
          <span className="dap-img-zoom-pill">Click to zoom</span>
        </button>
        {caption && <div className="dap-img-caption">{caption}</div>}
      </div>

      {zoomed && (
        <div
          className="dil-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            className="dil-close"
            onClick={() => setZoomed(false)}
            aria-label="Close expanded screenshot"
          >
            ✕
          </button>
          <div className="dil-stage" onClick={(e) => e.stopPropagation()}>
            <Image
              src={src}
              alt={alt}
              width={1440}
              height={900}
              className="dil-img"
              unoptimized
            />
            {caption && <p className="dil-caption">{caption}</p>}
          </div>
        </div>
      )}
    </>
  );
}
