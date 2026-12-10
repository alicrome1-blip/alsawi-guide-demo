/* بيانات المرشد والموقع. المؤكد فقط مكتوب هنا، والناقص null لين يرسله المرشد. */
window.SITE = {
  guide: {
    nameAr: "عبدالله الصاوي",
    nameEn: "Abdullah Alsawi",
    titleAr: "مرشد سياحي في المدينة المنورة",
    license: "40000697",
    phone: "+966557575231",
    bio: null,
    languages: null,
    photo: null
  },
  links: {
    whatsapp: "https://wa.me/966557575231",
    instagram: "https://www.instagram.com/alsawitourguide/",
    tiktok: "https://www.tiktok.com/@alsawi.abdullah"
  },
  demo: true,
  /* اللغات اللي يتكلمها المرشد غير مؤكدة، فالحقل في الحجز «اللغة المفضلة» والمرشد يأكدها. */
  tourLanguages: [
    { id: "ar", label: "العربية" },
    { id: "en", label: "English" }
  ]
};
