"use client";
import { ArrowUpRight, PenLine, Plus, Ruler, Shirt } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { Button } from "@/components/ui/button";
import { Media, Spark } from "@/components/ui/ml";
import type { EditorMode, EditorPanel } from "@/lib/studio/doc";
import { cn } from "@/lib/utils";
import { useNewProject } from "./new-project-dialog";
import { useCreateWork } from "./new-work-button";

/** Creates a draft right away (contest / offer flow: "Tanlov uchun ish yaratish"). */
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
    <Button variant={variant} size={size} loading={busy} onClick={() => create({ forOffer })} className={className}>
      {!busy && <Plus className="size-5" strokeWidth={1.75} aria-hidden />}
      {label}
    </Button>
  );
}

/** "Chizishni boshlash": opens NewProjectDialog (garment, croquis, paper) → editor in Eskiz mode. */
export function StartDrawingButton({
  label = "Chizishni boshlash",
  size = "lg",
  variant = "cta",
  className,
}: {
  label?: string;
  size?: "md" | "lg";
  /** "cta" = studio terracotta (non-AI primary); never a black fill */
  variant?: "cta" | "secondary";
  className?: string;
}) {
  const show = useNewProject((s) => s.show);
  return (
    <Button
      variant="secondary"
      size={size}
      onClick={() => show()}
      className={cn(variant === "cta" && "border-transparent bg-studio-cta text-white hover:border-transparent hover:bg-studio-cta-hover", className)}
    >
      <PenLine className="size-5" strokeWidth={1.75} aria-hidden />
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

const tools: { key: string; title: string; description: string; mode: EditorMode; panel?: EditorPanel; images: string[]; ai?: boolean; icon: typeof PenLine | null }[] = [
  { key: "eskiz", title: "Eskiz chizish", description: "Figura shablonida qalam bilan chizing", mode: "eskiz", images: ["studio/eskiz"], icon: PenLine },
  { key: "lekalo", title: "Lekalo", description: "Eskizdan bichish lekalosigacha", mode: "lekalo", images: ["process/3"], icon: Ruler },
  { key: "mato", title: "Mato sinash", description: "Matoni eskizdagi sohalarga qo'ying", mode: "eskiz", panel: "mato", images: ["materials/atlas", "materials/ipak"], icon: Shirt },
  { key: "ai", title: "AI render", description: "Eskizni realistik ko'rinishga aylantiring", mode: "ai", images: ["studio/eskiz", "studio/render"], ai: true, icon: null },
];

/** Studio home: the four ways into the one editor, each opening the right mode/panel. */
export function ToolCards() {
  const { create, busy } = useCreateWork();
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {tools.map(({ key, title, description, mode, panel, images, ai, icon: Icon }) => (
        <button
          key={key}
          type="button"
          disabled={busy}
          onClick={() => create({ mode, panel })}
          aria-label={title}
          data-testid={`tool-${key}`}
          className="ml-card lift group @container flex min-w-0 flex-col overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-wait"
        >
          <span className="zoom-img relative flex aspect-[1.42] w-full gap-px overflow-hidden bg-white sm:aspect-[1.65]" aria-hidden>
            {images.map((image) => (
              <Media key={image} src={`/media/${image}.webp`} alt="" className="min-w-0 flex-1" position="50% 30%" sizes="(max-width: 1023px) 50vw, 22vw" />
            ))}
            {ai && (
              <span className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-violet shadow-sm sm:size-9">
                <Spark spin={false} />
              </span>
            )}
          </span>
          <span className="block w-full p-3 sm:p-4">
            <span className="flex items-center gap-2">
              {Icon ? <Icon className="hidden size-[18px] shrink-0 text-ink @min-[230px]:block" strokeWidth={1.75} aria-hidden /> : <Spark spin={false} className="hidden size-[18px] shrink-0 text-violet @min-[230px]:block" />}
              <span className="serif text-[17px] leading-tight @min-[230px]:text-[20px]">{title}</span>
              <ArrowUpRight className="ml-auto size-4 shrink-0 text-grey-1 transition-colors group-hover:text-ink" aria-hidden />
            </span>
            <span className="mt-2 block text-[12px] leading-relaxed text-grey-1 sm:text-[13px]">{description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
