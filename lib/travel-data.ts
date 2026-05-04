export type TourType = "full_day" | "half_day" | "night";

export interface TourBlock {
  label: string;
  durationHours: number;
}

export interface Tour {
  id: string;
  hotelId: string;
  name: string;
  durationHours: number;
  type: TourType;
  description: string;
  image: string;
  tags: string[];
  startTime?: string;
  blocks?: TourBlock[];
}

export interface Hotel {
  id: string;
  name: string;
  city: string;
  region: string;
  altitude: string;
  bestFor: string;
  category: string;
  atmosphere: string;
  accent: string;
  accentSoft: string;
  glow: string;
  tagline: string;
  description: string;
  lat: number;
  lng: number;
  image: string;
  tours: Tour[];
}

export const hotels: Hotel[] = [
  {
    id: "lima",
    name: "Casa Andina Miraflores",
    city: "Lima",
    region: "Costa",
    altitude: "154 m",
    bestFor: "City culture",
    category: "Coastal stay",
    atmosphere: "#6d9ecb",
    accent: "#4f7ea8",
    accentSoft: "rgba(79, 126, 168, 0.16)",
    glow: "rgba(79, 126, 168, 0.22)",
    tagline: "Base urbana con acceso rápido al centro histórico y Barranco.",
    description: "Ideal para iniciar el viaje con experiencias culturales suaves antes de subir a altura.",
    lat: -12.1211,
    lng: -77.0297,
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "lima-catacombs",
        hotelId: "lima",
        name: "Historic Center & Catacombs",
        durationHours: 5,
        type: "half_day",
        description: "Recorrido guiado por Plaza Mayor, convento y catacumbas coloniales.",
        image: "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "city"],
        startTime: "09:30",
        blocks: [
          { label: "Hotel departure", durationHours: 0.5 },
          { label: "Historic center walking circuit", durationHours: 3.5 },
          { label: "Catacombs and return", durationHours: 1 }
        ]
      },
      {
        id: "lima-barranco",
        hotelId: "lima",
        name: "Barranco Art Walk",
        durationHours: 4,
        type: "half_day",
        description: "Galerías, murales y cafés emblemáticos del distrito más creativo de Lima.",
        image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        tags: ["art", "walking"],
        startTime: "15:00",
        blocks: [
          { label: "Transfer to Barranco", durationHours: 0.5 },
          { label: "Art district walk", durationHours: 2.5 },
          { label: "Cafe stop and return", durationHours: 1 }
        ]
      },
      {
        id: "lima-magic-water",
        hotelId: "lima",
        name: "Magic Water Circuit",
        durationHours: 3,
        type: "night",
        description: "Show nocturno de fuentes iluminadas con traslado desde el hotel.",
        image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        tags: ["night", "family"],
        startTime: "19:00",
        blocks: [
          { label: "Evening transfer", durationHours: 0.5 },
          { label: "Circuit and light show", durationHours: 2 },
          { label: "Return to hotel", durationHours: 0.5 }
        ]
      }
    ]
  },
  {
    id: "cusco",
    name: "Palacio del Inka",
    city: "Cusco",
    region: "Sierra",
    altitude: "3,400 m",
    bestFor: "Heritage journeys",
    category: "Mountain stay",
    atmosphere: "#b88a4a",
    accent: "#a06d2d",
    accentSoft: "rgba(160, 109, 45, 0.16)",
    glow: "rgba(160, 109, 45, 0.2)",
    tagline: "Corazón cultural andino a 3,400 m con acceso inmediato al centro.",
    description: "Excelente nodo para combinar experiencias icónicas y días de aclimatación.",
    lat: -13.5211,
    lng: -71.9743,
    image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "cusco-machu-picchu",
        hotelId: "cusco",
        name: "Machu Picchu Full Day",
        durationHours: 12,
        type: "full_day",
        description: "Tren a Aguas Calientes, guiado en la ciudadela y retorno el mismo día.",
        image: "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80",
        tags: ["iconic", "train"],
        startTime: "06:00",
        blocks: [
          { label: "Early transfer to station", durationHours: 1.5 },
          { label: "Train journey and ascent", durationHours: 3.5 },
          { label: "Guided citadel visit", durationHours: 3 },
          { label: "Return to Cusco", durationHours: 4 }
        ]
      },
      {
        id: "cusco-city-tour",
        hotelId: "cusco",
        name: "Cusco City Tour",
        durationHours: 4,
        type: "half_day",
        description: "Qorikancha, Sacsayhuamán y templos históricos alrededor de la ciudad.",
        image: "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "easy"],
        startTime: "14:30",
        blocks: [
          { label: "Historic center departure", durationHours: 0.5 },
          { label: "Qorikancha and cathedral", durationHours: 1.5 },
          { label: "Sacsayhuaman circuit", durationHours: 2 }
        ]
      },
      {
        id: "cusco-sacred-valley",
        hotelId: "cusco",
        name: "Sacred Valley Classic",
        durationHours: 8,
        type: "full_day",
        description: "Pisac, Ollantaytambo y Chinchero en una ruta panorámica de valle.",
        image: "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1200&q=80",
        tags: ["culture", "scenic"],
        startTime: "08:30",
        blocks: [
          { label: "Valley departure", durationHours: 1 },
          { label: "Pisac and market", durationHours: 2 },
          { label: "Ollantaytambo and lunch", durationHours: 3 },
          { label: "Chinchero and return", durationHours: 2 }
        ]
      },
      {
        id: "cusco-rainbow",
        hotelId: "cusco",
        name: "Rainbow Mountain Trek",
        durationHours: 10,
        type: "full_day",
        description: "Salida muy temprana para trekking de altura hacia Vinicunca.",
        image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
        tags: ["adventure", "hike"],
        startTime: "05:30",
        blocks: [
          { label: "Very early departure", durationHours: 2.5 },
          { label: "Trek ascent", durationHours: 3 },
          { label: "Summit views and descent", durationHours: 2.5 },
          { label: "Drive back to hotel", durationHours: 2 }
        ]
      }
    ]
  },
  {
    id: "puno",
    name: "Libertador Lake Titicaca",
    city: "Puno",
    region: "Altiplano",
    altitude: "3,812 m",
    bestFor: "Lake rituals",
    category: "Lake stay",
    atmosphere: "#5386a6",
    accent: "#356b8b",
    accentSoft: "rgba(53, 107, 139, 0.16)",
    glow: "rgba(53, 107, 139, 0.2)",
    tagline: "Estancia frente al lago con salidas lacustres desde el muelle.",
    description: "Perfecto para concentrar experiencias isleñas sin cambiar de base.",
    lat: -15.8402,
    lng: -70.0219,
    image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "puno-uros",
        hotelId: "puno",
        name: "Uros & Taquile Islands",
        durationHours: 8,
        type: "full_day",
        description: "Navegación por el Titicaca con comunidades flotantes y almuerzo local.",
        image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
        tags: ["lake", "culture"],
        startTime: "08:30",
        blocks: [
          { label: "Pier departure", durationHours: 0.5 },
          { label: "Uros floating islands", durationHours: 2.5 },
          { label: "Taquile with local lunch", durationHours: 3.5 },
          { label: "Boat return", durationHours: 1.5 }
        ]
      },
      {
        id: "puno-sillustani",
        hotelId: "puno",
        name: "Sillustani Sunset",
        durationHours: 4,
        type: "half_day",
        description: "Chullpas preincaicas y miradores con luz dorada al atardecer.",
        image: "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1200&q=80",
        tags: ["sunset", "history"],
        startTime: "15:30",
        blocks: [
          { label: "Scenic transfer", durationHours: 1 },
          { label: "Archaeological walk", durationHours: 2 },
          { label: "Sunset viewpoints and return", durationHours: 1 }
        ]
      },
      {
        id: "puno-dinner",
        hotelId: "puno",
        name: "Andean Night Dinner",
        durationHours: 3,
        type: "night",
        description: "Cena con música local y menú regional dentro del hotel.",
        image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
        tags: ["night", "food"],
        startTime: "20:00",
        blocks: [
          { label: "Cocktail welcome", durationHours: 0.5 },
          { label: "Andean tasting dinner", durationHours: 2 },
          { label: "Live music finale", durationHours: 0.5 }
        ]
      }
    ]
  },
  {
    id: "arequipa",
    name: "Costa del Sol Arequipa",
    city: "Arequipa",
    region: "Sur",
    altitude: "2,335 m",
    bestFor: "Architectural calm",
    category: "Volcanic city",
    atmosphere: "#c77757",
    accent: "#b35e3b",
    accentSoft: "rgba(179, 94, 59, 0.16)",
    glow: "rgba(179, 94, 59, 0.2)",
    tagline: "Nodo elegante para mezclar patrimonio colonial y gastronomía.",
    description: "Buena escala final para bajar el ritmo y cerrar con experiencias urbanas.",
    lat: -16.3989,
    lng: -71.5369,
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "aqp-monastery",
        hotelId: "arequipa",
        name: "Santa Catalina Monastery",
        durationHours: 3,
        type: "half_day",
        description: "Recorrido por uno de los complejos coloniales más fotogénicos del Perú.",
        image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "architecture"],
        startTime: "09:00",
        blocks: [
          { label: "Walk to monastery", durationHours: 0.5 },
          { label: "Guided cloister visit", durationHours: 2 },
          { label: "Courtyard pause and return", durationHours: 0.5 }
        ]
      },
      {
        id: "aqp-cooking",
        hotelId: "arequipa",
        name: "San Pedro Market & Cooking",
        durationHours: 4,
        type: "half_day",
        description: "Compra en mercado local y clase de cocina arequipeña con chef.",
        image: "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1200&q=80",
        tags: ["food", "local"],
        startTime: "14:30",
        blocks: [
          { label: "Market sourcing", durationHours: 1.5 },
          { label: "Hands-on cooking session", durationHours: 2 },
          { label: "Shared late lunch", durationHours: 0.5 }
        ]
      },
      {
        id: "aqp-colca",
        hotelId: "arequipa",
        name: "Colca Canyon Preview",
        durationHours: 10,
        type: "full_day",
        description: "Excursión larga con miradores, fauna andina y pueblos tradicionales.",
        image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
        tags: ["scenic", "adventure"],
        startTime: "07:00",
        blocks: [
          { label: "Volcano route departure", durationHours: 2.5 },
          { label: "Canyon viewpoints", durationHours: 3 },
          { label: "Village stop and fauna spotting", durationHours: 2.5 },
          { label: "Return to Arequipa", durationHours: 2 }
        ]
      }
    ]
  },
  {
    id: "tinajani",
    name: "Tinajani Canyon Lodge",
    city: "Tinajani",
    region: "Altiplano",
    altitude: "3,980 m",
    bestFor: "Remote landscapes",
    category: "Highland retreat",
    atmosphere: "#b67d42",
    accent: "#9f6323",
    accentSoft: "rgba(159, 99, 35, 0.16)",
    glow: "rgba(159, 99, 35, 0.2)",
    tagline: "Parada escénica entre Cusco y Puno con experiencias de paisaje.",
    description: "Base remota para sumar naturaleza, fotografía y ruta andina en un solo nodo.",
    lat: -14.3086,
    lng: -70.9962,
    image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "tinajani-canyon",
        hotelId: "tinajani",
        name: "Tinajani Canyon Walk",
        durationHours: 4,
        type: "half_day",
        description: "Caminata guiada entre formaciones rocosas y cañones erosionados.",
        image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        tags: ["scenic", "walking"],
        startTime: "09:30",
        blocks: [
          { label: "Canyon approach", durationHours: 0.5 },
          { label: "Guided rock trail", durationHours: 2.5 },
          { label: "Tea break and return", durationHours: 1 }
        ]
      },
      {
        id: "tinajani-horseback",
        hotelId: "tinajani",
        name: "Altiplano Horseback Ride",
        durationHours: 5,
        type: "half_day",
        description: "Recorrido ecuestre por pampas altas y miradores abiertos del altiplano.",
        image: "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1200&q=80",
        tags: ["adventure", "outdoors"],
        startTime: "15:00",
        blocks: [
          { label: "Stable prep", durationHours: 0.5 },
          { label: "Horseback highland circuit", durationHours: 3.5 },
          { label: "Golden hour return", durationHours: 1 }
        ]
      },
      {
        id: "tinajani-photo",
        hotelId: "tinajani",
        name: "Tinajani Photo Expedition",
        durationHours: 8,
        type: "full_day",
        description: "Ruta completa de fotografía de paisaje con paradas al amanecer y tarde.",
        image: "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1200&q=80",
        tags: ["photo", "full day"],
        startTime: "06:30",
        blocks: [
          { label: "Sunrise departure", durationHours: 1.5 },
          { label: "Canyon photo scouting", durationHours: 3 },
          { label: "Picnic and midday reset", durationHours: 1.5 },
          { label: "Afternoon light session", durationHours: 2 }
        ]
      }
    ]
  },
  {
    id: "paracas",
    name: "Hotel Paracas",
    city: "Paracas",
    region: "Costa Sur",
    altitude: "12 m",
    bestFor: "Ocean escape",
    category: "Seaside reserve",
    atmosphere: "#7ba9b0",
    accent: "#5b8d97",
    accentSoft: "rgba(91, 141, 151, 0.16)",
    glow: "rgba(91, 141, 151, 0.18)",
    tagline: "Refugio costero para combinar islas, desierto y descanso frente al Pacífico.",
    description: "Una escala suave junto al mar para sumar naturaleza costera y ritmo relajado al viaje andino.",
    lat: -13.8345,
    lng: -76.2519,
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    tours: [
      {
        id: "paracas-ballenas",
        hotelId: "paracas",
        name: "Ballestas Islands Cruise",
        durationHours: 4,
        type: "half_day",
        description: "Navegación temprana para fauna marina, geoglifos costeros y acantilados.",
        image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
        tags: ["wildlife", "coast"],
        startTime: "08:30",
        blocks: [
          { label: "Marina check-in", durationHours: 0.5 },
          { label: "Ballestas wildlife cruise", durationHours: 2.5 },
          { label: "Harbor return", durationHours: 1 }
        ]
      },
      {
        id: "paracas-reserve",
        hotelId: "paracas",
        name: "Paracas Reserve Sunset",
        durationHours: 5,
        type: "half_day",
        description: "Ruta escénica por desierto costero y playas rojizas con luz de tarde.",
        image: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=80",
        tags: ["sunset", "scenic"],
        startTime: "15:30",
        blocks: [
          { label: "Reserve departure", durationHours: 1 },
          { label: "Desert coastline circuit", durationHours: 2.5 },
          { label: "Sunset stop and return", durationHours: 1.5 }
        ]
      },
      {
        id: "paracas-buggy",
        hotelId: "paracas",
        name: "Dunes & Coastal Picnic",
        durationHours: 8,
        type: "full_day",
        description: "Experiencia completa entre dunas, miradores y picnic privado frente al océano.",
        image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
        tags: ["adventure", "desert"],
        startTime: "09:00",
        blocks: [
          { label: "Dune launch", durationHours: 2 },
          { label: "Coastal viewpoints", durationHours: 2 },
          { label: "Private picnic", durationHours: 1.5 },
          { label: "Open desert return", durationHours: 2.5 }
        ]
      }
    ]
  }
];
