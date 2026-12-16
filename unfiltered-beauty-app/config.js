/* Everything you may want to change lives in this file. Save it, then push to GitHub; Vercel updates the site. */
window.APP = {
  /* Supabase: Project Settings > API. The anon key is meant to be public. Never paste the service_role key here. */
  supabaseUrl: "https://gscgtpjqpmizyeadyfuv.supabase.co/rest/v1/",
  supabaseKey: "sb_publishable_1kS8l-03LWXgPa0NP94qcA_oOlOtjfr",

  name: "Unfiltered Beauty",
  tagline: "Lash extensions and brows at View Point Salon, Windhoek. Book online, pay the booking fee, get your slot.",
  currency: "N$",
  bookingFee: 100,
  extraFee: 30,
  extraLabel: "Cat eye, doll eye or similar style",
  whatsapp: "264813100723",          /* international format, digits only */
  phoneDisplay: "081 310 0723",
  address: "View Point Salon, Shanghai Street, Windhoek",
  mapQuery: "-22.5200825,17.0663376",   /* exact pin (latitude,longitude): used by the Get directions button */
  mapUrl: "https://www.google.com/maps/search/?api=1&query=-22.5200825,17.0663376",   /* opens her exact pin */
  addressNote: "",
  hours: "Mon to Sat, 09:00 to 19:00",
  openDays: [1, 2, 3, 4, 5, 6],       /* 0 Sunday, 1 Monday ... 6 Saturday. The owner app can change these. */
  slots: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"],
  social: [
    { name: "TikTok", label: "@unfilteredbeauty15", url: "https://www.tiktok.com/@unfilteredbeauty15" },
    { name: "Instagram", label: "@unfiltered_beauty", url: "https://www.instagram.com/unfiltered_beauty/" }
  ],

  /* special: true  = shown in the Lash special section (she can switch these off in the owner app)
     people: 2      = group booking
     extraOk: true  = the customer can tick the cat eye style extra */
  services: [
    { id: "sp-yy", group: "Lash special", name: "YY lashes", price: 190, special: true, extraOk: true },
    { id: "sp-w", group: "Lash special", name: "W lashes", price: 190, special: true, extraOk: true },
    { id: "sp-classic", group: "Lash special", name: "Classic lashes", price: 190, special: true, extraOk: true },
    { id: "sp-cluster", group: "Lash special", name: "Cluster lashes", price: 80, special: true, extraOk: true },
    { id: "grp-cluster", group: "Group booking", name: "Cluster lashes for 2 people", price: 160, special: true, people: 2 },

    { id: "yy", group: "Lash sets", name: "YY lashes", price: 250, extraOk: true },
    { id: "w", group: "Lash sets", name: "W lashes", price: 250, extraOk: true },
    { id: "classic", group: "Lash sets", name: "Classic lashes", price: 250, extraOk: true },
    { id: "volume", group: "Lash sets", name: "Volume lashes", price: 250, extraOk: true },
    { id: "cluster", group: "Lash sets", name: "Cluster lashes", price: 100, extraOk: true },
    { id: "brow-lam", group: "Brows", name: "Brow lamination", price: 150 },
    { id: "brow-tint", group: "Brows", name: "Brow tint", price: 100 },
    { id: "refill12", group: "Refills", name: "Refill after 1 to 2 weeks", price: 100 },
    { id: "refill23", group: "Refills", name: "Refill after 2 to 3 weeks", price: 150 },
    { id: "refillother", group: "Refills", name: "Refill on another artist's work", price: 150 },
    { id: "removeown", group: "Removals", name: "Removal of our work", price: 70 },
    { id: "removeother", group: "Removals", name: "Removal of another artist's work", price: 100 }
  ],

  feeSteps: [
    "Pick your service, date and time below.",
    "Deposit the booking fee.",
    "Send your proof of payment on WhatsApp.",
    "We confirm your slot."
  ],
  rules: [
    "Come with clean lashes: no mascara, no eye makeup.",
    "Arrive on time. After 15 minutes late we may need to shorten or move your set.",
    "Cancel or move your appointment at least 24 hours before to keep your booking fee for next time.",
    "No-shows and late cancellations lose the booking fee.",
    "Please come alone, so there is space and quiet for the lash artist."
  ],
  care: [
    "Keep your lashes dry for the first 24 hours: no water, steam, sauna or swimming.",
    "Keep oil-based makeup removers and eye creams away from your lashes.",
    "Brush your lashes gently every day with a clean lash brush.",
    "Don't pick, pull or rub them. Removal is done at the studio.",
    "Sleep on your back or side when you can.",
    "Book your refill before your lashes thin out. Earlier refills cost less."
  ]
};
