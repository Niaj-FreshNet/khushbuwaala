import type React from "react";
import { cn } from "@/lib/utils";

interface SectionTitleProps {
  title: string;
  className?: string;
  /** A link to everything in the section, shown at the right of the heading. */
  action?: React.ReactNode;
}

// One heading style for every section of the shop: the words on the left, nothing decorative.
export function SectionTitle({ title, className, action }: SectionTitleProps) {
  return (
    <div className={cn("flex items-end justify-between gap-4 pb-3 sm:pb-4", className)}>
      <h2 className="text-xl font-bold leading-tight tracking-tight text-gray-900 sm:text-2xl md:text-[28px]">{title}</h2>
      {action}
    </div>
  );
}
