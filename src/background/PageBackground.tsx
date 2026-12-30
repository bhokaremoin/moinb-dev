"use client";

import { useEffect, useRef, useState } from "react";

import type { BackgroundScene } from "./background-scene";

type Status = "loading" | "animated" | "still" | "unavailable";

/**
 * The place a page is in: a sky above a planet, with a cable that runs from the page's `CableStart`
 * past its `StationSpot`s. Until it is drawn, or without WebGL, a plain sky shows.
 */
export function PageBackground({ children }: { children: React.ReactNode }) {
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    const page = pageRef.current;
    // Next.js keeps the previous page hidden in the document, so look only inside this one.
    const cableStart = page?.querySelector<HTMLElement>("[data-cable-start]");
    if (!canvas || !page || !cableStart) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let scene: BackgroundScene | null = null;
    let isUnmounted = false;

    function drawStill() {
      scene?.drawStill();
    }

    function giveUp() {
      scene?.dispose();
      scene = null;
      setStatus("unavailable");
    }

    async function loadScene(
      target: HTMLCanvasElement,
      start: HTMLElement,
      stationSpots: HTMLElement[],
    ) {
      try {
        const { createBackgroundScene } = await import("./background-scene");
        if (isUnmounted) return;
        scene = createBackgroundScene(
          target,
          { cableStart: start, stationSpots },
          giveUp,
        );
        if (prefersReducedMotion) {
          drawStill();
          window.addEventListener("scroll", drawStill, { passive: true });
          setStatus("still");
          return;
        }
        scene.play();
        setStatus("animated");
      } catch (error) {
        // The background is decoration: the page is complete without it.
        console.warn("The 3D background could not start.", error);
        if (!isUnmounted) giveUp();
      }
    }

    void loadScene(canvas, cableStart, [
      ...page.querySelectorAll<HTMLElement>("[data-station]"),
    ]);

    return () => {
      isUnmounted = true;
      window.removeEventListener("scroll", drawStill);
      scene?.dispose();
      scene = null;
    };
  }, []);

  return (
    <div ref={pageRef}>
      <div
        aria-hidden="true"
        className="plain-sky pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh"
      >
        {status !== "unavailable" && (
          <canvas
            ref={canvasRef}
            data-testid="page-background"
            data-status={status}
            className={`size-full transition-opacity duration-700 ${
              status === "loading" ? "opacity-0" : "opacity-100"
            }`}
          />
        )}
      </div>
      {children}
    </div>
  );
}
