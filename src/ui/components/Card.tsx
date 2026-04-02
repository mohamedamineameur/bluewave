import type { PropsWithChildren } from "react";

import { cn } from "@/ui/cn";

export function Card({
  className,
  children,
}: PropsWithChildren<{
  className?: string;
}>) {
  return (
    <div
      className={cn(
        "rounded-3xl bg-background/80 p-6 ring-1 ring-foreground/10 backdrop-blur",
        "shadow-[0_20px_60px_-35px_rgba(0,0,0,0.35)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

