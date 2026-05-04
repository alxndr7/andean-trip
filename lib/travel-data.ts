export type TourType = "Full day" | "Half day";

export interface Tour {
  id: string;
  hotelId: string;
  name: string;
  durationHours: number;
  type: TourType;
  description: string;
  image: string;
  tags: string[];
}

export interface Hotel {
  id: string;
  name: string;
  city: string;
  region: string;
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
        type: "Half day",
        description: "Recorrido guiado por Plaza Mayor, convento y catacumbas coloniales.",
        image: "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "city"]
      },
      {
        id: "lima-barranco",
        hotelId: "lima",
        name: "Barranco Art Walk",
        durationHours: 4,
        type: "Half day",
        description: "Galerías, murales y cafés emblemáticos del distrito más creativo de Lima.",
        image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        tags: ["art", "walking"]
      },
      {
        id: "lima-magic-water",
        hotelId: "lima",
        name: "Magic Water Circuit",
        durationHours: 3,
        type: "Half day",
        description: "Show nocturno de fuentes iluminadas con traslado desde el hotel.",
        image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        tags: ["night", "family"]
      }
    ]
  },
  {
    id: "cusco",
    name: "Palacio del Inka",
    city: "Cusco",
    region: "Sierra",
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
        type: "Full day",
        description: "Tren a Aguas Calientes, guiado en la ciudadela y retorno el mismo día.",
        image: "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80",
        tags: ["iconic", "train"]
      },
      {
        id: "cusco-city-tour",
        hotelId: "cusco",
        name: "Cusco City Tour",
        durationHours: 4,
        type: "Half day",
        description: "Qorikancha, Sacsayhuamán y templos históricos alrededor de la ciudad.",
        image: "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "easy"]
      },
      {
        id: "cusco-sacred-valley",
        hotelId: "cusco",
        name: "Sacred Valley Classic",
        durationHours: 8,
        type: "Full day",
        description: "Pisac, Ollantaytambo y Chinchero en una ruta panorámica de valle.",
        image: "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1200&q=80",
        tags: ["culture", "scenic"]
      },
      {
        id: "cusco-rainbow",
        hotelId: "cusco",
        name: "Rainbow Mountain Trek",
        durationHours: 10,
        type: "Full day",
        description: "Salida muy temprana para trekking de altura hacia Vinicunca.",
        image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
        tags: ["adventure", "hike"]
      }
    ]
  },
  {
    id: "puno",
    name: "Libertador Lake Titicaca",
    city: "Puno",
    region: "Altiplano",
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
        type: "Full day",
        description: "Navegación por el Titicaca con comunidades flotantes y almuerzo local.",
        image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
        tags: ["lake", "culture"]
      },
      {
        id: "puno-sillustani",
        hotelId: "puno",
        name: "Sillustani Sunset",
        durationHours: 4,
        type: "Half day",
        description: "Chullpas preincaicas y miradores con luz dorada al atardecer.",
        image: "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1200&q=80",
        tags: ["sunset", "history"]
      },
      {
        id: "puno-dinner",
        hotelId: "puno",
        name: "Andean Night Dinner",
        durationHours: 3,
        type: "Half day",
        description: "Cena con música local y menú regional dentro del hotel.",
        image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
        tags: ["night", "food"]
      }
    ]
  },
  {
    id: "arequipa",
    name: "Costa del Sol Arequipa",
    city: "Arequipa",
    region: "Sur",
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
        type: "Half day",
        description: "Recorrido por uno de los complejos coloniales más fotogénicos del Perú.",
        image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
        tags: ["history", "architecture"]
      },
      {
        id: "aqp-cooking",
        hotelId: "arequipa",
        name: "San Pedro Market & Cooking",
        durationHours: 4,
        type: "Half day",
        description: "Compra en mercado local y clase de cocina arequipeña con chef.",
        image: "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1200&q=80",
        tags: ["food", "local"]
      },
      {
        id: "aqp-colca",
        hotelId: "arequipa",
        name: "Colca Canyon Preview",
        durationHours: 10,
        type: "Full day",
        description: "Excursión larga con miradores, fauna andina y pueblos tradicionales.",
        image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
        tags: ["scenic", "adventure"]
      }
    ]
  },
  {
    id: "tinajani",
    name: "Tinajani Canyon Lodge",
    city: "Tinajani",
    region: "Altiplano",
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
        type: "Half day",
        description: "Caminata guiada entre formaciones rocosas y cañones erosionados.",
        image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        tags: ["scenic", "walking"]
      },
      {
        id: "tinajani-horseback",
        hotelId: "tinajani",
        name: "Altiplano Horseback Ride",
        durationHours: 5,
        type: "Half day",
        description: "Recorrido ecuestre por pampas altas y miradores abiertos del altiplano.",
        image: "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1200&q=80",
        tags: ["adventure", "outdoors"]
      },
      {
        id: "tinajani-photo",
        hotelId: "tinajani",
        name: "Tinajani Photo Expedition",
        durationHours: 8,
        type: "Full day",
        description: "Ruta completa de fotografía de paisaje con paradas al amanecer y tarde.",
        image: "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1200&q=80",
        tags: ["photo", "full day"]
      }
    ]
  }
];
