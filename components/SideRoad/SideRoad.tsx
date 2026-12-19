"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import styles from "./SideRoad.module.css";

const DriveScene = dynamic(() => import("@/components/Drive/DriveScene"), {
  ssr: false,
});

/** Fixed background for the services page: the blue side road, driving itself. */
export function SideRoad() {
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    // Arriving here mid-turn: the fade-out is over.
    delete document.documentElement.dataset.turning;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setMoving(!query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  return (
    <div className={styles.background} aria-hidden="true">
      {moving && <DriveScene stopCount={1} variant="side" />}
    </div>
  );
}
