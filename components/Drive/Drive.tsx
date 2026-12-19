"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { setDriveProgress } from "@/lib/drive/progress";
import styles from "./Drive.module.css";

// three.js is loaded only in drive mode, never on the server.
const DriveScene = dynamic(() => import("./DriveScene"), { ssr: false });

export type DriveStop = {
  id: string;
  group: string;
  /** The side road to the services page branches off at this stop. */
  fork?: boolean;
};

export type DriveGroup = {
  id: string;
  label: string;
};

type DriveProps = {
  stops: DriveStop[];
  groups: DriveGroup[];
  labels: { nav: string; hint: string; km: string };
  locale: string;
  children: ReactNode;
};

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

/**
 * How a stop looks when it is d stops away: positive d = still ahead, so it
 * waits small and blurred down by the horizon; negative d = already passed,
 * so it grows and rushes past the camera.
 */
function stopStyle(d: number) {
  if (d >= 0) {
    const ahead = Math.min(d, 1.2);
    return {
      opacity: clamp(1 - (d - 0.1) * 1.8),
      scale: 1 - ahead * 0.55,
      y: ahead * 24,
      blur: ahead * 10,
    };
  }
  const passed = -d;
  return {
    opacity: clamp(1 - passed * 2.5),
    scale: 1 + passed * 0.6,
    y: -passed * 10,
    blur: passed * 6,
  };
}

const motionQuery = "(prefers-reduced-motion: reduce)";

export function Drive({ stops, groups, labels, locale, children }: DriveProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const kmRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const [driving, setDriving] = useState(false);
  const [activeGroup, setActiveGroup] = useState(stops[0]?.group);
  const forkIndex = stops.findIndex((stop) => stop.fork);

  const indexFor = useCallback(
    (hash: string) => {
      const exact = stops.findIndex((stop) => stop.id === hash);
      return exact >= 0
        ? exact
        : stops.findIndex((stop) => stop.group === hash);
    },
    [stops],
  );

  const scrollToStop = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      if (!track) return;
      if (!driving) {
        document.getElementById(stops[index].id)?.scrollIntoView({ behavior });
        return;
      }
      const top =
        window.scrollY +
        track.getBoundingClientRect().top +
        index * window.innerHeight;
      window.scrollTo({ top, behavior });
    },
    [driving, stops],
  );

  // Drive mode is on only when the visitor hasn't asked for reduced motion.
  useEffect(() => {
    const query = window.matchMedia(motionQuery);
    // Coming back from the side road: undo the fade-out of the turn.
    delete document.documentElement.dataset.turning;
    const apply = () => {
      const on = !query.matches;
      document.documentElement.dataset.motion = on ? "ok" : "reduce";
      setDriving(on);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const elements = stopRefs.current;

    if (!driving) {
      elements.forEach((element) => {
        if (!element) return;
        element.inert = false;
        element.style.removeProperty("opacity");
        element.style.removeProperty("transform");
        element.style.removeProperty("filter");
      });
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const track = trackRef.current;
      if (!track) return;

      const viewport = window.innerHeight;
      const progress = clamp(
        -track.getBoundingClientRect().top / viewport,
        0,
        stops.length - 1,
      );
      setDriveProgress(progress);
      track.style.setProperty(
        "--route",
        String(stops.length > 1 ? progress / (stops.length - 1) : 0),
      );

      elements.forEach((element, index) => {
        if (!element) return;
        const d = index - progress;
        element.inert = Math.abs(d) > 0.5;
        if (Math.abs(d) > 1.3) return;
        const { opacity, scale, y, blur } = stopStyle(d);
        element.style.opacity = opacity.toFixed(3);
        element.style.transform = `translate3d(0, ${y.toFixed(2)}svh, 0) scale(${scale.toFixed(3)})`;
        element.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none";
      });

      setActiveGroup(stops[Math.round(progress)].group);

      if (kmRef.current) {
        kmRef.current.textContent = (progress * 1.4).toLocaleString(locale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        });
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = String(clamp(1 - progress * 3));
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [driving, locale, stops]);

  // Opening the page with #projektit etc. jumps straight to that stop.
  useEffect(() => {
    if (!driving) return;
    const index = indexFor(window.location.hash.slice(1));
    if (index > 0) scrollToStop(index, "instant");
  }, [driving, indexFor, scrollToStop]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest('a[href^="#"]');
    if (!link || !driving) return;
    const hash = link.getAttribute("href")!.slice(1);
    const index = indexFor(hash);
    if (index < 0) return;
    event.preventDefault();
    history.replaceState(null, "", `#${hash}`);
    scrollToStop(index);
  };

  return (
    <div className={styles.drive} onClick={handleClick}>
      <div
        ref={trackRef}
        className={styles.track}
        style={{ "--stops": stops.length } as CSSProperties}
      >
        <div className={styles.stage}>
          <div className={styles.scene} aria-hidden="true">
            {driving && (
              <DriveScene
                stopCount={stops.length}
                forkStop={forkIndex >= 0 ? forkIndex : undefined}
              />
            )}
          </div>

          {Children.toArray(children).map((child, index) => (
            <div
              key={stops[index].id}
              ref={(element) => {
                stopRefs.current[index] = element;
              }}
              className={styles.stop}
            >
              {child}
            </div>
          ))}

          <nav aria-label={labels.nav} className={styles.route}>
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={styles.routeStop}
                aria-current={group.id === activeGroup ? "step" : undefined}
                onClick={() => scrollToStop(indexFor(group.id))}
              >
                {group.label}
              </button>
            ))}
          </nav>

          <p className={styles.km} aria-hidden="true">
            <span ref={kmRef} className={styles.kmValue}>
              0
            </span>
            {labels.km}
          </p>

          <p ref={hintRef} className={styles.hint} aria-hidden="true">
            {labels.hint} ↓
          </p>
        </div>
      </div>
    </div>
  );
}
