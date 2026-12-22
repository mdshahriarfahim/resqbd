import { cn } from "@/lib/utils";

// Small one-colour icons from public/icons/ui/. The icon takes the colour of the text around it.
export function UiIcon({ name, className }: { name: string; className?: string }) {
  const url = `url(/icons/ui/${name}.svg)`;
  return <span aria-hidden="true" className={cn("inline-block h-4 w-4 shrink-0 bg-current", className)} style={{ maskImage: url, WebkitMaskImage: url, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }} />;
}