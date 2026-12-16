"use client";

import { useEffect, useRef, useState } from "react";
import { Solide } from "./formes";
import styles from "./scene.module.css";

const COULEURS = ["", "var(--color-bleu)", "var(--color-rouge)", "var(--color-jaune)"];

interface Props {
  /** Un fichier est en train d'être déposé. */
  depot?: boolean;
  /** Pendant l'analyse : nombre de formes allumées, de 0 à 3. */
  avancement?: number;
}

/**
 * Illustration décorative : un CV entouré des trois formes de l'application.
 * Elle suit la souris. La feuille se redresse pendant un glisser-déposer, puis
 * passe au premier plan pendant l'analyse.
 */
export function Scene({ depot = false, avancement }: Props) {
  const scene = useRef<HTMLDivElement>(null);
  const [affichee, setAffichee] = useState(false);

  // La pose d'analyse attend une image : la scène part du repos et s'anime.
  useEffect(() => {
    const image = requestAnimationFrame(() => setAffichee(true));
    return () => cancelAnimationFrame(image);
  }, []);

  useEffect(() => {
    function suivre({ pointerType, clientX, clientY }: PointerEvent) {
      if (pointerType !== "mouse") return;
      scene.current?.style.setProperty("--px", ((clientX / innerWidth) * 2 - 1).toFixed(3));
      scene.current?.style.setProperty("--py", ((clientY / innerHeight) * 2 - 1).toFixed(3));
    }
    addEventListener("pointermove", suivre);
    return () => removeEventListener("pointermove", suivre);
  }, []);

  const analyse = avancement !== undefined;
  const pose = depot ? styles.depot : analyse && affichee ? styles.analyse : "";
  const ligne = (width: string, forme = 0) => ({
    width,
    background: analyse && forme && avancement >= forme ? COULEURS[forme] : undefined,
  });
  const solide = (forme: number) => ({ opacity: analyse && avancement < forme ? 0.22 : 1 });

  return (
    <div ref={scene} className={`${styles.scene} ${pose}`} aria-hidden="true">
      <Solide categorie="competences" className={styles.disque} style={solide(1)} />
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
          <span style={ligne("96%", 2)} />
          <span style={ligne("70%", 2)} />
          <span className={styles.titre} style={{ width: "30%" }} />
          <span style={ligne("88%", 1)} />
          <span style={ligne("100%")} />
          <span style={ligne("62%", 3)} />
          <span style={ligne("92%", 1)} />
          <span style={ligne("48%")} />
          <span className={styles.titre} style={{ width: "36%" }} />
          <div className={styles.cases}>
            <span style={ligne("100%", 1)} />
            <span style={ligne("100%", 2)} />
            <span style={ligne("100%", 1)} />
          </div>
          <span style={ligne("80%", 3)} />
          <span style={ligne("56%", 3)} />
        </div>
        <div className={styles.balayage} />
      </div>
      <div className={styles.cube} style={solide(2)}>
        <Solide categorie="faiblesses" className={styles.solide} />
      </div>
      <div className={styles.pyramide} style={solide(3)}>
        <Solide categorie="ameliorations" className={styles.solide} />
      </div>
    </div>
  );
}
