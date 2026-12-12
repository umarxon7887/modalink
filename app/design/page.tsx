"use client";
import { Brush, Eraser, Pencil, Redo2, Undo2, Upload } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { AiLabel, Avatar, Badge, Card, Chip, Input, SegmentedControl, Skeleton, Slider } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";

/** Design-system check page (replica-design step 4). Not linked from navigation. */
export default function DesignPage() {
  const [tab, setTab] = useState<"a" | "b" | "c" | "d">("a");
  const [size, setSize] = useState(24);
  const [chip, setChip] = useState("Minimal");
  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-10 px-6 py-10">
      <h1 className="text-large-title">Dizayn tizimi</h1>
      <section className="space-y-3">
        <h2 className="text-title2">Tipografiya</h2>
        <p className="text-large-title">Large Title 34</p>
        <p className="text-title">Title 28</p>
        <p className="text-title2">Title 2 · 22</p>
        <p className="text-headline">Headline 17</p>
        <p className="text-body">Body 17</p>
        <p className="text-callout">Callout 16</p>
        <p className="text-subhead text-muted">Subhead 15</p>
        <p className="text-footnote text-muted">Footnote 13 (minimal)</p>
      </section>
      <section className="flex flex-wrap items-center gap-3">
        <Button variant="ai">Render qilish</Button>
        <Button variant="primary">Portfolioga nashr</Button>
        <Button variant="ai">Tahlil qilish</Button>
        <Button>Ulashish</Button>
        <Button variant="plain">Bekor qilish</Button>
        <Button variant="ai-plain">AI maslahat</Button>
        <Button variant="destructive">O&apos;chirish</Button>
        <Button variant="primary" loading>Nashr qilinmoqda</Button>
        <Button variant="primary" size="pill">Yangi ish</Button>
      </section>
      <section className="flex flex-wrap items-center gap-2">
        <IconButton label="Yuklash"><Upload className="size-5" strokeWidth={1.75} /></IconButton>
        <IconButton label="Qalam" active><Pencil className="size-5" strokeWidth={1.75} /></IconButton>
        <IconButton label="O'chirg'ich"><Eraser className="size-5" strokeWidth={1.75} /></IconButton>
        <IconButton label="Cho'tka" tone="ai" active><Brush className="size-5" strokeWidth={1.75} /></IconButton>
        <IconButton label="Bekor qilish"><Undo2 className="size-5" strokeWidth={1.75} /></IconButton>
        <IconButton label="Qaytarish"><Redo2 className="size-5" strokeWidth={1.75} /></IconButton>
      </section>
      <section className="flex flex-wrap items-center gap-2">
        {["Minimal", "Etno", "Streetwear", "Klassik", "Avangard"].map((c) => (
          <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>{c}</Chip>
        ))}
        <Chip selected tone="ai">minimalizm</Chip>
      </section>
      <section className="flex flex-wrap items-center gap-2">
        <Badge tone="draft">Qoralama</Badge>
        <Badge tone="published">Nashr qilingan</Badge>
        <Badge tone="ready">Ishga tayyor</Badge>
        <Badge tone="ai">AI</Badge>
        <AiLabel n={3} />
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><p className="text-headline">Karta</p><p className="text-subhead text-muted">Surface + soya</p></Card>
        <Card className="space-y-2 p-5"><Skeleton className="h-24" /><Skeleton className="h-4 w-2/3" /></Card>
        <Card className="ai-shimmer flex h-32 items-center justify-center rounded-card text-subhead text-ai">AI kutish</Card>
      </section>
      <section className="flex flex-wrap items-center gap-6">
        <SegmentedControl label="Tablar" value={tab} onChange={setTab} className="w-96"
          options={[{ value: "a", label: "Variantlar" }, { value: "b", label: "AI maslahatchi" }, { value: "c", label: "Tarix" }, { value: "d", label: "Teglar" }]} />
        <div className="flex items-center gap-2 text-footnote text-muted">Cho&apos;tka <Slider label="Cho'tka o'lchami" value={size} min={4} max={80} onChange={setSize} /> {size}px</div>
        <Avatar name="Dilnoza Karimova" />
        <Input className="w-64" placeholder="Masalan: zig'ir matodan yozgi ko'ylak" aria-label="Tavsif" />
      </section>
      <section className="flex gap-3">
        <Dialog>
          <DialogTrigger asChild><Button>Oynani ochish</Button></DialogTrigger>
          <DialogContent title="Portfolioga nashr" description="Spring animatsiyali oyna.">
            <p className="text-subhead">Mazmun</p>
          </DialogContent>
        </Dialog>
        <Button onClick={() => toast.success("Saqlandi")}>Toast</Button>
        <Button onClick={() => toast.error("Render chiqmadi, qaytadan urinib ko'ring")}>Xato toast</Button>
      </section>
    </div>
  );
}
