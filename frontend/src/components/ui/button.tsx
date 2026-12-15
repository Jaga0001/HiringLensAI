import type { ComponentProps } from "react";
import { cn } from "../../utils/cn";

const variants = { default: "button-primary", outline: "button-outline", ghost: "button-ghost" } as const;

export function Button({
  className,
  variant = "default",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return <button {...props} type={type} className={cn("button", variants[variant], className)} />;
}
