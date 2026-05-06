export type DemoTransportMode = "auto" | "vuelo";
export type DemoTourType = "full_day" | "half_day" | "night";
export type TourPoiType = "town" | "viewpoint" | "station" | "landmark";

export interface TourStopDemo {
  id: string;
  name: string;
  description: string;
  image: string;
  estimatedTime: string;
  coordinates: [number, number];
}

export interface TourPoiDemo extends TourStopDemo {
  order: number;
  shortLabel: string;
  type: TourPoiType;
}

export interface TourDemo {
  id: string;
  hotelId: string;
  name: string;
  durationHours: number;
  type: DemoTourType;
  shortDescription: string;
  emotionalDescription: string;
  heroImage: string;
  galleryImages: string[];
  videoPlaceholder: string;
  tags: string[];
  includes: string[];
  steps: string[];
  stops: TourStopDemo[];
  routePois?: TourPoiDemo[];
  routeNarrative?: string;
}

export interface HotelDemo {
  id: string;
  name: string;
  city: string;
  region: string;
  coordinates: [number, number];
  description: string;
  images: string[];
  tours: TourDemo[];
}

export const andeanHotels: HotelDemo[] = [
  {
    id: "lima",
    name: "Casa Andina Miraflores",
    city: "Lima",
    region: "Costa",
    coordinates: [-77.0297, -12.1211],
    description: "Urban opening point for art, gastronomy and a gentle start before the Andes.",
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "lima-historic",
        hotelId: "lima",
        name: "Historic Center & Catacombs",
        durationHours: 5,
        type: "half_day",
        shortDescription: "Colonial plazas, hidden cloisters and Lima’s underground history.",
        emotionalDescription: "A slow cultural immersion through the ceremonial heart of the capital.",
        heroImage:
          "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Colonial corridors, candle-lit crypts and a plaza at golden hour.",
        tags: ["history", "architecture", "easy"],
        includes: ["Transport", "Guide", "Tickets"],
        steps: [
          "Depart from the hotel after breakfast.",
          "Walk the Plaza Mayor and surrounding ceremonial blocks.",
          "Enter the convent and descend into the catacombs.",
          "Pause for coffee before returning to Miraflores."
        ],
        stops: [
          {
            id: "lima-plaza",
            name: "Plaza Mayor",
            description: "Ceremonial square framed by arcades, balconies and republican façades.",
            image:
              "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:30",
            coordinates: [-77.0282, -12.0464]
          },
          {
            id: "lima-convent",
            name: "San Francisco Convent",
            description: "Library halls, baroque interiors and one of Lima’s most memorable underground chambers.",
            image:
              "https://images.unsplash.com/photo-1520637836862-4d197d17c90a?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "10:40",
            coordinates: [-77.027, -12.0469]
          },
          {
            id: "lima-barrio",
            name: "Old Lima Streets",
            description: "A slower final loop through carved balconies and local pastry shops.",
            image:
              "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "12:10",
            coordinates: [-77.0314, -12.0452]
          }
        ]
      },
      {
        id: "lima-barranco",
        hotelId: "lima",
        name: "Barranco Art Walk",
        durationHours: 4,
        type: "half_day",
        shortDescription: "Murals, galleries and slow cafés in Lima’s most creative district.",
        emotionalDescription: "A relaxed afternoon with color, music and coastal creative energy.",
        heroImage:
          "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Street musicians, painted walls and sunset light near the ocean cliffs.",
        tags: ["art", "walking", "city"],
        includes: ["Transport", "Guide"],
        steps: [
          "Transfer to Barranco.",
          "Walk galleries and mural lanes.",
          "Pause at a signature café.",
          "Return to the hotel before sunset."
        ],
        stops: [
          {
            id: "barranco-bridge",
            name: "Puente de los Suspiros",
            description: "Historic bridge and the emotional center of old Barranco.",
            image:
              "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "15:15",
            coordinates: [-77.0229, -12.1468]
          },
          {
            id: "barranco-gallery",
            name: "Gallery Circuit",
            description: "Independent art rooms, ateliers and hidden courtyards.",
            image:
              "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "16:05",
            coordinates: [-77.0213, -12.1445]
          },
          {
            id: "barranco-cafe",
            name: "Coffee Pause",
            description: "A final slow stop with sweets and live neighborhood rhythm.",
            image:
              "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "17:10",
            coordinates: [-77.0202, -12.1434]
          }
        ]
      }
    ]
  },
  {
    id: "cusco",
    name: "Palacio del Inka",
    city: "Cusco",
    region: "Sierra",
    coordinates: [-71.9743, -13.5211],
    description: "A heritage-rich base where iconic Andean journeys begin at high altitude.",
    images: [
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "cusco-machu",
        hotelId: "cusco",
        name: "Machu Picchu Full Day",
        durationHours: 12,
        type: "full_day",
        shortDescription: "Train journey, cloud forest ascent and guided citadel exploration.",
        emotionalDescription: "The cinematic flagship day of the Andes, built around anticipation and awe.",
        heroImage:
          "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Train windows, mist lifting over terraces and the first reveal of the citadel.",
        tags: ["iconic", "train", "heritage"],
        includes: ["Transport", "Guide", "Tickets", "Lunch"],
        steps: [
          "Very early transfer to the station.",
          "Train through the Sacred Valley.",
          "Guided circuit in Machu Picchu.",
          "Late return to Cusco."
        ],
        routeNarrative:
          "Your journey begins in Cusco, crosses the Sacred Valley, follows the Urubamba River corridor and continues toward Aguas Calientes before reaching Machu Picchu.",
        routePois: [
          {
            id: "mp-cusco-hotel",
            order: 1,
            name: "Palacio del Inka Departure",
            shortLabel: "Hotel departure",
            type: "landmark",
            description: "An early start from Cusco where the day begins before sunrise and the Andes are still quiet.",
            image:
              "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "05:20",
            coordinates: [-71.9743, -13.5211]
          },
          {
            id: "mp-poroy-station",
            order: 2,
            name: "Poroy Station",
            shortLabel: "Rail departure",
            type: "station",
            description: "A calm boarding point on the outskirts of Cusco where the journey starts to shift from city to rail rhythm.",
            image:
              "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "06:00",
            coordinates: [-72.0329, -13.4993]
          },
          {
            id: "mp-sacred-valley-view",
            order: 3,
            name: "Sacred Valley Scenic Route",
            shortLabel: "Scenic route",
            type: "viewpoint",
            description: "The road opens into wider Andean views with terraces, farmland and long mountain light across the valley.",
            image:
              "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "06:35",
            coordinates: [-72.0838, -13.3568]
          },
          {
            id: "mp-urubamba-valley",
            order: 4,
            name: "Urubamba Valley",
            shortLabel: "River valley",
            type: "viewpoint",
            description: "A softer, greener stretch where the route tracks the fertile basin and the Urubamba River corridor.",
            image:
              "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "07:10",
            coordinates: [-72.1158, -13.3047]
          },
          {
            id: "mp-ollantaytambo-town",
            order: 5,
            name: "Ollantaytambo Town",
            shortLabel: "Ollantaytambo",
            type: "town",
            description: "A historic Inca town of stone lanes and fortress walls where travelers transition fully into the valley journey.",
            image:
              "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "07:40",
            coordinates: [-72.263, -13.2584]
          },
          {
            id: "mp-train-viewpoint",
            order: 6,
            name: "Train Route Along the Urubamba",
            shortLabel: "Train viewpoint",
            type: "viewpoint",
            description: "A cinematic stretch where the rail line hugs the river and the valley begins tightening into cloud forest terrain.",
            image:
              "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "08:30",
            coordinates: [-72.3855, -13.1904]
          },
          {
            id: "mp-aguas-calientes",
            order: 7,
            name: "Aguas Calientes",
            shortLabel: "Gateway town",
            type: "town",
            description: "The final town on the route, wrapped by steep green walls and the anticipation of the final ascent.",
            image:
              "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:15",
            coordinates: [-72.545, -13.1547]
          },
          {
            id: "mp-citadel-entry",
            order: 8,
            name: "Machu Picchu Entrance",
            shortLabel: "Citadel arrival",
            type: "landmark",
            description: "The final approach to the sanctuary where terraces, granite walls and cloud forest drama come together.",
            image:
              "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "10:00",
            coordinates: [-72.545, -13.1631]
          }
        ],
        stops: [
          {
            id: "cusco-station",
            name: "Poroy / Ollantaytambo Rail Departure",
            description: "Boarding point for the scenic rail segment into the cloud forest corridor.",
            image:
              "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "06:20",
            coordinates: [-72.2056, -13.4208]
          },
          {
            id: "cusco-aguas",
            name: "Aguas Calientes",
            description: "Gateway town where the journey transitions from rail to mountain ascent.",
            image:
              "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:15",
            coordinates: [-72.545, -13.1547]
          },
          {
            id: "cusco-mp",
            name: "Machu Picchu Citadel",
            description: "Terraces, granite walls and dramatic ridge views at the heart of the experience.",
            image:
              "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "10:00",
            coordinates: [-72.545, -13.1631]
          }
        ]
      },
      {
        id: "cusco-valley",
        hotelId: "cusco",
        name: "Sacred Valley Classic",
        durationHours: 8,
        type: "full_day",
        shortDescription: "Markets, terraces and fortress towns across the valley basin.",
        emotionalDescription: "A broad scenic day that reveals how the Andes breathe between peaks and rivers.",
        heroImage:
          "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Open valley roads, market color and fortress silhouettes against big skies.",
        tags: ["culture", "scenic", "panoramic"],
        includes: ["Transport", "Guide", "Lunch"],
        steps: [
          "Depart through the upper valley.",
          "Visit Pisac and local craft markets.",
          "Continue to Ollantaytambo for lunch and ruins.",
          "Return via Chinchero."
        ],
        stops: [
          {
            id: "sv-pisac",
            name: "Pisac Terraces",
            description: "Mountain terraces and a layered market-town atmosphere.",
            image:
              "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:40",
            coordinates: [-71.8537, -13.4214]
          },
          {
            id: "sv-ollanta",
            name: "Ollantaytambo Fortress",
            description: "Stone stairways and military terraces above the valley floor.",
            image:
              "https://images.unsplash.com/photo-1604537466573-5e94508fd243?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "12:30",
            coordinates: [-72.263, -13.2584]
          },
          {
            id: "sv-chinchero",
            name: "Chinchero Village",
            description: "Textile traditions and broad mountain light on the return to Cusco.",
            image:
              "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "15:40",
            coordinates: [-72.043, -13.3928]
          }
        ]
      }
    ]
  },
  {
    id: "puno",
    name: "Libertador Lake Titicaca",
    city: "Puno",
    region: "Altiplano",
    coordinates: [-70.0219, -15.8402],
    description: "A lakefront base where ritual, horizon and slow navigation shape the stay.",
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "puno-uros",
        hotelId: "puno",
        name: "Uros & Taquile Islands",
        durationHours: 8,
        type: "full_day",
        shortDescription: "Boat day across the high-altitude lake with island communities.",
        emotionalDescription: "A meditative water journey where the horizon and local rhythm slow everything down.",
        heroImage:
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Reeds, still water, handwoven textiles and low silver light over the lake.",
        tags: ["lake", "culture", "boat"],
        includes: ["Transport", "Guide", "Lunch"],
        steps: [
          "Board at the hotel pier.",
          "Visit the floating islands of Uros.",
          "Continue to Taquile for lunch and weaving traditions.",
          "Return at golden hour."
        ],
        stops: [
          {
            id: "puno-pier",
            name: "Hotel Pier",
            description: "The lake threshold where the day opens onto water and sky.",
            image:
              "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "08:30",
            coordinates: [-69.9987, -15.8298]
          },
          {
            id: "puno-uros-stop",
            name: "Uros Floating Islands",
            description: "A first contact with living reed architecture and ancestral water culture.",
            image:
              "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:25",
            coordinates: [-69.9595, -15.8223]
          },
          {
            id: "puno-taquile",
            name: "Taquile Island",
            description: "A longer stop for lunch, terraces and weaving heritage above the lake.",
            image:
              "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "12:10",
            coordinates: [-69.6846, -15.7643]
          }
        ]
      },
      {
        id: "puno-sillustani",
        hotelId: "puno",
        name: "Sillustani Sunset",
        durationHours: 4,
        type: "half_day",
        shortDescription: "Pre-Inca funerary towers with warm highland evening light.",
        emotionalDescription: "A calm final arc into dusk, shaped by silence and ancient stone.",
        heroImage:
          "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Tall stone towers, open altiplano wind and a glowing horizon.",
        tags: ["sunset", "history", "altiplano"],
        includes: ["Transport", "Guide", "Tickets"],
        steps: [
          "Drive across the plateau.",
          "Walk the funerary towers.",
          "Pause for sunset views over the lagoon.",
          "Return after dusk."
        ],
        stops: [
          {
            id: "sillustani-lagoon",
            name: "Umayo Lagoon Viewpoint",
            description: "A broad opening onto water, wind and the silhouette of the towers.",
            image:
              "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "16:10",
            coordinates: [-70.1332, -15.7236]
          },
          {
            id: "sillustani-towers",
            name: "Sillustani Chullpas",
            description: "Circular stone funerary architecture rising over the highland plateau.",
            image:
              "https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "16:35",
            coordinates: [-70.1341, -15.7207]
          }
        ]
      }
    ]
  },
  {
    id: "arequipa",
    name: "Costa del Sol Arequipa",
    city: "Arequipa",
    region: "Sur",
    coordinates: [-71.5369, -16.3989],
    description: "A calmer volcanic city chapter for architecture, cuisine and softer endings.",
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "aqp-monastery",
        hotelId: "arequipa",
        name: "Santa Catalina Monastery",
        durationHours: 3,
        type: "half_day",
        shortDescription: "A photogenic labyrinth of cloisters, color and silence.",
        emotionalDescription: "A contemplative urban interlude full of shadow, color and textured stone.",
        heroImage:
          "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Painted cloisters, sun-washed alleys and a slower city tempo.",
        tags: ["architecture", "history", "easy"],
        includes: ["Guide", "Tickets"],
        steps: [
          "Walk from the historic core to the monastery.",
          "Explore cloisters and monastic streets.",
          "Pause in hidden courtyards before returning."
        ],
        stops: [
          {
            id: "aqp-monastery-main",
            name: "Monastery Main Cloister",
            description: "The heart of Santa Catalina with saturated walls and intimate passages.",
            image:
              "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:20",
            coordinates: [-71.5365, -16.3925]
          },
          {
            id: "aqp-courtyard",
            name: "Inner Courtyard",
            description: "A quiet stone chamber with flowers, light and cooling shade.",
            image:
              "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "10:15",
            coordinates: [-71.5356, -16.3921]
          }
        ]
      },
      {
        id: "aqp-cooking",
        hotelId: "arequipa",
        name: "San Pedro Market & Cooking",
        durationHours: 4,
        type: "half_day",
        shortDescription: "Market sourcing followed by a chef-led regional cooking session.",
        emotionalDescription: "A warm, sensory day shaped by ingredients, stories and shared tables.",
        heroImage:
          "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Local produce, chef gestures, market voices and slow shared plates.",
        tags: ["food", "local", "hands-on"],
        includes: ["Transport", "Guide", "Ingredients", "Meal"],
        steps: [
          "Browse produce and spices at San Pedro Market.",
          "Transfer to the kitchen studio.",
          "Cook a regional menu with a local chef.",
          "Share lunch together."
        ],
        stops: [
          {
            id: "aqp-market",
            name: "San Pedro Market",
            description: "A vibrant sourcing stop for cheeses, rocoto, herbs and regional produce.",
            image:
              "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "11:10",
            coordinates: [-71.5361, -16.4023]
          },
          {
            id: "aqp-kitchen",
            name: "Cooking Atelier",
            description: "A private kitchen space for chopping, seasoning and plating the final menu.",
            image:
              "https://images.unsplash.com/photo-1556911073-a517e752729c?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "12:00",
            coordinates: [-71.5311, -16.3981]
          }
        ]
      }
    ]
  },
  {
    id: "tinajani",
    name: "Tinajani Canyon Lodge",
    city: "Tinajani",
    region: "Altiplano",
    coordinates: [-70.9962, -14.3086],
    description: "Remote highland landscapes and sculptural canyons between Cusco and Puno.",
    images: [
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "tinajani-photo",
        hotelId: "tinajani",
        name: "Tinajani Photo Expedition",
        durationHours: 8,
        type: "full_day",
        shortDescription: "Light-chasing across eroded canyons, pampas and wide-altitude skies.",
        emotionalDescription: "A wild landscape immersion where time is guided by light rather than clocks.",
        heroImage:
          "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Wind over red rock corridors, high plains and long moving shadows.",
        tags: ["photo", "landscape", "remote"],
        includes: ["Transport", "Guide", "Picnic"],
        steps: [
          "Depart at first light into the canyon system.",
          "Stop for wide-angle landscape compositions.",
          "Pause for a remote picnic.",
          "Return for late-afternoon textures."
        ],
        stops: [
          {
            id: "tinajani-entry",
            name: "Canyon Entry Point",
            description: "The first broad reveal of red stone walls and carved channels.",
            image:
              "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "07:30",
            coordinates: [-70.9894, -14.3168]
          },
          {
            id: "tinajani-arches",
            name: "Stone Arches",
            description: "A dramatic natural frame ideal for layered landscape photography.",
            image:
              "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "10:15",
            coordinates: [-70.9695, -14.3215]
          },
          {
            id: "tinajani-pampa",
            name: "Open Pampa Viewpoint",
            description: "A broad highland stop where canyons open onto the surrounding plateau.",
            image:
              "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "14:30",
            coordinates: [-70.9563, -14.3026]
          }
        ]
      },
      {
        id: "tinajani-ride",
        hotelId: "tinajani",
        name: "Altiplano Horseback Ride",
        durationHours: 5,
        type: "half_day",
        shortDescription: "A highland riding circuit through open pampas and canyon edges.",
        emotionalDescription: "A slower, rhythmic experience where movement matches the vastness of the plateau.",
        heroImage:
          "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1504208434309-cb69f4fe52b0?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Hoof rhythm, cold light, wind and an endless horizon line.",
        tags: ["horseback", "scenic", "outdoors"],
        includes: ["Guide", "Equipment", "Snacks"],
        steps: [
          "Meet the horses and set the pace.",
          "Ride across open pampas.",
          "Pause on canyon-edge viewpoints.",
          "Return slowly to the lodge."
        ],
        stops: [
          {
            id: "horseback-stables",
            name: "Lodge Stables",
            description: "Orientation point before riding into the open plateau.",
            image:
              "https://images.unsplash.com/photo-1517846693594-1567da72af75?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "15:00",
            coordinates: [-70.9944, -14.3095]
          },
          {
            id: "horseback-ridge",
            name: "Ridge Viewpoint",
            description: "A gentle rise with wide canyon views and long shadows at golden hour.",
            image:
              "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "16:20",
            coordinates: [-70.9773, -14.2979]
          }
        ]
      }
    ]
  },
  {
    id: "paracas",
    name: "Hotel Paracas",
    city: "Paracas",
    region: "Costa Sur",
    coordinates: [-76.2519, -13.8345],
    description: "A coastal contrast to the Andes, ideal for marine wildlife and desert light.",
    images: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80"
    ],
    tours: [
      {
        id: "paracas-ballestas",
        hotelId: "paracas",
        name: "Ballestas Islands Cruise",
        durationHours: 4,
        type: "half_day",
        shortDescription: "A marine wildlife run past cliffs, sea lions and seabird colonies.",
        emotionalDescription: "A crisp ocean morning shaped by spray, wildlife and desert coast drama.",
        heroImage:
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Boat wake, sea lions, pelicans and the ochre coastline moving past fast.",
        tags: ["wildlife", "boat", "coast"],
        includes: ["Transport", "Guide", "Boat tickets"],
        steps: [
          "Transfer to the marina.",
          "Board the speedboat.",
          "Cruise along the islands and marine cliff faces.",
          "Return for a late breakfast by the coast."
        ],
        stops: [
          {
            id: "paracas-marina",
            name: "El Chaco Marina",
            description: "Departure dock where the marine section of the day begins.",
            image:
              "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "08:30",
            coordinates: [-76.2618, -13.8367]
          },
          {
            id: "paracas-candelabra",
            name: "Candelabro Geoglyph",
            description: "A striking coastal geoglyph seen from the water before reaching the islands.",
            image:
              "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "08:55",
            coordinates: [-76.2958, -13.7856]
          },
          {
            id: "paracas-islands",
            name: "Ballestas Islands",
            description: "Sea lions, rock formations and seabird colonies framed by Pacific light.",
            image:
              "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "09:20",
            coordinates: [-76.4024, -13.7348]
          }
        ]
      },
      {
        id: "paracas-reserve",
        hotelId: "paracas",
        name: "Paracas Reserve Sunset",
        durationHours: 5,
        type: "half_day",
        shortDescription: "A desert-coast route through cliffs, beaches and sunset lookouts.",
        emotionalDescription: "A more cinematic coastal finale where desert and Pacific light meet.",
        heroImage:
          "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80",
        galleryImages: [
          "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1400&q=80",
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80"
        ],
        videoPlaceholder: "Soft dunes, rust-red cliffs and a clean sunset dropping into the Pacific.",
        tags: ["sunset", "desert", "scenic"],
        includes: ["Transport", "Guide", "Sunset aperitif"],
        steps: [
          "Drive into the reserve in late afternoon.",
          "Stop at key coastal viewpoints.",
          "Pause on a red-sand beach for sunset.",
          "Return in blue hour."
        ],
        stops: [
          {
            id: "paracas-reserve-gate",
            name: "Reserve Entry",
            description: "The transition point where the town gives way to desert coast.",
            image:
              "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "16:00",
            coordinates: [-76.2756, -13.8786]
          },
          {
            id: "paracas-playa",
            name: "Playa Roja",
            description: "The iconic red beach with one of the most dramatic color palettes on the coast.",
            image:
              "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "17:05",
            coordinates: [-76.3089, -13.8715]
          },
          {
            id: "paracas-mirador",
            name: "Sunset Mirador",
            description: "A final elevated stop to watch the coastline darken into evening.",
            image:
              "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
            estimatedTime: "18:10",
            coordinates: [-76.3158, -13.9036]
          }
        ]
      }
    ]
  }
];
