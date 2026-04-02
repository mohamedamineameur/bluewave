import type { PropsWithChildren } from "react";

import { cn } from "@/ui/cn";

export function Container({
  className,
  children,
}: PropsWithChildren<{
  className?: string;
}>) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6", className)}>{children}</div>
  );
}

