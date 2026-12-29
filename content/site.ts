// Every word and fact on the site. Edit text here; components only read from this file.
// Facts come only from the owner's brief (claude.md). Anything unknown stays a visible [TODO: ...].

export type House = {
  slug: string; // = photo folder in public/images/
  name: string;
  kind: string;
  guests: string;
  blurb: string;
  features?: string[]; // shown for the large card only
  message: string; // pre-filled WhatsApp text
  /** Story-style video tour: when each room starts (seconds), and where to stop (before the video's own end card). */
  tour?: { end: number; parts: { at: number; label: string; photo?: string }[] }; // photo: file-number prefix in the house folder, e.g. "03"
};

export const site = {
  name: "Forest Point Homes",
  wordmark: "FOREST POINT HOMES",
  tagline: "A home rooted in nature.",
  url: "https://forestpointhomes.in",
  domain: "forestpointhomes.in",
  location: {
    text: "Begihalli, near Bannerghatta, Bengaluru",
    mapsUrl: "https://maps.app.goo.gl/DKDjCVvhCnyAh8LN8",
  },
  contact: {
    phone: "+91 96113 00422",
    tel: "+919611300422",
    whatsapp: "919611300422",
    email: "forestpointhomes@gmail.com",
    instagram: "forestpointhomes",
  },
  nav: [
    { label: "Houses", href: "#houses" },
    { label: "The land", href: "#land" },
    { label: "Nearby", href: "#nearby" },
  ],
  messages: {
    dates: "Hi, I would like to check dates at Forest Point Homes",
  },
  hero: {
    title: "A home rooted in nature.",
    subtitle: "Three mud homes on a forest cliff, 5 km from Bannerghatta Circle, Bengaluru.",
    cta: "Book Now",
    secondary: "See the houses",
    tourButton: "Watch the property tour",
  },
  /** Drone tour of the whole property (public/images/property). Same shape as a house tour. */
  tour: {
    name: "Forest Point Homes",
    message: "Hi, I watched the property tour and would like to check dates at Forest Point Homes",
    tour: { end: 74, parts: [{ at: 0, label: "Entrance" }, { at: 8, label: "The houses" }, { at: 24, label: "Garden and orchard" }, { at: 52, label: "The land" }, { at: 60, label: "Back to the houses" }] },
  } as Pick<House, "name" | "message" | "tour">,
  intro: {
    label: "A forest stay near Bannerghatta",
    heading: "Wake up on the edge of the forest, just outside the city.",
    body: "Three houses built from mud blocks sit on a cliff inside a fruit orchard. Every bedroom looks out over the forest through a bay window. Come for a quiet weekend, a family celebration or a team retreat.",
  },
  houses: {
    label: "The houses",
    heading: ["Three mud homes,", "each one yours alone."],
    body: "Book one house, or take all three for a group of 35 to 40. Every house has its own kitchen, so your stay runs on your own time.",
    list: [
      {
        slug: "kasthuri-vana",
        name: "Kasthuri Vana",
        kind: "Grand villa",
        guests: "10 to 12",
        blurb: "Our grand villa, for 10 to 12 guests. One bedroom has two queen beds and a deep bay window over the trees.",
        features: [
          "3 air-conditioned bedrooms, each with its own bathroom",
          "Bay windows and balconies facing the forest",
          "Fully equipped kitchen for cooking your own meals",
          "Free Wi-Fi",
          "Sleeps 10 to 12",
        ],
        message: "Hi, I would like to check dates for Kasthuri Vana",
        tour: { end: 99, parts: [{ at: 0, label: "Outside", photo: "01" }, { at: 18, label: "Living room", photo: "03" }, { at: 35, label: "Kitchen", photo: "04" }, { at: 42, label: "Ground-floor bedrooms", photo: "05" }, { at: 57, label: "First-floor room", photo: "02" }, { at: 90, label: "Balcony view", photo: "06" }] },
      },
      {
        slug: "solai-vana",
        name: "Solai Vana",
        kind: "Classic villa",
        guests: "8 to 10",
        blurb: "For 8 to 10 guests. Three AC bedrooms with bathrooms, bay windows, a full kitchen and Wi-Fi.",
        message: "Hi, I would like to check dates for Solai Vana",
        tour: { end: 72, parts: [{ at: 0, label: "Outside", photo: "01" }, { at: 9, label: "Living room and kitchen", photo: "03" }, { at: 39, label: "Ground-floor bedrooms", photo: "02" }, { at: 57, label: "First-floor room", photo: "05" }] },
      },
      {
        slug: "bangaru-vana",
        name: "Bangaru Vana",
        kind: "Classic villa",
        guests: "8 to 10",
        blurb: "For 8 to 10 guests. Three AC bedrooms with bathrooms, bay windows, balconies, a full kitchen and Wi-Fi.",
        message: "Hi, I would like to check dates for Bangaru Vana",
        tour: { end: 92, parts: [{ at: 0, label: "Outside", photo: "01" }, { at: 12, label: "Living room and kitchen", photo: "03" }, { at: 39, label: "Ground-floor bedrooms", photo: "05" }, { at: 60, label: "First-floor room", photo: "02" }, { at: 78, label: "Balcony view", photo: "06" }] },
      },
    ] satisfies House[],
  },
  land: {
    label: "The land",
    heading: "A cliff, an orchard and a 15,000 sq ft lawn to share.",
    mapAlt: "Illustrated map of the land: houses, lawn, orchard, watchtower", // [TODO: illustrated map]
    items: [
      { title: "The lawn", photo: "lawn", body: "15,000 sq ft of open grass for big get-togethers." },
      { title: "The watchtower", photo: "watchtower", body: "Climb up for the widest view of the forest." },
      { title: "The orchard walk", photo: "orchard", body: "A garden tour across our 1.5-acre farm of fruit and vegetables." },
      { title: "Campfire and BBQ", photo: "campfire", body: "Set up on request, for evenings under the trees." },
      { title: "Short treks", photo: "trek", body: "Guided short treks into the forest, on request." },
      { title: "Outdoor games", photo: "outdoor-games", body: "Football, cricket, badminton and volleyball on the lawn." },
    ],
  },
  story: {
    label: "Our story",
    heading: "Why Forest Point Homes exists",
    cards: [
      {
        title: "Built from the earth",
        shape: "arch",
        body: "Three friends fell for the Bannerghatta forest and wanted to live beside it. The houses they built are mostly earth and stone: mud blocks with only five to seven percent cement, and roofs without steel or concrete. The mud walls keep the rooms cool, and skylights, solar panels and rainwater harvesting do the rest. Building took two years and finished in 2023.",
      },
      {
        title: "Grown on 1.5 acres",
        shape: "leaf",
        body: "Around the houses is a 1.5-acre farm of fruit trees and vegetable beds. Ask for a garden tour and see what is growing while you are here.",
      },
      {
        title: "On the edge of the forest",
        shape: "ridge",
        body: "The houses sit on a cliff, with the forest spread out below. Climb the watchtower for the widest view, and leave a window open in the evening for the cool forest air.",
      },
    ],
  },
  nearby: {
    label: "Nearby",
    heading: "More forest, just down the road",
    places: [
      {
        tag: "Wildlife",
        name: "Bannerghatta National Park",
        photo: "bannerghatta-national-park",
        body: "The protected forest next door, part of a corridor for wild elephants. Its Biological Park has a zoo and safaris for lions, tigers, herbivores and bears.",
      },
      {
        tag: "Nature",
        name: "Butterfly Park",
        photo: "butterfly-park",
        body: "India's first butterfly enclosure, inside Bannerghatta Biological Park. Walk through a 10,000 sq ft domed conservatory with a small waterfall, and a butterfly museum.",
      },
      {
        tag: "Activity",
        name: "Kart 2 Cafe",
        photo: "kart-2-cafe",
        body: "Go-karting on an outdoor track on Bannerghatta Road, with snooker, foosball, board games and a café for the rest of the group.",
      },
      {
        tag: "Heritage",
        name: "Champakadhama Swamy Temple",
        photo: "champakadhama",
        body: "A Hoysala-era temple to Vishnu at the foot of the Bannerghatta hills, with a Lakshmi Narasimha shrine on the hill behind it.",
      },
      {
        tag: "Sunset",
        name: "Suvarnamukhi Temple",
        photo: "suvarnamukhi",
        body: "A sacred pond and Hanuman shrine on the hill at the edge of the national park. Locals walk up for the sunset.",
      },
      {
        tag: "Viewpoint",
        name: "Brew Hills",
        photo: "brew-hills",
        body: "A hill viewpoint close by, for open views early in the morning or as the sun goes down.",
      },
    ],
  },
  goodToKnow: {
    label: "Good to know",
    heading: "How a stay works",
    items: [
      { title: "Check-in 2 PM, check-out 11 AM", body: "Our caretaker welcomes you and stays on site." },
      { title: "Food your way", body: "Cook in your kitchen, ask for home-cooked meals, or order on Swiggy and Zomato." },
      { title: "Pets welcome", body: "Bring the dog." },
      { title: "Quiet outside after sunset", body: "This is a forest, so music moves indoors once it's dark." },
      { title: "Comforts covered", body: "Power backup, hot water, AC and plenty of parking." },
      { title: "Rates on request", body: "Message us your dates and group size for a quote." },
    ],
  },
  enquiry: {
    heading: "Tell us your dates.",
    body: "Say how many of you are coming and what the occasion is. We'll check availability and reply with a quote. Site visits are welcome too.",
    datesCta: "Book Now",
  },
} as const;
