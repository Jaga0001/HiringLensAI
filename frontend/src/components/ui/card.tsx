import type { ComponentProps } from "react";
import { cn } from "../../utils/cn";

export function Card({ className, variant = "dashboard", ...props }: ComponentProps<"section"> & { variant?: "dashboard" | "panel" }) {
  return <section data-slot="card" className={cn(variant === "panel" ? "card" : "dashboard-card min-w-0", className)} {...props} />;
}

export function CardHeader({ className, ...props }: ComponentProps<"header">) {
  return <header data-slot="card-header" className={cn("dashboard-card-header flex items-start gap-2", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 data-slot="card-title" className={cn("dashboard-card-title min-w-0", className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("dashboard-card-content min-w-0", className)} {...props} />;
}
