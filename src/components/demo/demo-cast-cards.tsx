"use client";

import { motion } from "motion/react";
import { useI18n } from "@/components/i18n-provider";

const CAST = [
  { id: "papa", nameKey: "demo.cast.papaJi" as const, roleKey: "demo.cast.roleElder" as const },
  { id: "rohit", nameKey: "demo.cast.rohit" as const, roleKey: "demo.cast.roleSon" as const },
  { id: "neha", nameKey: "demo.cast.drNeha" as const, roleKey: "demo.cast.rolePhysio" as const },
] as const;

export function DemoCastCards() {
  const { t } = useI18n();
  return (
    <div className="grid gap-3 sm:grid-cols-3" data-testid="demo-cast-cards">
      {CAST.map((c, i) => (
        <motion.article
          key={c.id}
          className="rounded-lg border border-border bg-paper p-4 shadow-sm"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 28, delay: i * 0.06 }}
          whileHover={{ y: -2, transition: { duration: 0.15 } }}
          whileTap={{ scale: 0.98 }}
        >
          <p className="text-lg font-semibold text-ink">{t(c.nameKey)}</p>
          <p className="mt-1 text-small text-ink-2">{t(c.roleKey)}</p>
        </motion.article>
      ))}
    </div>
  );
}