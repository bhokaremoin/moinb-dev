"use client";

import { useEffect, useRef, useState } from "react";

import type { BackgroundScene } from "./background-scene";

type Status = "loading" | "animated" | "still" | "unavailable";

/**
 * The place the home page is in: a sky above a planet, with a cable that runs from Jarvis's lab
 * past the `StationSpot`s of the page. Until it is drawn, or without WebGL, a plain sky shows.
 */
export function PageBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    const cableStart =
      document.querySelector<HTMLElement>("[data-cable-start]");
    if (!canvas || !cableStart) return;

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

    async function loadScene(target: HTMLCanvasElement, start: HTMLElement) {
      try {
        const { createBackgroundScene } = await import("./background-scene");
        if (isUnmounted) return;
        const stationSpots = [
          ...document.querySelectorAll<HTMLElement>("[data-station]"),
        ];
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

    void loadScene(canvas, cableStart);

    return () => {
      isUnmounted = true;
      window.removeEventListener("scroll", drawStill);
      scene?.dispose();
      scene = null;
    };
  }, []);

  return (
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
  );
}
