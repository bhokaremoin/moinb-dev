"use client";

import { useEffect, useRef, useState } from "react";

import type { BackgroundScene } from "./background-scene";

type Status = "loading" | "animated" | "still" | "unavailable";

/**
 * Large, dimmed 3D objects behind the home page that move as the visitor scrolls: a graphics card
 * beside the experience and a rocket launch above the contact box.
 */
export function PageBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    const experience = document.getElementById("about");
    const contact = document.getElementById("contact");
    if (!canvas || !experience || !contact) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let scene: BackgroundScene | null = null;
    let isUnmounted = false;
    let hasStartedLoading = false;
    const sectionsOnScreen = new Set<Element>();

    function drawStill() {
      scene?.drawStill();
    }

    function giveUp() {
      scene?.dispose();
      scene = null;
      setStatus("unavailable");
    }

    function playWhileOnScreen() {
      if (prefersReducedMotion) return;
      if (sectionsOnScreen.size > 0) scene?.play();
      else scene?.pause();
    }

    async function loadScene(
      target: HTMLCanvasElement,
      sections: { experience: HTMLElement; contact: HTMLElement },
    ) {
      try {
        const { createBackgroundScene } = await import("./background-scene");
        if (isUnmounted) return;
        scene = createBackgroundScene(target, sections, giveUp);
        if (prefersReducedMotion) {
          drawStill();
          window.addEventListener("scroll", drawStill, { passive: true });
          window.addEventListener("resize", drawStill);
          setStatus("still");
          return;
        }
        playWhileOnScreen();
        setStatus("animated");
      } catch (error) {
        // The background is decoration: the page is complete without it.
        console.warn("The 3D background could not start.", error);
        if (!isUnmounted) giveUp();
      }
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) sectionsOnScreen.add(entry.target);
          else sectionsOnScreen.delete(entry.target);
        }
        if (sectionsOnScreen.size > 0 && !hasStartedLoading) {
          hasStartedLoading = true;
          void loadScene(canvas, { experience, contact });
        }
        playWhileOnScreen();
      },
      // The rocket stands above the contact box, so it is in view before the box is.
      { rootMargin: "50% 0px" },
    );
    visibilityObserver.observe(experience);
    visibilityObserver.observe(contact);

    return () => {
      isUnmounted = true;
      visibilityObserver.disconnect();
      window.removeEventListener("scroll", drawStill);
      window.removeEventListener("resize", drawStill);
      scene?.dispose();
      scene = null;
    };
  }, []);

  if (status === "unavailable") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="page-background"
      data-status={status}
      className={`pointer-events-none fixed inset-0 -z-10 h-lvh w-full transition-opacity duration-700 ${
        status === "loading"
          ? "opacity-0"
          : "opacity-(--background-objects-opacity)"
      }`}
    />
  );
}
