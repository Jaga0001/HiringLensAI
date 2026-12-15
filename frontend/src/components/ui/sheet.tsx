import * as SheetPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../../utils/cn";

export const Sheet = SheetPrimitive.Root;
export const SheetTitle = SheetPrimitive.Title;

export function SheetContent({ className, children, ...props }: ComponentProps<typeof SheetPrimitive.Content>) {
  return <SheetPrimitive.Portal>
    <SheetPrimitive.Overlay data-slot="sheet-overlay" className="dashboard-sheet-overlay fixed inset-0 z-40" />
    <SheetPrimitive.Content data-slot="sheet-content"
      className={cn("dashboard-theme dashboard-sheet fixed right-0 top-0 z-50 flex h-dvh max-w-full flex-col", className)} {...props}>
      {children}
      <SheetPrimitive.Close className="dashboard-sheet-close" aria-label="Close details"><X size={18} /></SheetPrimitive.Close>
    </SheetPrimitive.Content>
  </SheetPrimitive.Portal>;
}
