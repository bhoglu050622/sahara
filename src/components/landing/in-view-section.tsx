"use client";

import type { ReactNode } from "react";
import { useInView } from "@/lib/client/use-in-view";
import { useReducedMotion } from "@/lib/client/use-reduced-motion";
import { cn } from "@/lib/utils";

export function InViewSection({
  children,
  className,
  as: Tag = "section",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div";
  id?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useInView({ disabled: reduced });
  return (
    <Tag ref={ref as never} id={id} className={cn(reduced && "rm-static", className)}>
      {children}
    </Tag>
  );
}