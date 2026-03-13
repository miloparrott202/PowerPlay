"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/store/gameStore";

function getDecadeImagePath(year: number): string {
  const decade = Math.floor(year / 10) * 10;
  const clamped = Math.max(1950, Math.min(2040, decade));
  return `/assets/decade_${clamped}.png`;
}

function getDecadeGradient(year: number): string {
  const decade = Math.floor(year / 10) * 10;
  const gradients: Record<number, string> = {
    1950: "from-amber-950/40 via-transparent to-transparent",
    1960: "from-sky-950/40 via-transparent to-transparent",
    1970: "from-orange-950/40 via-transparent to-transparent",
    1980: "from-fuchsia-950/40 via-transparent to-transparent",
    1990: "from-emerald-950/40 via-transparent to-transparent",
    2000: "from-blue-950/40 via-transparent to-transparent",
    2010: "from-green-950/40 via-transparent to-transparent",
    2020: "from-indigo-950/40 via-transparent to-transparent",
    2030: "from-cyan-950/40 via-transparent to-transparent",
    2040: "from-teal-950/30 via-transparent to-transparent",
  };
  const clamped = Math.max(1950, Math.min(2040, decade));
  return gradients[clamped] || gradients[1950];
}

export default function DecadeBackground({
  children,
}: {
  children: React.ReactNode;
}) {
  const year = useGameStore((s) => s.year);
  const [currentImage, setCurrentImage] = useState(getDecadeImagePath(year));
  const [nextImage, setNextImage] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    const newImage = getDecadeImagePath(year);
    if (newImage === currentImage) return;

    setNextImage(newImage);
    setTransitioning(true);

    const timer = setTimeout(() => {
      setCurrentImage(newImage);
      setNextImage(null);
      setTransitioning(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [year, currentImage]);

  const gradient = getDecadeGradient(year);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Current background image - no blur, high visibility */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1500"
        style={{
          backgroundImage: `url(${currentImage})`,
          opacity: transitioning ? 0 : 0.65,
        }}
      />

      {/* Incoming background image (crossfade) */}
      {nextImage && (
        <div
          className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1500"
          style={{
            backgroundImage: `url(${nextImage})`,
            opacity: transitioning ? 0.65 : 0,
          }}
        />
      )}

      {/* Light gradient on the left edge only (where the UI sits) */}
      <div
        className={`fixed inset-0 z-[1] bg-gradient-to-r ${gradient} transition-all duration-1500`}
      />

      {/* Subtle vignette for depth */}
      <div
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.4) 100%)",
        }}
      />

      {/* Subtle scanline effect */}
      <div
        className="fixed inset-0 z-[2] pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)",
        }}
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
