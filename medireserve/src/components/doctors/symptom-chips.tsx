// src/components/doctors/symptom-chips.tsx
// Chips de síntomas (multi-selección) de la guía. La selección vive en la
// URL (?sin=a,b) para que sea compartible y el back deshaga cada toggle.

"use client";

import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function SymptomChips({
  symptoms,
  selected,
}: {
  symptoms: { id: string; name: string }[];
  selected: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const selectedSet = new Set(selected);

  function toggle(id: string) {
    const next = new Set(selectedSet);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    const ids = [...next].join(",");
    router.push(ids ? `${pathname}?sin=${ids}` : pathname, { scroll: false });
  }

  return (
    <div role="group" aria-label="Síntomas" className="flex flex-wrap gap-2">
      {symptoms.map((s) => {
        const active = selectedSet.has(s.id);
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(s.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-transparent hover:bg-secondary hover:text-secondary-foreground"
            )}
          >
            {s.name}
          </button>
        );
      })}
    </div>
  );
}
