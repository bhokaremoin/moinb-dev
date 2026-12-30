"use client";

import { useEffect, useRef, useState } from "react";

import type { MiniatureScene } from "./miniature-scene";

type Status = "loading" | "animated" | "still" | "unavailable";

const VISIBLE_SHARE_TO_START = 0.35;

/**
 * A 3D miniature of Jarvis, Moin's AI agent, that waves hello, then works in a lab.
 * three.js is imported only once the miniature is on screen, so it never delays the hero text.
 */
export function HeroMiniature({ greeting }: { greeting: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MiniatureScene | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [isGreeting, setIsGreeting] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let isUnmounted = false;
    let isOnScreen = false;
    let hasStartedLoading = false;

    function giveUp() {
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setStatus("unavailable");
    }

    async function loadScene(target: HTMLCanvasElement) {
      try {
        const { createMiniatureScene } = await import("./miniature-scene");
        if (isUnmounted) return;
        const scene = createMiniatureScene(target, {
          onGreetingChange: setIsGreeting,
          onContextLost: giveUp,
        });
        sceneRef.current = scene;
        if (prefersReducedMotion) {
          scene.drawStill();
          setIsGreeting(true);
          setStatus("still");
          return;
        }
        if (isOnScreen) scene.play();
        setStatus("animated");
      } catch (error) {
        // The miniature is decoration: without WebGL the hero is complete as text.
        console.warn("The 3D miniature could not start.", error);
        if (!isUnmounted) giveUp();
      }
    }

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting;
        if (isOnScreen && !hasStartedLoading) {
          hasStartedLoading = true;
          void loadScene(canvas);
        } else if (isOnScreen && !prefersReducedMotion) {
          sceneRef.current?.play();
        } else {
          sceneRef.current?.pause();
        }
      },
      { threshold: VISIBLE_SHARE_TO_START },
    );
    visibilityObserver.observe(canvas);

    return () => {
      isUnmounted = true;
      visibilityObserver.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  if (status === "unavailable") return null;

  return (
    <div
      data-status={status}
      className="relative isolate mx-[calc(50%-50vw)] h-[390px] sm:mx-0 sm:h-[560px] lg:-mx-[clamp(0px,50vw_-_560px,120px)] lg:h-[clamp(520px,100svh_-_150px,660px)]"
    >
      <p
        aria-hidden="true"
        className={`bg-surface border-line absolute top-[17%] left-1/2 z-10 -translate-x-1/2 rounded-2xl rounded-br-sm border px-4 py-2 text-[0.95rem] font-medium whitespace-nowrap shadow-sm transition duration-300 ${
          isGreeting ? "opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        {greeting}
      </p>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A 3D miniature of Jarvis, Moin's AI agent, working in a lab with three monitors, server racks and holograms"
        className={`size-full transition-opacity duration-500 ${
          status === "loading" ? "opacity-0" : "opacity-100"
        }`}
      />
      {status === "animated" && (
        <button
          type="button"
          aria-label="Wave hello again"
          onClick={() => sceneRef.current?.greetAgain()}
          className="absolute inset-y-[10%] left-1/2 w-[min(100%,400px)] -translate-x-1/2 cursor-pointer rounded-2xl"
        />
      )}
    </div>
  );
}
