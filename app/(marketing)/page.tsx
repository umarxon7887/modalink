import { ArrowRight, Palette, PenLine, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const steps = [
  { icon: PenLine, title: "Eskiz", text: "Qo'lda chizilgan eskizni yuklang yoki shu yerda chizing." },
  { icon: Sparkles, title: "AI render", text: "Bir bosishda eskiz real kiyim fotosuratiga aylanadi." },
  { icon: Palette, title: "Variantlar", text: "Rang, mato va detallarni tez sinab ko'ring." },
  { icon: Search, title: "Portfolio", text: "Ishingiz Katalogda bizneslar ko'zi oldida turadi." },
];

export default function Landing() {
  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-20">
      <p className="text-subhead font-medium text-ai">AI & Fashion</p>
      <h1 className="mt-3 max-w-[760px] text-[48px] font-bold leading-[1.08] tracking-tight">
        Yangi dizaynerlar uchun bepul AI studiya.
      </h1>
      <p className="mt-5 max-w-[620px] text-body text-muted">
        Eskizdan fotorealistik renderga, rang variantlaridan portfolioga — bir joyda. Bizneslar esa sizni ishingiz orqali topadi.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/studio" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
          Studioni ochish <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
        </Link>
        <Link href="/katalog" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
          Katalogni ko&apos;rish
        </Link>
      </div>
      <ol className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-card bg-surface p-5 shadow-card">
            <s.icon className="size-6 text-ink" strokeWidth={1.75} aria-hidden />
            <p className="mt-4 text-footnote text-muted">{i + 1}-qadam</p>
            <h2 className="text-headline">{s.title}</h2>
            <p className="mt-1 text-subhead text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
