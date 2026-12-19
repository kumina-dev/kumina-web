"use client";

import { useEffect, useRef } from "react";
import {
  getDriveProgress,
  subscribeDriveProgress,
} from "@/lib/drive/progress";
import { createDriveScene } from "@/lib/drive/scene";
import styles from "./Drive.module.css";

type DriveSceneProps = {
  stopCount: number;
};

export default function DriveScene({ stopCount }: DriveSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let scene: ReturnType<typeof createDriveScene>;
    try {
      scene = createDriveScene(container, { stopCount });
    } catch {
      // No WebGL: the CSS glow behind this element stays as the background.
      return;
    }

    scene.setProgress(getDriveProgress());
    const unsubscribe = subscribeDriveProgress(scene.setProgress);

    return () => {
      unsubscribe();
      scene.dispose();
    };
  }, [stopCount]);

  return <div ref={containerRef} className={styles.canvas} />;
}