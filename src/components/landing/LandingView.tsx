"use client";

import { useEffect } from "react";
import { hit } from "@/lib/analytics";

/** Compte une arrivée (compteur maison `landing_vue`) à chaque chargement de la page d'arrivée. */
export function LandingView({ page }: { page: string }) {
  useEffect(() => {
    hit("landing_vue", page);
  }, [page]);
  return null;
}
