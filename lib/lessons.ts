/** Learning row (spec §3.1): three short text lessons in Uzbek. */
export interface Lesson {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  sections: { heading: string; body: string }[];
}

export const LESSONS: Lesson[] = [
  {
    slug: "eskizni-tayyorlash",
    title: "Eskizni AI uchun qanday tayyorlash",
    summary: "Toza kontur, oq fon va bitta kiyim — render sifati shundan boshlanadi.",
    minutes: 3,
    sections: [
      { heading: "Oq fon va kontrast", body: "Eskizni oq qog'ozda, qora yoki to'q kulrang qalam bilan chizing. Soyalar va dog'lar AI uchun ortiqcha detal bo'lib qoladi." },
      { heading: "Bitta kiyim, old ko'rinish", body: "Bir rasmda bitta kiyim bo'lsin va u old tomondan chizilsin. Siluet, yeng va yoqa chiziqlari aniq yopilgan bo'lishi kerak." },
      { heading: "Detallarni ko'rsating", body: "Cho'ntak, tikuv, tugma kabi muhim detallarni aniq chizing — AI ularni saqlab qoladi. Mato va rangni tavsifda yozing." },
      { heading: "Suratga olish", body: "Telefonda kunduzi, tik yuqoridan suratga oling. Rasm 10 MB dan oshmasin (PNG yoki JPG)." },
    ],
  },
  {
    slug: "rang-uygunligi",
    title: "Rang uyg'unligi asoslari",
    summary: "Asosiy rang, yordamchi rang va urg'u: 60–30–10 qoidasi kiyimda.",
    minutes: 4,
    sections: [
      { heading: "60–30–10 qoidasi", body: "Kiyimning 60% asosiy rang, 30% yordamchi rang, 10% urg'u bo'lsin. Masalan: ko'k chopon, oltin kant, oq astar." },
      { heading: "Iliq va sovuq", body: "Iliq ranglar (terrakota, oltin) yaqinroq va faolroq ko'rinadi; sovuq ranglar (ko'k, yalpiz) tinch va yengil." },
      { heading: "Milliy palitralar", body: "Adras va atlasdagi ko'k-oltin, qizil-sariq uyg'unliklari zamonaviy siluetda ham yaxshi ishlaydi — bitta urg'u sifatida qo'llang." },
      { heading: "Variantlarni solishtiring", body: "Studio'dagi \"Rang variantlari\" vositasi bilan 4 ta palitrani yonma-yon ko'rib, eng kuchlisini tanlang." },
    ],
  },
  {
    slug: "portfolio",
    title: "Portfolioni qanday to'ldirish",
    summary: "Biznes uchun jarayon ham muhim: eskiz, render va variantlar hikoyasi.",
    minutes: 3,
    sections: [
      { heading: "Hikoya bilan ko'rsating", body: "Har bir loyiha sahifasida eskizdan tayyor ishgacha yo'lni ko'rsating. Bu sizning fikrlash jarayoningizni ochadi." },
      { heading: "Teglar va tavsif", body: "AI to'ldirgan nom, tavsif va teglarni tekshirib, o'zingizga xos qiling. Teglar Katalog qidiruvida topilishingizga yordam beradi." },
      { heading: "Muntazamlik", body: "Haftasiga bitta ish nashr qiling. Profildagi AI uslub xulosasi ishlaringiz ko'paygan sari aniqlashadi." },
      { heading: "Bog'lanish ma'lumoti", body: "Profilingizda Telegram yoki email qoldiring va \"Ishga tayyor\" belgisini yoqing." },
    ],
  },
];
