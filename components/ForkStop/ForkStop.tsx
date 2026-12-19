"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { requestTurn } from "@/lib/drive/progress";
import type { Dictionary } from "@/lib/i18n";
import styles from "./ForkStop.module.css";

type ForkStopProps = {
  dict: Dictionary["fork"];
  href: string;
};

export function ForkStop({ dict, href }: ForkStopProps) {
  const router = useRouter();

  const turn = async (event: MouseEvent<HTMLAnchorElement>) => {
    // Plain navigation without drive mode, or when opening in a new tab.
    const driving = document.documentElement.dataset.motion === "ok";
    if (!driving || event.metaKey || event.ctrlKey || event.shiftKey) return;

    event.preventDefault();
    document.documentElement.dataset.turning = "true";
    await requestTurn();
    router.push(href);
  };

  return (
    <section id="risteys" className={styles.section} aria-labelledby="fork-heading">
      <p className={styles.eyebrow}>
        {dict.eyebrow} <span aria-hidden="true">→</span>
      </p>
      <h2 id="fork-heading" className={styles.heading}>
        {dict.heading}
      </h2>
      <p className={styles.text}>{dict.text}</p>
      <Link href={href} className={styles.turn} onClick={turn}>
        {dict.turn} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
