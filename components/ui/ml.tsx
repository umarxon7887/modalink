"use client";
/**
 * Design v2 kit (docs/design-v2/DESIGN-V2.md §7.4): Spark, Pill, AIBox, StatTile, SectionHeader, HeroBanner,
 * EmptyState, ErrorState, Media, Breadcrumbs, LinkTabs, Segmented, ProgressBar, CountUp, Face.
 * Every AI output is marked with the ✳ spark and a soft-violet box.
 */
import { ArrowRight, ChevronRight, Home, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { assetUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/** ✳ — the ModaLink AI mark (eight-point spark, matches the prototype). */
export function Spark({ className, spin = true, strokeWidth = 2.4 }: { className?: string; spin?: boolean; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" aria-hidden className={cn("size-4 shrink-0", spin && "spark-spin", className)}>
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
    </svg>
  );
}

type PillTone = "neutral" | "violet" | "terracotta" | "sage" | "dark" | "white" | "line";
const PILL: Record<PillTone, string> = {
  neutral: "bg-ivory-2 text-grey-1",
  violet: "bg-violet-soft text-violet-2",
  terracotta: "bg-terracotta-soft text-terracotta-2",
  sage: "bg-sage-soft text-sage-2",
  dark: "bg-obsidian text-white",
  white: "bg-white/95 text-ink backdrop-blur",
  line: "bg-white text-grey-1 border border-line",
};

export function Pill({ tone = "neutral", size = "md", className, children, ...rest }: { tone?: PillTone; size?: "sm" | "md"; className?: string; children: ReactNode } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill font-semibold",
        size === "sm" ? "h-[22px] px-2 text-[12px]" : "h-[26px] px-2.5 text-[12px]",
        PILL[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

/** "● Ishga tayyor" — sage pill with a pulsing dot. */
export function ReadyPill({ size = "sm", label = "Ishga tayyor", className }: { size?: "sm" | "md"; label?: string; className?: string }) {
  return (
    <Pill tone="sage" size={size} className={className}>
      <span className="ready-dot size-[7px] rounded-full bg-sage" aria-hidden />
      {label}
    </Pill>
  );
}

/** "✳ Nega mos: 96%" / "✳ 92% mos" */
export function MatchPill({ value, label = "mos", prefix, size = "md", className }: { value: number; label?: string; prefix?: string; size?: "sm" | "md"; className?: string }) {
  return (
    <Pill tone="violet" size={size} className={className}>
      <Spark className="size-3" />
      {prefix ? `${prefix}: ${value}%` : `${value}% ${label}`}
    </Pill>
  );
}

export function AIHeader({ children = "AI tahlili", className, right }: { children?: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={cn("flex items-center gap-2 text-[13px] font-bold text-violet-2", className)}>
      <Spark className="size-[15px] text-violet" />
      <span className="min-w-0 flex-1">{children}</span>
      {right}
    </div>
  );
}

/** Soft-violet AI output box with the shimmer sweep. */
export function AIBox({ title, right, className, children, ...rest }: { title?: ReactNode; right?: ReactNode; className?: string; children?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("aibox p-5", className)} {...rest}>
      {title !== undefined && <AIHeader right={right}>{title}</AIHeader>}
      {children}
    </div>
  );
}

/** Numbers count up when they scroll into view (respects reduced motion). */
export function CountUp({ value, className }: { value: string | number; className?: string }) {
  const text = String(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    const m = text.match(/^([\d.,\s]+)(.*)$/);
    const el = ref.current;
    if (!m || !el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("shot")) return;
    const raw = m[1].replace(/[\s,]/g, "");
    const target = parseFloat(raw);
    if (!isFinite(target) || target === 0) return;
    const dec = (raw.split(".")[1] ?? "").length;
    const suffix = m[2];
    const group = /\d\s\d/.test(m[1]);
    const fmt = (v: number) => {
      const s = v.toFixed(dec);
      return (group ? s.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : s) + suffix;
    };
    let raf = 0;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / 1100);
          setShown(fmt(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text]);
  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}

export function StatTile({ value, label, icon, className, card }: { value: string | number; label: string; icon?: ReactNode; className?: string; card?: boolean }) {
  return (
    <div className={cn(card && "ml-card lift p-5", className)}>
      {icon && <div className="mb-3 text-violet">{icon}</div>}
      <CountUp value={value} className="serif block text-[26px] leading-[1.1]" />
      <span className="text-[12.5px] text-grey-1">{label}</span>
    </div>
  );
}

export function SectionHeader({ title, action, href, className, id, count }: { title: ReactNode; action?: ReactNode; href?: string; className?: string; id?: string; count?: ReactNode }) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <h2 id={id} className="text-[22px] leading-tight">
        {title}
        {count != null && <span className="sans ml-2 text-[15px] font-semibold text-grey-2">{count}</span>}
      </h2>
      {href ? (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-violet-2 hover:underline">
          {action ?? "Barchasi"} <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
        </Link>
      ) : (
        action
      )}
    </div>
  );
}

/** Images: optimised next/image for /media/*, plain img for API file URLs. Fills its (relative) box. */
export function Media({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority,
  position,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  position?: string;
}) {
  const style = position ? { objectPosition: position } : undefined;
  return (
    <div className={cn("relative overflow-hidden bg-ivory-2", className)}>
      {src ? (
        src.startsWith("/media/") ? (
          <Image src={assetUrl(src)} alt={alt} fill sizes={sizes} preload={priority} loading={priority ? "eager" : "lazy"} className={cn("object-cover", imgClassName)} style={style} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={cn("absolute inset-0 h-full w-full object-cover", imgClassName)} style={style} />
        )
      ) : null}
    </div>
  );
}

/** Wide banner with a Ken-Burns image. Dark tone = obsidian gradient (contest, company, fair). */
export function HeroBanner({
  image,
  tone = "light",
  className,
  children,
  imageFrom = "left-[30%]",
}: {
  image: string;
  tone?: "light" | "dark";
  className?: string;
  children: ReactNode;
  imageFrom?: string;
}) {
  const dark = tone === "dark";
  return (
    <section className={cn("relative isolate overflow-hidden rounded-card border", dark ? "on-dark border-obsidian bg-obsidian text-white" : "border-line bg-white", className)}>
      <div className={cn("kb absolute inset-y-0 right-0 -z-10", imageFrom)}>
        <Media src={image} alt="" className="h-full w-full" sizes="(max-width: 768px) 100vw, 75vw" priority />
      </div>
      <div
        className="absolute inset-0 -z-10"
        style={{
          background: dark
            ? "linear-gradient(90deg, #171717 0%, #171717 32%, rgba(23,23,23,.7) 52%, rgba(23,23,23,.12) 100%)"
            : "linear-gradient(90deg, #fff 0%, #fff 30%, rgba(255,255,255,.82) 48%, rgba(255,255,255,0) 74%)",
        }}
        aria-hidden
      />
      <div className="relative p-6 md:p-8">{children}</div>
    </section>
  );
}

export function Breadcrumbs({ items, className, home = false }: { items: { label: string; href?: string }[]; className?: string; home?: boolean }) {
  return (
    <nav aria-label="Yo'l" className={cn("flex flex-wrap items-center gap-1 text-[12.5px] text-grey-1", className)}>
      {home && (
        <Link href="/katalog" aria-label="Katalog" className="mr-1 hover:text-ink">
          <Home className="size-4" strokeWidth={1.7} aria-hidden />
        </Link>
      )}
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {(i > 0 || home) && <ChevronRight className="size-3 text-grey-2" aria-hidden />}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink">
              {it.label}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** Underline tabs (violet indicator). Items may be links or buttons. */
export function LinkTabs({
  items,
  active,
  className,
  label,
}: {
  items: { key: string; label: ReactNode; href?: string; onClick?: () => void; count?: ReactNode }[];
  active: string;
  className?: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className={cn("scrollbar-none flex gap-1.5 overflow-x-auto border-b border-line", className)}>
      {items.map((t) => {
        const on = t.key === active;
        const cls = cn(
          "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[14px] transition-colors",
          on ? "border-violet font-bold text-ink" : "border-transparent font-semibold text-grey-1 hover:text-ink",
        );
        const body = (
          <>
            {t.label}
            {t.count != null && <span className={cn("ml-1 font-bold", on ? "text-violet" : "text-grey-2")}>{t.count}</span>}
          </>
        );
        return t.href ? (
          <Link key={t.key} href={t.href} scroll={false} aria-current={on ? "page" : undefined} className={cls}>
            {body}
          </Link>
        ) : (
          <button key={t.key} type="button" aria-pressed={on} onClick={t.onClick} className={cls}>
            {body}
          </button>
        );
      })}
    </nav>
  );
}

/** Ivory segmented switch (white active segment). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: ReactNode; href?: string }[];
  onChange?: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex gap-0.5 rounded-button bg-ivory-2 p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        const cls = cn(
          "whitespace-nowrap rounded-[9px] px-3.5 py-[7px] text-[13px] font-semibold transition-colors",
          on ? "bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,.08)]" : "text-grey-1 hover:text-ink",
        );
        return o.href ? (
          <Link key={o.value} href={o.href} scroll={false} aria-current={on ? "page" : undefined} className={cls}>
            {o.label}
          </Link>
        ) : (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange?.(o.value)} className={cls}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value, className, tone = "violet", label }: { value: number; className?: string; tone?: "violet" | "sage" | "terracotta"; label?: string }) {
  const c = tone === "sage" ? "bg-sage" : tone === "terracotta" ? "bg-terracotta" : "bg-violet";
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-md bg-ivory-2", className)} role="progressbar" aria-label={label ?? "Jarayon"} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <i className={cn("bar-grow block h-full rounded-md", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Empty list state: soft ivory illustration area, Playfair title, one action. */
export function EmptyState({ title, text, action, icon, className, image }: { title: ReactNode; text?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string; image?: string }) {
  return (
    <div className={cn("ml-card flex flex-col items-center justify-center px-6 py-12 text-center", className)} data-testid="empty-state">
      <div className="relative mb-5 grid size-24 place-items-center overflow-hidden rounded-full bg-ivory-2">
        {image ? <Media src={image} alt="" className="absolute inset-0 opacity-60" sizes="96px" /> : null}
        <span className="relative grid size-12 place-items-center rounded-full bg-white text-violet shadow-card">{icon ?? <Spark className="size-5" />}</span>
      </div>
      <h3 className="serif text-[22px] leading-tight">{title}</h3>
      {text && <p className="mt-2 max-w-[420px] text-[14px] text-grey-1">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Server bilan aloqa yo'q", text = "Birozdan keyin qayta urinib ko'ring.", onRetry, className }: { title?: string; text?: string; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn("ml-card mx-auto flex max-w-[520px] flex-col items-center px-6 py-12 text-center", className)} role="alert">
      <span className="grid size-14 place-items-center rounded-full bg-terracotta-soft text-terracotta">
        <RefreshCw className="size-6" strokeWidth={1.7} aria-hidden />
      </span>
      <p className="serif mt-4 text-[22px]">{title}</p>
      <p className="mt-1.5 text-[14px] text-grey-1">{text}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-lift mt-5 inline-flex h-[42px] items-center gap-2 rounded-button bg-obsidian px-[18px] text-[14px] font-bold text-white">
          Qayta yuklash
        </button>
      )}
    </div>
  );
}

/** Page title block: optional eyebrow/breadcrumbs, Playfair H1 with italic accent, subtitle, right slot. */
export function PageHeader({ title, sub, eyebrow, right, className }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[12.5px] text-grey-1">{eyebrow}</div>}
        <h1 className="text-[32px] leading-[1.12] md:text-[38px]">{title}</h1>
        {sub && <p className="mt-1.5 max-w-[720px] text-[15px] text-grey-1">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2.5">{right}</div>}
    </header>
  );
}

const TONES = ["#9A5438", "#486A57", "#6443B3", "#765840", "#355F8C", "#8A4B6A"];
/** Avatar: photo (next/image for /media) or tinted initials. */
export function Face({ name, src, size = 36, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  if (src)
    return src.startsWith("/media/") ? (
      <Image src={assetUrl(src)} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
    );
  const tone = TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];
  return (
    <span
      role="img"
      aria-label={name}
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-bold text-white", className)}
      style={{ width: size, height: size, background: tone, fontSize: Math.max(11, Math.round(size * 0.38)) }}
    >
      {initials}
    </span>
  );
}

/** Small round avatar group with "+N". */
export function AvatarStack({ people, max = 4, size = 32, extra }: { people: { name: string; src?: string | null }[]; max?: number; size?: number; extra?: number }) {
  const shown = people.slice(0, max);
  const more = extra ?? Math.max(0, people.length - max);
  return (
    <div className="flex items-center">
      {shown.map((p, i) => (
        <span key={i} className="-ml-2 rounded-full ring-2 ring-white first:ml-0" title={p.name}>
          <Face name={p.name} src={p.src} size={size} />
        </span>
      ))}
      {more > 0 && <span className="-ml-2 grid h-7 place-items-center rounded-full bg-white px-2 text-[11.5px] font-bold text-grey-1 ring-2 ring-white">+{more}</span>}
    </div>
  );
}
