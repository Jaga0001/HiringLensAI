import type { ComponentProps } from "react";
import { cn } from "../../utils/cn";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section {...props} className={cn("card", className)} />;
}

export function Badge({ className, tone = "neutral", ...props }: ComponentProps<"span"> & { tone?: string }) {
  return <span {...props} className={cn("badge", "badge-" + tone, className)} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={cn("control", className)} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn("control", className)} />;
}
