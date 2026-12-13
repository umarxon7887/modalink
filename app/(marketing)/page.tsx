import { ArrowRight, Globe, Palette, PenLine, Search } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { Media, Pill, Spark } from "@/components/ui/ml";
import { cn } from "@/lib/utils";

const steps = [
  { icon: PenLine, title: "Eskiz", text: "Qo'lda chizilgan eskizni yuklang yoki shu yerda chizing." },
  { icon: Spark, title: "AI render", text: "Bir bosishda eskiz real kiyim fotosuratiga aylanadi." },
  { icon: Palette, title: "Variantlar", text: "Rang, mato va detallarni tez sinab ko'ring." },
  { icon: Search, title: "Portfolio", text: "Ishingiz Katalogda bizneslar ko'zi oldida turadi." },
];

export default function Landing() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-ivory">
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[110px] xl:block" aria-hidden>
        <Media src="/media/hero/kirish-ipak.webp" alt="" className="h-full w-full" sizes="110px" />
      </div>
      <header className="relative z-10 mx-auto flex w-full max-w-[1260px] items-center gap-10 px-6 py-7 xl:pr-[150px]">
        <Logo tone="light" />
        <nav aria-label="Sayt" className="hidden gap-7 text-[14px] font-semibold md:flex">
          <Link href="/katalog" className="hover:text-violet-2">Katalog</Link>
          <Link href="/studio" className="hover:text-violet-2">Studio</Link>
          <Link href="/hamjamiyat" className="hover:text-violet-2">Hamjamiyat</Link>
          <Link href="/yarmarka" className="hover:text-violet-2">Yarmarka</Link>
        </nav>
        <Link href="/kirish" className="ml-auto inline-flex h-10 items-center gap-2 rounded-[11px] border border-line bg-white px-3.5 text-[13.5px] font-semibold hover:bg-ivory-2">
          <Globe className="size-4" strokeWidth={1.7} aria-hidden /> Kirish
        </Link>
      </header>

      <main className="page-rise relative z-10 mx-auto w-full max-w-[1260px] flex-1 px-6 pb-16 pt-8 xl:pr-[150px]">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Pill tone="violet">
              <Spark className="size-3" /> AI × Fashion × Imkoniyat
            </Pill>
            <h1 className="mt-4 max-w-[720px] text-[44px] leading-[1.06] md:text-[56px]">
              Yangi dizaynerlar uchun bepul <em>AI studiya.</em>
            </h1>
            <p className="mt-5 max-w-[560px] text-[16px] leading-relaxed text-grey-1">
              Eskizdan fotorealistik renderga, rang variantlaridan portfolioga — bir joyda. Bizneslar esa sizni ishingiz orqali topadi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/studio" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                Studioni ochish <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden />
              </Link>
              <Link href="/katalog" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                Katalogni ko&apos;rish
              </Link>
            </div>
          </div>

          <div className="ml-card overflow-hidden p-3">
            <Media src="/media/hero/kirish-dizayner.webp" alt="ModaLink Studio" className="aspect-[4/3] rounded-[14px]" sizes="540px" priority />
          </div>
        </div>

        <ol className="stagger mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="ml-card lift p-5">
              <span className="grid size-11 place-items-center rounded-full bg-violet-soft text-violet">
                <s.icon className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <p className="eyebrow mt-4">{i + 1}-qadam</p>
              <h2 className="serif mt-1 text-[21px]">{s.title}</h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-grey-1">{s.text}</p>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
