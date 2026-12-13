"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { CAST } from "@/v4/contracts";
import { cn } from "@/lib/utils";

const PROGRAMS = [
  {
    name: "Morning Mobility",
    art: "/media/illustrations/move-seated-march@2x.webp",
    alt: "Illustration of seated marching exercise",
  },
  {
    name: "Gentle Knee Care",
    art: "/media/illustrations/move-ankle-circles@2x.webp",
    alt: "Illustration of gentle ankle circles",
  },
  {
    name: "Balance & Breathing",
    art: "/media/illustrations/move-breathing@2x.webp",
    alt: "Illustration of seated breathing exercise",
  },
] as const;

export function PhysioProgramsCard({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-full flex-col", className)}>
      <p className="font-mono text-caption font-semibold text-ink-3">Programs</p>
      <h3 className="mt-1 font-display text-title font-semibold">Physio-designed routines</h3>
      <p className="mt-2 text-small text-ink-2">
        Reviewed by {CAST.physio.name.en} — chair-safe, counted aloud on every rep.
      </p>
      <ul className="mt-4 grid flex-1 gap-3 sm:grid-cols-3">
        {PROGRAMS.map((prog, i) => (
          <motion.li
            key={prog.name}
            className="flex flex-col overflow-hidden rounded-lg border border-rule bg-paper-2"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="relative aspect-square bg-dhoop-300/40 p-3">
              <Image src={prog.art} alt={prog.alt} fill sizes="120px" className="object-contain p-2" />
            </div>
            <p className="px-3 py-2 text-caption font-semibold text-ink">{prog.name}</p>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}