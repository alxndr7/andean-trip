"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

interface MediaImageProps {
  alt: string;
  src: string;
  width: number;
  height: number;
  className?: string;
  fallbackLabel?: string;
  fallbackIcon?: string;
  priority?: boolean;
  sizes?: string;
}

export function MediaImage({
  alt,
  src,
  width,
  height,
  className,
  fallbackLabel,
  fallbackIcon = "Stay",
  priority,
  sizes
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        aria-label={alt}
        className={["media-fallback", className].filter(Boolean).join(" ")}
        role="img"
      >
        <span className="media-fallback-icon">{fallbackIcon}</span>
        <span className="media-fallback-label">{fallbackLabel ?? alt}</span>
      </div>
    );
  }

  return (
    <Image
      alt={alt}
      className={className}
      height={height}
      onError={() => setFailed(true)}
      priority={priority}
      sizes={sizes}
      src={src}
      width={width}
    />
  );
}
