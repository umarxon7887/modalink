"use client";
import { Brush, Eraser, Pencil, Redo2, Undo2, Upload } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { AiLabel, Avatar, Badge, Chip, Input, SegmentedControl, Skeleton, Slider } from "@/components/ui/misc";
import { AIBox, MatchPill, Media, PageHeader, Pill, ReadyPill, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";

const PALETTE = [
  { name: "Obsidian", hex: "#171717", note: "Sidebar, asosiy matn", bg: "bg-obsidian" },
  { name: "Ivory", hex: "#F7F5F0", note: "Sahifa foni", bg: "bg-ivory" },
  { name: "AI Violet", hex: "#7654C4", note: "Asosiy tugma, AI", bg: "bg-violet" },
  { name: "Terracotta", hex: "#B76E50", note: "Urg'u, muddat", bg: "bg-terracotta" },
  { name: "Sage", hex: "#527763", note: "Ishga tayyor, holat", bg: "bg-sage" },
  { name: "White", hex: "#FFFFFF", note: "Kartalar", bg: "bg-white" },
];

/** Design-system showcase matching prototype 00-dizayn-tizimi.html. */
export default function DesignPage() {
  const [tab, setTab] = useState<"a" | "b" | "c" | "d">("a");
  const [size, setSize] = useState(24);
  const [chip, setChip] = useState("Minimal");
  return (
    <div className="page-rise mx-auto w-full max-w-[1280px] space-y-7">
      <PageHeader
        eyebrow={<span className="eyebrow">ModaLink · Dizayn tizimi</span>}
        title={
          <>
            Rezyume emas — <em>ishlaringiz gapirsin.</em>
          </>
        }
        sub="Premium uslub: qorong'i sidebar, iliq fil suyagi fon, Playfair sarlavhalar, Manrope matn."
        right={
          <div className="flex gap-2">
            <Pill tone="dark">v2 · Premium</Pill>
            <Pill tone="neutral">Desktop 1440</Pill>
          </div>
        }
      />

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-label="Ranglar">
        {PALETTE.map((c) => (
          <div key={c.name} className="ml-card overflow-hidden">
            <div className={`h-24 border-b border-line ${c.bg}`} />
            <div className="p-3.5">
              <p className="text-[14px] font-bold text-ink">{c.name}</p>
              <p className="text-[12px] text-grey-1">{c.hex}</p>
              <p className="mt-1 text-[12px] text-grey-1">{c.note}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.25fr_1fr_1fr]">
        <div className="ml-card space-y-3 p-5">
          <p className="eyebrow">Tipografiya</p>
          <p className="serif text-[40px] leading-[1.06]">
            Ipak yo&apos;li <em>nafasi</em>
          </p>
          <p className="text-[12px] text-grey-1">Playfair Display 600 / italic 500 · −1.5%</p>
          <h2 className="text-[22px]">Tanlangan ishlar</h2>
          <p className="text-[12px] text-grey-1">Playfair 600 · 22</p>
          <h3 className="sans text-[16px] font-bold">Kolleksiya dizayni</h3>
          <p className="text-[14px] text-ink">Milliy motivlarni zamonaviy siluetlar bilan uyg&apos;unlashtiraman.</p>
          <p className="eyebrow pt-1">Bo&apos;lim belgisi · 11.5px · +16%</p>
        </div>

        <div className="ml-card flex flex-col gap-4 p-5">
          <p className="eyebrow">Tugmalar</p>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="ai">
              <Spark className="size-4" /> AI bilan yaratish
            </Button>
            <Button variant="dark">Davom etish</Button>
            <Button variant="secondary">Xabar yozish</Button>
            <Button variant="terracotta">Taklif yuborish</Button>
            <Button variant="ai-plain" size="sm">
              AI maslahat
            </Button>
            <Button variant="primary" loading>
              Nashr qilinmoqda
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <IconButton label="Yuklash">
              <Upload className="size-5" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Qalam" active>
              <Pencil className="size-5" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="O'chirg'ich">
              <Eraser className="size-5" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Cho'tka" tone="ai" active>
              <Brush className="size-5" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Bekor qilish">
              <Undo2 className="size-5" strokeWidth={1.75} />
            </IconButton>
            <IconButton label="Qaytarish">
              <Redo2 className="size-5" strokeWidth={1.75} />
            </IconButton>
          </div>
          <p className="eyebrow">Teglar</p>
          <div className="flex flex-wrap gap-2">
            <MatchPill value={96} prefix="Nega mos" />
            <ReadyPill />
            <Pill tone="terracotta">3 kun qoldi</Pill>
            <Pill>Ikat</Pill>
            <Pill tone="dark">Kurator tanlovi</Pill>
            <Badge tone="draft">Qoralama</Badge>
            <AiLabel n={3} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <AIBox title="AI uslub xulosasi">
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink">
              Malikaning uslubi — milliy motivlarni zamonaviy siluetlar bilan uyg&apos;unlashtirish, barqaror materiallar.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone="white" size="sm">
                Milliy ilhom
              </Pill>
              <Pill tone="white" size="sm">
                Minimalizm
              </Pill>
            </div>
          </AIBox>
          <div className="ml-card space-y-3 p-5">
            <p className="eyebrow">Boshqaruvlar va holatlar</p>
            <div className="flex flex-wrap gap-2">
              {["Minimal", "Etno", "Streetwear"].map((c) => (
                <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>
                  {c}
                </Chip>
              ))}
              <Chip selected tone="ai">
                minimalizm
              </Chip>
            </div>
            <SegmentedControl
              label="Tablar"
              value={tab}
              onChange={setTab}
              options={[
                { value: "a", label: "Variantlar" },
                { value: "b", label: "AI maslahat" },
                { value: "c", label: "Tarix" },
                { value: "d", label: "Teglar" },
              ]}
            />
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-[12.5px] text-grey-1">
                Cho&apos;tka <Slider label="Cho'tka o'lchami" value={size} min={4} max={80} onChange={setSize} /> {size}px
              </div>
              <Avatar name="Malika Rahimova" />
            </div>
            <Input placeholder="Masalan: zig'ir matodan yozgi ko'ylak" aria-label="Tavsif" />
            <div className="flex flex-wrap gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm">Oynani ochish</Button>
                </DialogTrigger>
                <DialogContent title="Portfolioga nashr" description="Spring animatsiyali oyna.">
                  <p className="text-[14px] text-grey-1">Mazmun</p>
                </DialogContent>
              </Dialog>
              <Button size="sm" onClick={() => toast.success("Saqlandi")}>
                Toast
              </Button>
              <Button size="sm" onClick={() => toast.error("Render chiqmadi, qaytadan urinib ko'ring")}>
                Xato toast
              </Button>
            </div>
          </div>
          <div className="ml-card space-y-2 p-4">
            <Skeleton className="h-14" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-label="Namuna rasmlar">
        {[1, 2, 3, 4].map((n) => (
          <Media key={n} src={`/media/process/${n}.webp`} alt={`Jarayon ${n}`} className="h-40 rounded-card" sizes="300px" />
        ))}
      </section>
    </div>
  );
}
