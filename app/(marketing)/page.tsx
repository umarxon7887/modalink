import { ArrowRight, Globe, Palette, PenLine, Search } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { HomeGate } from "@/components/pages/home-gate";
import { Media, Spark } from "@/components/ui/ml";


const steps = [
  { icon: PenLine, image: "/media/process/2.webp", title: "Eskiz", text: "Qo'lda chizilgan eskizni yuklang yoki shu yerda chizing." },
  { icon: Spark, image: "/media/process/4.webp", title: "AI render", text: "Bir bosishda eskiz real kiyim fotosuratiga aylanadi." },
  { icon: Palette, image: "/media/process/3.webp", title: "Variantlar", text: "Rang, mato va detallarni tez sinab ko'ring." },
  { icon: Search, image: "/media/process/6.webp", title: "Portfolio", text: "Ishingiz Katalogda bizneslar ko'zi oldida turadi." },
];

const links = [
  ["Katalog", "/katalog"],
  ["Studio", "/studio"],
  ["Hamjamiyat", "/hamjamiyat"],
  ["Yarmarka", "/yarmarka"],
];

/** Members never see the landing: HomeGate swaps in the dashboard once the session is known. */
export default function Page() {
  return <HomeGate landing={<Landing />} />;
}

function Landing() {
  return (
    <div className="@container bg-[#fffcf7]">
      <header className="mx-auto grid max-w-[1640px] grid-cols-[1fr_auto] items-center gap-y-5 px-[6%] py-5 @3xl:grid-cols-[1fr_auto_1fr] @3xl:py-6">
        <Logo tone="light" className="w-fit" />
        <nav aria-label="Sayt" className="col-span-full row-start-2 flex justify-between text-[13px] font-semibold @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1 @3xl:gap-[3cqw] @3xl:text-[15px]">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="hover:text-violet-2">{label}</Link>
          ))}
        </nav>
        <Link href="/kirish" className="inline-flex h-10 items-center gap-2.5 justify-self-end rounded-full bg-violet px-5 font-semibold text-white hover:bg-violet-2 @3xl:h-11 @3xl:px-6">
          <Globe className="size-[17px]" strokeWidth={1.6} aria-hidden /> Kirish
        </Link>
      </header>

      <section className="relative isolate flex flex-col overflow-hidden bg-[#faf4ea] @3xl:justify-center">
        <div className="absolute inset-x-0 bottom-0 -z-20 hidden opacity-40 @3xl:block">
          <Media src="/media/hero/kirish-ipak.webp" alt="" className="aspect-[2.29] w-[62%] [mask-image:linear-gradient(transparent,black)]" sizes="62vw" />
        </div>
        <div className="order-last @3xl:absolute @3xl:inset-y-0 @3xl:right-0 @3xl:-z-10 @3xl:w-[60%]">
          <Media
            src="/media/hero/kirish-dizayner.webp"
            alt="Andoza Studio"
            className="aspect-[1.6] w-full @3xl:h-full @3xl:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
            position="50% 20%"
            sizes="(max-width: 768px) 100vw, 60vw"
            priority
          />
        </div>
        <div className="mx-auto w-full max-w-[1640px] px-[6%] py-12 @3xl:py-[clamp(64px,7cqw,128px)]">
          <h1 className="text-[clamp(28px,9cqw,60px)] leading-[1.09] @3xl:text-[min(4.6cqw,80px)]">
            Moda olamiga<br /> biz bilan birgalikda<br /> <em>qadam qo&apos;ying</em>
          </h1>
          <p className="mt-6 max-w-[480px] text-[15px] leading-[1.75] text-[#514c47] @3xl:w-[45%] @5xl:text-[17px]">
            Eskizdan fotorealistik renderga, rang variantlaridan portfolioga — bir joyda. Bizneslar esa sizni ishingiz orqali topadi.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm font-semibold @5xl:gap-x-9 @5xl:text-[15px]">
            <Link href="/studio" className="inline-flex h-12 items-center gap-3 rounded-full bg-violet px-5 text-white hover:bg-violet-2 @5xl:h-14 @5xl:gap-5 @5xl:px-7">
              Studioni ochish <ArrowRight className="size-5" strokeWidth={1.6} aria-hidden />
            </Link>
            <Link href="/katalog" className="py-2 underline decoration-1 underline-offset-[7px] hover:text-violet-2">
              Katalogni ko&apos;rish
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1640px] px-[6%] py-14 @3xl:py-[6cqw]">
        <h2 className="flex items-center justify-center gap-6 text-center text-[clamp(30px,3.4cqw,56px)] before:h-px before:w-[8%] before:bg-line-2 after:h-px after:w-[8%] after:bg-line-2">
          Qanday ishlaydi?
        </h2>
        <ol className="mt-10 grid gap-x-[2cqw] gap-y-10 @lg:grid-cols-2 @4xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <Media src={s.image} alt="" className="aspect-[4/5] rounded-xl" sizes="(max-width: 860px) 90vw, 22vw" />
              <div className="mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-violet-2">
                <s.icon className="size-5" strokeWidth={1.75} aria-hidden />
                {i + 1}-qadam
              </div>
              <h3 className="serif mt-2 text-[26px]">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-grey-1">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
