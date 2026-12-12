import { Briefcase, Palette } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** "Siz kimsiz?" role choice card (spec §4.1, §8 RoleCard). */
export function RoleCard({ role, href, selected }: { role: "designer" | "business"; href: string; selected?: boolean }) {
  const d = role === "designer";
  const Icon = d ? Palette : Briefcase;
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "pressable flex h-full flex-col rounded-card border-2 bg-surface p-5 shadow-card hover:shadow-pop",
        selected ? "border-primary" : "border-transparent",
      )}
    >
      <Icon className="size-7 text-ink" strokeWidth={1.75} aria-hidden />
      <h3 className="mt-4 text-headline">{d ? "Men dizaynerman" : "Men biznesman"}</h3>
      <p className="mt-1 flex-1 text-subhead text-muted">
        {d ? "Ish yarating, portfolio to'plang, takliflar va tanlovlarda qatnashing." : "Taklif bering, AI mos dizaynerlarni topadi, javoblarni solishtiring."}
      </p>
    </Link>
  );
}

export function StepLabel({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <p className="text-footnote font-medium text-muted">
      {n}-qadam / {of}
    </p>
  );
}
