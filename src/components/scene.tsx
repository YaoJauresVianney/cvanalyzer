"use client";

import { useEffect, useRef } from "react";
import styles from "./scene.module.css";

/**
 * Illustration décorative : un CV entouré des trois formes de l'application.
 * Elle suit la souris, et la feuille se redresse pendant un glisser-déposer.
 */
export function Scene({ depot = false }: { depot?: boolean }) {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function suivre({ pointerType, clientX, clientY }: PointerEvent) {
      if (pointerType !== "mouse") return;
      scene.current?.style.setProperty("--px", ((clientX / innerWidth) * 2 - 1).toFixed(3));
      scene.current?.style.setProperty("--py", ((clientY / innerHeight) * 2 - 1).toFixed(3));
    }
    addEventListener("pointermove", suivre);
    return () => removeEventListener("pointermove", suivre);
  }, []);

  return (
    <div ref={scene} className={`${styles.scene} ${depot ? styles.depot : ""}`} aria-hidden="true">
      <svg className={styles.disque} viewBox="0 0 100 100">
        <circle className="fill-bleu" cx="50" cy="50" r="48" />
        <path className="fill-bleu-fonce" d="M84 16A48.1 48.1 0 0 1 16 84A56 56 0 0 0 84 16z" />
      </svg>
      <div className={styles.barre} />
      <div className={styles.feuille}>
        <div className={styles.lignes}>
          <div className={styles.identite}>
            <svg viewBox="0 0 40 40">
              <path className="fill-voile" d="M0 0h40v40H0z" />
              <circle className="fill-encre" cx="20" cy="14" r="8" />
              <path className="fill-encre" d="M4 40a16 16 0 0 1 32 0z" />
            </svg>
            <div>
              <span className={styles.nom} style={{ width: "78%" }} />
              <span style={{ width: "52%" }} />
            </div>
          </div>
          <span style={{ width: "96%" }} />
          <span style={{ width: "70%" }} />
          <span className={styles.titre} style={{ width: "30%" }} />
          <span style={{ width: "88%" }} />
          <span style={{ width: "100%" }} />
          <span style={{ width: "62%" }} />
          <span style={{ width: "92%" }} />
          <span style={{ width: "48%" }} />
          <span className={styles.titre} style={{ width: "36%" }} />
          <div className={styles.cases}>
            <span />
            <span />
            <span />
          </div>
          <span style={{ width: "80%" }} />
          <span style={{ width: "56%" }} />
        </div>
      </div>
      <div className={styles.cube}>
        <svg className={styles.solide} viewBox="0 0 100 100">
          <path className="fill-rouge-clair" d="M50 3l42 23.5L50 50 8 26.5z" />
          <path className="fill-rouge" d="M8 26.5L50 50v48L8 74.5z" />
          <path className="fill-rouge-fonce" d="M92 26.5L50 50v48l42-23.5z" />
        </svg>
      </div>
      <div className={styles.pyramide}>
        <svg className={styles.solide} viewBox="0 0 100 100">
          <path className="fill-jaune" d="M50 5L5 78l54 18z" />
          <path className="fill-jaune-fonce" d="M50 5l9 91 36-23z" />
        </svg>
      </div>
    </div>
  );
}
