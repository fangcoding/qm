// Starter dataset: 12 native, original quotes (6 Arabic, 6 English).
// Each quote carries its own visual signature.

window.QUOTES = [
  {
    id: "ar-01",
    lang: "ar",
    text: "السكوت ليس غياباً، بل هو <span class=\"keyword\">المكان</span> الذي تلتقي فيه الكلمات بال<span class=\"keyword\">حقيقة</span>.",
    author: "— نورا الحكيم",
    category: "فلسفة",
    theme: {
      palette: { bg: "#0b0f1a", surface: "#131a2b", accent: "#d4af37" },
      fontStyle: "arAmiri",
      canvasEffect: "aurora-pulse",
      textAnimation: "blur-reveal"
    }
  },
  {
    id: "ar-02",
    lang: "ar",
    text: "لا تطلب من <span class=\"keyword\">الظلام</span> أن يضيء، بل كن أنت <span class=\"keyword\">الشعلة</span>.",
    author: "— كاتب مجهول",
    category: "وجودية",
    theme: {
      palette: { bg: "#1a0b0b", surface: "#2b1313", accent: "#ff6b4a" },
      fontStyle: "arCairo",
      canvasEffect: "embers",
      textAnimation: "rise-stagger"
    }
  },
  {
    id: "ar-03",
    lang: "ar",
    text: "<span class=\"keyword\">الخوف</span> هو الجسر الذي يربط بين ما نحن عليه وما يمكن أن <span class=\"keyword\">نكون</span>.",
    author: "— س. ميرا",
    category: "نفس",
    theme: {
      palette: { bg: "#0a1016", surface: "#0f1a24", accent: "#4fd1c5" },
      fontStyle: "arTajawal",
      canvasEffect: "cosmic-dust",
      textAnimation: "decipher"
    }
  },
  {
    id: "ar-04",
    lang: "ar",
    text: "الزمن لا يمر، بل <span class=\"keyword\">نحن</span> من نمر خلاله.",
    author: "— ل. الحارثي",
    category: "زمن",
    theme: {
      palette: { bg: "#120a1a", surface: "#1e1029", accent: "#b794f4" },
      fontStyle: "arAmiri",
      canvasEffect: "geometric-void",
      textAnimation: "typewriter-pulse"
    }
  },
  {
    id: "ar-05",
    lang: "ar",
    text: "الوجع ليس <span class=\"keyword\">عدواً</span>، بل <span class=\"keyword\">معلماً</span> يتحدث بلغة الأعصاب.",
    author: "— ط. القاسم",
    category: "ألم",
    theme: {
      palette: { bg: "#14100a", surface: "#221b10", accent: "#f6ad55" },
      fontStyle: "arCairo",
      canvasEffect: "embers",
      textAnimation: "blur-reveal"
    }
  },
  {
    id: "ar-06",
    lang: "ar",
    text: "<span class=\"keyword\">الحرية</span> تبدأ حيث تنتهي <span class=\"keyword\">الرغبة</span> في إرضاء الآخرين.",
    author: "— م. اليامي",
    category: "حرية",
    theme: {
      palette: { bg: "#0a1410", surface: "#0f221a", accent: "#68d391" },
      fontStyle: "arTajawal",
      canvasEffect: "aurora-pulse",
      textAnimation: "rise-stagger"
    }
  },
  {
    id: "en-01",
    lang: "en",
    text: "We do not fear the <span class=\"keyword\">dark</span>; we fear what the dark <span class=\"keyword\">reveals</span> about us.",
    author: "— E. Vane",
    category: "Existential",
    theme: {
      palette: { bg: "#0a0a0f", surface: "#13131a", accent: "#e2e8f0" },
      fontStyle: "enCinzel",
      canvasEffect: "cosmic-dust",
      textAnimation: "blur-reveal"
    }
  },
  {
    id: "en-02",
    lang: "en",
    text: "Every <span class=\"keyword\">silence</span> is a conversation we refused to <span class=\"keyword\">have</span>.",
    author: "— R. Cole",
    category: "Language",
    theme: {
      palette: { bg: "#0f0a1a", surface: "#1a1029", accent: "#d6bcfa" },
      fontStyle: "enPlayfair",
      canvasEffect: "aurora-pulse",
      textAnimation: "rise-stagger"
    }
  },
  {
    id: "en-03",
    lang: "en",
    text: "The <span class=\"keyword\">self</span> is not a thing you find, but a <span class=\"keyword\">fire</span> you tend.",
    author: "— J. Mercer",
    category: "Identity",
    theme: {
      palette: { bg: "#1a0e0a", surface: "#291610", accent: "#f6ad55" },
      fontStyle: "enSpace",
      canvasEffect: "embers",
      textAnimation: "decipher"
    }
  },
  {
    id: "en-04",
    lang: "en",
    text: "<span class=\"keyword\">Truth</span> does not arrive; it is <span class=\"keyword\">excavated</span>, layer by painful layer.",
    author: "— A. Whitfield",
    category: "Truth",
    theme: {
      palette: { bg: "#0a1014", surface: "#0f1a22", accent: "#4fd1c5" },
      fontStyle: "enCinzel",
      canvasEffect: "geometric-void",
      textAnimation: "typewriter-pulse"
    }
  },
  {
    id: "en-05",
    lang: "en",
    text: "<span class=\"keyword\">Hope</span> is the quietest form of <span class=\"keyword\">courage</span>.",
    author: "— S. Laurent",
    category: "Courage",
    theme: {
      palette: { bg: "#0a1210", surface: "#0f201a", accent: "#68d391" },
      fontStyle: "enPlayfair",
      canvasEffect: "cosmic-dust",
      textAnimation: "blur-reveal"
    }
  },
  {
    id: "en-06",
    lang: "en",
    text: "We <span class=\"keyword\">become</span> what we repeatedly refuse to <span class=\"keyword\">examine</span>.",
    author: "— D. Kwan",
    category: "Reflection",
    theme: {
      palette: { bg: "#120a14", surface: "#1e1022", accent: "#f687b3" },
      fontStyle: "enSpace",
      canvasEffect: "aurora-pulse",
      textAnimation: "rise-stagger"
    }
  },
  { id: "ar-07", lang: "ar", text: "الحياة لا تطلب منك أن تكون قوياً، بل أن تكون <span class=\"keyword\">صادقاً</span>.", author: "— ي. النجار", category: "صدق", theme: { palette: { bg: "#0a1018", surface: "#101a28", accent: "#60a5fa" }, fontStyle: "arCairo", canvasEffect: "cosmic-dust", textAnimation: "blur-reveal" } },
  { id: "ar-08", lang: "ar", text: "الصمت بعد <span class=\"keyword\">الصراخ</span> هو المكان الذي تلتقي فيه <span class=\"keyword\">الروح</span> بنفسها.", author: "— ر. الحمادي", category: "تأمل", theme: { palette: { bg: "#160a1a", surface: "#24102a", accent: "#c084fc" }, fontStyle: "arAmiri", canvasEffect: "aurora-pulse", textAnimation: "rise-stagger" } },
  { id: "ar-09", lang: "ar", text: "لا تخش <span class=\"keyword\">النهاية</span>، بل اخشى أن تعيش بلا <span class=\"keyword\">بداية</span>.", author: "— ك. المطيري", category: "وجودية", theme: { palette: { bg: "#1a0a0e", surface: "#2a1016", accent: "#fb7185" }, fontStyle: "arTajawal", canvasEffect: "embers", textAnimation: "decipher" } },
  { id: "ar-10", lang: "ar", text: "الحكمة ليست معرفة الإجابات، بل <span class=\"keyword\">تحمل</span> الأسئلة.", author: "— د. السبيعي", category: "حكمة", theme: { palette: { bg: "#0a1a14", surface: "#102a1e", accent: "#34d399" }, fontStyle: "arCairo", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } },
  { id: "ar-11", lang: "ar", text: "كل <span class=\"keyword\">جرح</span> هو باب، وكل باب هو <span class=\"keyword\">اختيار</span>.", author: "— ف. العتيبي", category: "ألم", theme: { palette: { bg: "#12100a", surface: "#221e10", accent: "#fbbf24" }, fontStyle: "arAmiri", canvasEffect: "embers", textAnimation: "blur-reveal" } },
  { id: "ar-12", lang: "ar", text: "الوقت لا يشفى، بل <span class=\"keyword\">نحن</span> من نتعلم أن نعيش مع <span class=\"keyword\">الندوب</span>.", author: "— ن. الدوسري", category: "زمن", theme: { palette: { bg: "#0a0f14", surface: "#101a24", accent: "#38bdf8" }, fontStyle: "arTajawal", canvasEffect: "cosmic-dust", textAnimation: "rise-stagger" } },
  { id: "ar-13", lang: "ar", text: "الحقيقة لا تحتاج إلى <span class=\"keyword\">دفاع</span>، بل إلى <span class=\"keyword\">شجاعة</span>.", author: "— ه. الشمري", category: "حقيقة", theme: { palette: { bg: "#140a1a", surface: "#22102a", accent: "#a78bfa" }, fontStyle: "arCairo", canvasEffect: "aurora-pulse", textAnimation: "decipher" } },
  { id: "ar-14", lang: "ar", text: "الوحدة ليست غياب الآخرين، بل <span class=\"keyword\">حضور</span> الذات.", author: "— م. القحطاني", category: "ذات", theme: { palette: { bg: "#0a1410", surface: "#10221a", accent: "#4ade80" }, fontStyle: "arAmiri", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } },
  { id: "ar-15", lang: "ar", text: "الأمل لا يضيء الظلام، بل <span class=\"keyword\">يمنعك</span> من أن تصبح جزءاً منه.", author: "— س. العنزي", category: "أمل", theme: { palette: { bg: "#1a100a", surface: "#2a1a10", accent: "#fb923c" }, fontStyle: "arTajawal", canvasEffect: "embers", textAnimation: "blur-reveal" } },
  { id: "ar-16", lang: "ar", text: "الكلمات تموت، لكن <span class=\"keyword\">المعنى</span> يتنفس في <span class=\"keyword\">الصمت</span>.", author: "— ل. الراشد", category: "لغة", theme: { palette: { bg: "#0f0a1a", surface: "#1a102a", accent: "#e879f9" }, fontStyle: "arCairo", canvasEffect: "aurora-pulse", textAnimation: "rise-stagger" } },
  { id: "ar-17", lang: "ar", text: "لا تطلب <span class=\"keyword\">السماح</span> من من لم يفهم <span class=\"keyword\">صمتكم</span>.", author: "— ع. الفهد", category: "تسامح", theme: { palette: { bg: "#100a14", surface: "#1e1022", accent: "#f472b6" }, fontStyle: "arAmiri", canvasEffect: "cosmic-dust", textAnimation: "decipher" } },
  { id: "ar-18", lang: "ar", text: "الموت ليس <span class=\"keyword\">النهاية</span>، بل <span class=\"keyword\">البداية</span> التي نخافها.", author: "— غ. الحارثي", category: "وجودية", theme: { palette: { bg: "#0a0a12", surface: "#121220", accent: "#94a3b8" }, fontStyle: "arTajawal", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } },
  { id: "en-07", lang: "en", text: "We are shaped more by what we <span class=\"keyword\">refuse</span> than by what we <span class=\"keyword\">choose</span>.", author: "— L. Hart", category: "Choice", theme: { palette: { bg: "#0a1018", surface: "#101a28", accent: "#60a5fa" }, fontStyle: "enSpace", canvasEffect: "cosmic-dust", textAnimation: "blur-reveal" } },
  { id: "en-08", lang: "en", text: "Grief is love with nowhere to <span class=\"keyword\">go</span>.", author: "— M. Solis", category: "Grief", theme: { palette: { bg: "#160a1a", surface: "#24102a", accent: "#c084fc" }, fontStyle: "enPlayfair", canvasEffect: "aurora-pulse", textAnimation: "rise-stagger" } },
  { id: "en-09", lang: "en", text: "The mind is a room we furnish with our <span class=\"keyword\">fears</span>.", author: "— K. Byrne", category: "Mind", theme: { palette: { bg: "#1a0a0e", surface: "#2a1016", accent: "#fb7185" }, fontStyle: "enSpace", canvasEffect: "embers", textAnimation: "decipher" } },
  { id: "en-10", lang: "en", text: "Discipline is choosing what you want <span class=\"keyword\">most</span> over what you want <span class=\"keyword\">now</span>.", author: "— J. Roth", category: "Discipline", theme: { palette: { bg: "#0a1a14", surface: "#102a1e", accent: "#34d399" }, fontStyle: "enCinzel", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } },
  { id: "en-11", lang: "en", text: "Every wound is a <span class=\"keyword\">doorway</span>, every doorway a <span class=\"keyword\">choice</span>.", author: "— F. Hale", category: "Pain", theme: { palette: { bg: "#12100a", surface: "#221e10", accent: "#fbbf24" }, fontStyle: "enPlayfair", canvasEffect: "embers", textAnimation: "blur-reveal" } },
  { id: "en-12", lang: "en", text: "Time does not heal; we learn to live beside the <span class=\"keyword\">scars</span>.", author: "— N. Drew", category: "Time", theme: { palette: { bg: "#0a0f14", surface: "#101a24", accent: "#38bdf8" }, fontStyle: "enSpace", canvasEffect: "cosmic-dust", textAnimation: "rise-stagger" } },
  { id: "en-13", lang: "en", text: "Truth needs no <span class=\"keyword\">defense</span>, only <span class=\"keyword\">courage</span>.", author: "— H. Vale", category: "Truth", theme: { palette: { bg: "#140a1a", surface: "#22102a", accent: "#a78bfa" }, fontStyle: "enCinzel", canvasEffect: "aurora-pulse", textAnimation: "decipher" } },
  { id: "en-14", lang: "en", text: "Loneliness is not the absence of others, but the <span class=\"keyword\">presence</span> of self.", author: "— M. Quinn", category: "Self", theme: { palette: { bg: "#0a1410", surface: "#10221a", accent: "#4ade80" }, fontStyle: "enPlayfair", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } },
  { id: "en-15", lang: "en", text: "Hope does not light the dark; it keeps you from becoming <span class=\"keyword\">part</span> of it.", author: "— S. Reed", category: "Hope", theme: { palette: { bg: "#1a100a", surface: "#2a1a10", accent: "#fb923c" }, fontStyle: "enSpace", canvasEffect: "embers", textAnimation: "blur-reveal" } },
  { id: "en-16", lang: "en", text: "Words die, but <span class=\"keyword\">meaning</span> breathes in <span class=\"keyword\">silence</span>.", author: "— L. Marsh", category: "Language", theme: { palette: { bg: "#0f0a1a", surface: "#1a102a", accent: "#e879f9" }, fontStyle: "enCinzel", canvasEffect: "aurora-pulse", textAnimation: "rise-stagger" } },
  { id: "en-17", lang: "en", text: "Do not seek <span class=\"keyword\">forgiveness</span> from those who never understood your <span class=\"keyword\">silence</span>.", author: "— A. Frost", category: "Forgiveness", theme: { palette: { bg: "#100a14", surface: "#1e1022", accent: "#f472b6" }, fontStyle: "enPlayfair", canvasEffect: "cosmic-dust", textAnimation: "decipher" } },
  { id: "en-18", lang: "en", text: "Death is not the <span class=\"keyword\">end</span>, but the beginning we <span class=\"keyword\">fear</span>.", author: "— G. Hargrove", category: "Existential", theme: { palette: { bg: "#0a0a12", surface: "#121220", accent: "#94a3b8" }, fontStyle: "enSpace", canvasEffect: "geometric-void", textAnimation: "typewriter-pulse" } }
];
