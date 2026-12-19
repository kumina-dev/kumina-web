"use client";

import { useEffect, useRef } from "react";
import {
  getDriveProgress,
  setTurnHandler,
  subscribeDriveProgress,
} from "@/lib/drive/progress";
import { createDriveScene, type DriveSceneOptions } from "@/lib/drive/scene";
import styles from "./Drive.module.css";

export default function DriveScene({
  stopCount,
  variant,
  forkStop,
}: DriveSceneOptions) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let scene: ReturnType<typeof createDriveScene>;
    try {
      scene = createDriveScene(container, { stopCount, variant, forkStop });
    } catch {
      // No WebGL: the CSS glow behind this element stays as the background.
      return;
    }

    scene.setProgress(getDriveProgress());
    const unsubscribe = subscribeDriveProgress(scene.setProgress);
    const clearTurn = setTurnHandler(scene.turn);

    return () => {
      unsubscribe();
      clearTurn();
      scene.dispose();
    };
  }, [stopCount, variant, forkStop]);

  return <div ref={containerRef} className={styles.canvas} />;
}
