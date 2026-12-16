"use client";
import { ArrowUpRight, Eye, Layers, Palette, Plus, Wand2 } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { Button } from "@/components/ui/button";
import { Media, Spark } from "@/components/ui/ml";
import { useCreateWork } from "./new-work-button";

export function NewWorkButton({
  label = "Yangi ish",
  size = "lg",
  forOffer = null,
  variant = "primary",
  className,
}: {
  label?: string;
  size?: "md" | "lg";
  forOffer?: string | null;
  variant?: "primary" | "dark" | "secondary";
  className?: string;
}) {
  const { create, busy } = useCreateWork();
  return (
    <Button variant={variant} size={size} loading={busy} onClick={() => create(undefined, forOffer)} className={className}>
      {!busy && <Plus className="size-5" strokeWidth={1.75} aria-hidden />}
      {label}
    </Button>
  );
}

export function AiIdeaButton() {
  return (
    <Link href="/studio/goya" className={buttonVariants({ variant: "primary", size: "lg" })}>
      <Spark className="size-4" />
      AI bilan g&apos;oya topish
    </Link>
  );
}

const tools = [
  { key: "render", title: "AI render", label: "Eskizdan render", icon: Wand2, description: "Eskizni realistik ko'rinishga aylantiring", images: ["studio/eskiz", "studio/render"] },
  { key: "advisor", title: "Uslub tahlili", label: "AI maslahatchi", icon: Eye, description: "Dizayn uslubingizni AI aniqlaydi", images: ["moodboard/5"] },
  { key: "variants", title: "Variatsiya", label: "Rang variantlari", icon: Layers, description: "Bitta dizayndan bir necha variant", images: ["studio/variant1", "studio/variant2", "studio/variant3"] },
  { key: "fabric", title: "Kolleksiya rejasi", label: "Print va mato almashtirish", icon: Palette, description: "Mato, print va palitra bir joyda", images: ["moodboard/4"] },
] as const;

export function ToolCards({ stylePct = 92 }: { stylePct?: number }) {
  const { create, busy } = useCreateWork();
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {tools.map(({ key, title, label, icon: Icon, description, images }) => (
        <button
          key={key}
          type="button"
          disabled={busy}
          onClick={() => create(key)}
          aria-label={label}
          className="ml-card lift group @container flex min-w-0 flex-col overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet disabled:cursor-wait"
        >
          <span className="zoom-img relative flex aspect-[1.42] w-full gap-px overflow-hidden bg-white sm:aspect-[1.65]" aria-hidden>
            {images.map((image) => (
              <Media
                key={image}
                src={`/media/${image}.webp`}
                alt=""
                className="min-w-0 flex-1"
                position={key === "advisor" ? "50% 8%" : "50% 30%"}
                sizes="(max-width: 1023px) 50vw, 22vw"
              />
            ))}
            {key === "render" && (
              <span className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-violet shadow-sm sm:size-9">
                <Spark spin={false} />
              </span>
            )}
            {key === "advisor" && stylePct > 0 && (
              <span className="absolute bottom-3 right-3 rounded-pill bg-white/95 px-2.5 py-1 text-xs font-bold text-violet-2">
                {stylePct}% moslik
              </span>
            )}
            {key === "fabric" && (
              <span className="absolute bottom-3 left-3 flex -space-x-1">
                {["#B76E50", "#527763", "#7654C4", "#E8DDC8"].map((color) => (
                  <span key={color} className="size-5 rounded-full border-2 border-white sm:size-6" style={{ backgroundColor: color }} />
                ))}
              </span>
            )}
          </span>
          <span className="block w-full p-3 sm:p-4">
            <span className="flex items-center gap-2">
              <Icon className="hidden size-[18px] shrink-0 text-violet @min-[230px]:block" strokeWidth={1.8} aria-hidden />
              <span className="serif text-[17px] leading-tight @min-[230px]:text-[20px]">{title}</span>
              <ArrowUpRight className="ml-auto size-4 shrink-0 text-grey-1 transition-colors group-hover:text-violet-2" aria-hidden />
            </span>
            <span className="mt-2 block text-[12px] leading-relaxed text-grey-1 sm:text-[13px]">{description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
