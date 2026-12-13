import { Briefcase, Check, UserRound } from "lucide-react";
import Link from "next/link";
import { Media } from "@/components/ui/ml";
import { cn } from "@/lib/utils";

const COPY = {
  designer: {
    title: "Dizayner",
    lead: "Men dizaynerman",
    text: "O'z ishlaringizni namoyish eting, portfolio yarating, AI bilan g'oyalarni rivojlantiring.",
    points: ["AI Studio va dizayn vositalari", "Portfolio va shaxsiy brend", "Tanlov va buyurtmalarda ishtirok"],
    img: "/media/hero/kirish-dizayner.webp",
  },
  business: {
    title: "Biznes",
    lead: "Men biznesman",
    text: "Loyihalaringizga dizayner toping — AI brif tuzadi va mos nomzodlarni tavsiya qiladi.",
    points: ["AI bilan brif va talablar", "Mos dizaynerlar tavsiyasi", "Arizalarni boshqarish va jamoa"],
    img: "/media/hero/kirish-biznes.webp",
  },
};

/** "Siz kimsiz?" role choice card (prototype 01-kirish): photo, Playfair title, checklist, radio mark. */
export function RoleCard({ role, href, selected }: { role: "designer" | "business"; href: string; selected?: boolean }) {
  const c = COPY[role];
  const Icon = role === "designer" ? UserRound : Briefcase;
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "lift group flex h-full flex-col overflow-hidden rounded-card border-2 bg-white text-left",
        selected ? "border-violet shadow-[0_0_0_5px_var(--color-violet-soft)]" : "border-line hover:border-violet-line",
      )}
    >
      <div className="zoom-img relative">
        <Media src={c.img} alt="" className="aspect-[16/10]" sizes="(max-width: 768px) 100vw, 340px" priority position="center 30%" />
        <span className={cn("absolute right-3 top-3 grid size-6 place-items-center rounded-full border-2 bg-white", selected ? "border-violet" : "border-white")} aria-hidden>
          {selected && <span className="size-3 rounded-full bg-violet" />}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <span className="sr-only">{c.lead}</span>
        <span className="flex items-center gap-3">
          <span className={cn("grid size-9 place-items-center rounded-[10px]", selected ? "bg-violet-soft text-violet" : "bg-ivory-2 text-ink")}>
            <Icon className="size-[18px]" strokeWidth={1.7} aria-hidden />
          </span>
          <span className="serif text-[28px] leading-none">{c.title}</span>
        </span>
        <p className="mt-3 text-[13.5px] text-grey-1">{c.text}</p>
        <ul className="mt-4 space-y-2">
          {c.points.map((p) => (
            <li key={p} className="flex items-center gap-2.5 rounded-[10px] bg-ivory px-3 py-2 text-[13px]">
              <Check className="size-4 text-grey-1" strokeWidth={1.8} aria-hidden /> {p}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

export function StepLabel({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <p className="flex items-center gap-1.5" aria-label={`${n}-qadam / ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={cn("h-1.5 rounded-full transition-all", i + 1 === n ? "w-6 bg-violet" : i + 1 < n ? "w-1.5 bg-violet/60" : "w-1.5 bg-line-2")} />
      ))}
      <span className="ml-2 text-[12.5px] font-semibold text-grey-1">
        {n}-qadam / {of}
      </span>
    </p>
  );
}
