"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import { useEffect, useMemo, useRef, useState } from "react";
import Map, {
  Layer,
  MapRef,
  Marker,
  NavigationControl,
  Popup,
  Source
} from "react-map-gl/mapbox";
import mapboxgl from "mapbox-gl";
import { MediaImage } from "@/components/media-image";
import {
  andeanHotels,
  DemoTourType,
  DemoTransportMode,
  HotelDemo,
  TourPoiDemo,
  TourDemo,
  TourStopDemo
} from "@/lib/andean-demo-data";

interface AndeanExperienceSectionProps {
  mapboxToken: string;
}

type RouteMeta = ReturnType<typeof buildRouteMeta>;
type JourneySpeed = 1 | 2 | 4;

function getDistance(a: [number, number], b: [number, number]) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

function getBearing(from: [number, number], to: [number, number]) {
  const lng1 = (from[0] * Math.PI) / 180;
  const lat1 = (from[1] * Math.PI) / 180;
  const lng2 = (to[0] * Math.PI) / 180;
  const lat2 = (to[1] * Math.PI) / 180;
  const y = Math.sin(lng2 - lng1) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);

  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function smoothAngle(current: number, next: number, factor = 0.2) {
  const delta = ((((next - current) % 360) + 540) % 360) - 180;
  return (current + delta * factor + 360) % 360;
}

function clampAngleStep(current: number, next: number, maxStep = 10) {
  const delta = ((((next - current) % 360) + 540) % 360) - 180;
  const clampedDelta = Math.max(-maxStep, Math.min(maxStep, delta));
  return (current + clampedDelta + 360) % 360;
}

function lerpCoordinate(
  current: [number, number],
  target: [number, number],
  factor = 0.08
): [number, number] {
  return [
    current[0] + (target[0] - current[0]) * factor,
    current[1] + (target[1] - current[1]) * factor
  ];
}

function getRouteZoomFromExtent(coordinates: [number, number][]) {
  if (coordinates.length < 2) {
    return 12;
  }

  let minLng = coordinates[0][0];
  let maxLng = coordinates[0][0];
  let minLat = coordinates[0][1];
  let maxLat = coordinates[0][1];

  coordinates.forEach(([lng, lat]) => {
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  });

  const extent = Math.max(maxLng - minLng, maxLat - minLat);
  if (extent < 0.02) return 13;
  if (extent < 0.08) return 12.4;
  if (extent < 0.25) return 11.8;
  if (extent < 0.7) return 11.1;
  return 10.4;
}

function getBoundsZoom(bounds: mapboxgl.LngLatBounds) {
  const southWest = bounds.getSouthWest();
  const northEast = bounds.getNorthEast();
  const extent = Math.max(
    Math.abs(northEast.lng - southWest.lng),
    Math.abs(northEast.lat - southWest.lat)
  );

  if (extent < 0.02) return 13.4;
  if (extent < 0.08) return 12.9;
  if (extent < 0.2) return 12.3;
  if (extent < 0.45) return 11.8;
  return 11.1;
}

function getHotelExperienceBounds(hotel: HotelDemo) {
  const bounds = new mapboxgl.LngLatBounds();
  bounds.extend(hotel.coordinates);
  hotel.tours.forEach((tour) => {
    const finalStop = tour.stops[tour.stops.length - 1];
    if (finalStop) {
      bounds.extend(finalStop.coordinates);
    }
  });
  return bounds;
}

function isRoutePoi(stop: TourStopDemo): stop is TourPoiDemo {
  return "shortLabel" in stop && "type" in stop && "order" in stop;
}

function getJourneySpeedMultiplier(speed: JourneySpeed) {
  switch (speed) {
    case 1:
      return 0.25;
    case 2:
      return 0.5;
    case 4:
      return 1;
    default:
      return 0.25;
  }
}

function interpolateCoordinate(
  from: [number, number],
  to: [number, number],
  progress: number
): [number, number] {
  return [
    from[0] + (to[0] - from[0]) * progress,
    from[1] + (to[1] - from[1]) * progress
  ];
}

function buildProgressCoordinates(coordinates: [number, number][], progress: number) {
  if (coordinates.length === 0) {
    return [];
  }

  if (coordinates.length === 1) {
    return coordinates;
  }

  const clampedProgress = Math.min(Math.max(progress, 0), coordinates.length - 1);
  const wholeIndex = Math.floor(clampedProgress);
  const decimal = clampedProgress - wholeIndex;
  const sliced = coordinates.slice(0, wholeIndex + 1);

  if (wholeIndex < coordinates.length - 1 && decimal > 0) {
    sliced.push(interpolateCoordinate(coordinates[wholeIndex], coordinates[wholeIndex + 1], decimal));
  }

  return sliced;
}

function getTourTypeLabel(type: DemoTourType) {
  switch (type) {
    case "full_day":
      return "Full day";
    case "half_day":
      return "Half day";
    case "night":
      return "Night";
    default:
      return type;
  }
}

function getHotelBounds(hotels: HotelDemo[]) {
  const bounds = new mapboxgl.LngLatBounds();
  hotels.forEach((hotel) => bounds.extend(hotel.coordinates));
  return bounds;
}

function buildQuadraticArc(
  from: [number, number],
  to: [number, number],
  liftMultiplier = 0.16,
  samples = 28
) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const distance = Math.sqrt(dx * dx + dy * dy);
  const midpoint: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const normal: [number, number] =
    distance === 0 ? [0, 0] : [dy / distance, -dx / distance];
  const lift = Math.min(Math.max(distance * liftMultiplier, 0.08), 1.4);
  const control: [number, number] = [
    midpoint[0] + normal[0] * lift,
    midpoint[1] + normal[1] * lift
  ];

  return Array.from({ length: samples }, (_, index) => {
    const t = index / (samples - 1);
    const oneMinusT = 1 - t;
    return [
      oneMinusT * oneMinusT * from[0] + 2 * oneMinusT * t * control[0] + t * t * to[0],
      oneMinusT * oneMinusT * from[1] + 2 * oneMinusT * t * control[1] + t * t * to[1]
    ] as [number, number];
  });
}

function buildRouteMeta(
  hotel: HotelDemo,
  journeyPoints: TourStopDemo[],
  mode: DemoTransportMode,
  routeCoordinates?: [number, number][]
) {
  const points = [hotel.coordinates, ...journeyPoints.map((stop) => stop.coordinates)];

  const coordinates =
    routeCoordinates && routeCoordinates.length > 1
      ? routeCoordinates
      : mode === "vuelo"
      ? points.slice(0, -1).flatMap((point, index) => {
          const arc = buildQuadraticArc(point, points[index + 1], 0.22, 36);
          return index === 0 ? arc : arc.slice(1);
        })
      : points;

  const midpointIndex = Math.floor(coordinates.length / 2);
  const previous = coordinates[Math.max(0, midpointIndex - 1)];
  const next = coordinates[Math.min(coordinates.length - 1, midpointIndex + 1)];
  const heading = Math.atan2(next[1] - previous[1], next[0] - previous[0]) * (180 / Math.PI);

  return {
    geojson: {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates
      }
    },
    midpoint: coordinates[midpointIndex],
    heading,
    stopRouteIndexes: journeyPoints.map((stop) => {
      let closestIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      coordinates.forEach((coordinate, index) => {
        const dx = coordinate[0] - stop.coordinates[0];
        const dy = coordinate[1] - stop.coordinates[1];
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      return closestIndex;
    })
  };
}

export function AndeanExperienceSection({
  mapboxToken
}: AndeanExperienceSectionProps) {
  const mapRef = useRef<MapRef | null>(null);
  const stopRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const journeyFrameRef = useRef<number | null>(null);
  const journeyStartTimeRef = useRef<number | null>(null);
  const poiClearTimeoutRef = useRef<number | null>(null);
  const lastBearingRef = useRef(-18);
  const lastCameraUpdateRef = useRef(0);
  const cameraCenterRef = useRef<[number, number] | null>(null);
  const cameraBearingRef = useRef(-18);
  const vehicleProgressRef = useRef(0);
  const revealedStopIdsRef = useRef<string[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [journeySpeed, setJourneySpeed] = useState<JourneySpeed>(1);
  const [followCamera, setFollowCamera] = useState(true);
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);
  const [detailTourId, setDetailTourId] = useState<string | null>(null);
  const [hoveredTourId, setHoveredTourId] = useState<string | null>(null);
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [activePoiId, setActivePoiId] = useState<string | null>(null);
  const [selectedHotelImage, setSelectedHotelImage] = useState<string | null>(null);
  const [vehicleProgress, setVehicleProgress] = useState(0);
  const [vehicleBearing, setVehicleBearing] = useState(-18);
  const [journeyActive, setJourneyActive] = useState(false);
  const [journeyCompleted, setJourneyCompleted] = useState(false);
  const [roadRouteCoordinates, setRoadRouteCoordinates] = useState<[number, number][] | null>(null);
  const [revealedStopIds, setRevealedStopIds] = useState<string[]>([]);
  const transportMode = "auto" as DemoTransportMode;

  const selectedHotel = useMemo(
    () => andeanHotels.find((hotel) => hotel.id === selectedHotelId) ?? null,
    [selectedHotelId]
  );
  const selectedTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === selectedTourId) ?? null,
    [selectedHotel, selectedTourId]
  );
  const journeyPoints = useMemo<TourStopDemo[]>(
    () => (selectedTour?.routePois?.length ? selectedTour.routePois : selectedTour?.stops ?? []),
    [selectedTour]
  );
  const detailTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === detailTourId) ?? null,
    [detailTourId, selectedHotel]
  );
  const hoveredTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === hoveredTourId) ?? null,
    [hoveredTourId, selectedHotel]
  );
  const activePoi = useMemo(
    () => journeyPoints.find((stop) => stop.id === activePoiId) ?? null,
    [activePoiId, journeyPoints]
  );
  const routeMeta: RouteMeta | null = useMemo(() => {
    if (!selectedHotel || !selectedTour || !journeyPoints.length) {
      return null;
    }

    return buildRouteMeta(
      selectedHotel,
      journeyPoints,
      transportMode,
      transportMode === "auto" ? roadRouteCoordinates ?? undefined : undefined
    );
  }, [journeyPoints, roadRouteCoordinates, selectedHotel, selectedTour, transportMode]);

  useEffect(() => {
    if (selectedHotel) {
      setSelectedHotelImage(selectedHotel.images[0] ?? null);
    }
  }, [selectedHotel]);

  useEffect(() => {
    vehicleProgressRef.current = vehicleProgress;
  }, [vehicleProgress]);

  useEffect(() => {
    revealedStopIdsRef.current = revealedStopIds;
  }, [revealedStopIds]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) {
      return;
    }

    const map = mapRef.current.getMap();
    const bounds = getHotelBounds(andeanHotels);
    map.fitBounds(bounds, {
      padding: { top: 80, right: 80, bottom: 80, left: 80 },
      duration: 1600
    });
  }, [mapLoaded]);

  useEffect(() => {
    if (!selectedHotel || !mapLoaded || !mapRef.current) {
      return;
    }

    const bounds = getHotelExperienceBounds(selectedHotel);
    cameraCenterRef.current = selectedHotel.coordinates;
    cameraBearingRef.current = -18;
    mapRef.current.fitBounds(bounds, {
      padding: { top: 120, right: 150, bottom: 120, left: 110 },
      duration: 2000,
      pitch: 60,
      bearing: -18,
      maxZoom: getBoundsZoom(bounds)
    });
  }, [mapLoaded, selectedHotel]);

  useEffect(() => {
    if (!selectedTour) {
      setHighlightedStopId(null);
      setVehicleProgress(0);
      setVehicleBearing(-18);
      setRevealedStopIds([]);
      setActivePoiId(null);
      return;
    }

    setHighlightedStopId(null);
  }, [selectedTour]);

  useEffect(() => {
    if (!selectedHotel || !selectedTour || transportMode !== "auto" || !mapboxToken) {
      setRoadRouteCoordinates(null);
      return;
    }

    const coords = [selectedHotel.coordinates, ...journeyPoints.map((stop) => stop.coordinates)]
      .map((coord) => coord.join(","))
      .join(";");

    const controller = new AbortController();

    fetch(
      `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}?alternatives=false&continue_straight=true&geometries=geojson&overview=full&steps=false&access_token=${mapboxToken}`,
      { signal: controller.signal }
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Route fetch failed");
        }

        const data = await response.json();
        const coordinates = data.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
        setRoadRouteCoordinates(coordinates?.length ? coordinates : null);
      })
      .catch(() => {
        setRoadRouteCoordinates(null);
      });

    return () => controller.abort();
  }, [journeyPoints, mapboxToken, selectedHotel, selectedTour, transportMode]);

  useEffect(() => {
    if (!routeMeta || !journeyActive) {
      if (journeyFrameRef.current) {
        window.cancelAnimationFrame(journeyFrameRef.current);
        journeyFrameRef.current = null;
      }
      journeyStartTimeRef.current = null;
      return;
    }

    const coordinates = routeMeta.geojson.geometry.coordinates;
    if (coordinates.length < 2) {
      return;
    }
    const finalStopId = journeyPoints[journeyPoints.length - 1]?.id ?? null;
    const stopIndexes = routeMeta.stopRouteIndexes;
    const stopIds = journeyPoints.map((stop) => stop.id);
    const routeZoom = Math.min(getRouteZoomFromExtent(coordinates) + 0.45, 13.1);
    const baseDuration = transportMode === "vuelo" ? 12000 : 13200;
    const duration = baseDuration / getJourneySpeedMultiplier(journeySpeed);
    const revealThreshold = transportMode === "vuelo" ? 4 : 10;
    const currentProgressRatio =
      coordinates.length > 1 ? vehicleProgressRef.current / (coordinates.length - 1) : 0;
    let revealedCursor = stopIds.findIndex((stopId) => !revealedStopIdsRef.current.includes(stopId));
    if (revealedCursor === -1) {
      revealedCursor = stopIds.length;
    }
    const revealedLocal = new Set<string>();
    revealedStopIdsRef.current.forEach((stopId) => revealedLocal.add(stopId));

    const showPoiMoment = (stopId: string) => {
      setActivePoiId(stopId);
      if (poiClearTimeoutRef.current) {
        window.clearTimeout(poiClearTimeoutRef.current);
      }
      poiClearTimeoutRef.current = window.setTimeout(() => {
        setActivePoiId((current) => (current === stopId ? null : current));
      }, 3400);
    };

    const animate = (timestamp: number) => {
      if (journeyStartTimeRef.current === null) {
        journeyStartTimeRef.current = timestamp - currentProgressRatio * duration;
      }

      const elapsed = timestamp - journeyStartTimeRef.current;
      const nextProgress = Math.min((elapsed / duration) * (coordinates.length - 1), coordinates.length - 1);
      setVehicleProgress(nextProgress);
      const currentIndex = Math.min(Math.floor(nextProgress), coordinates.length - 1);
      const nextIndex = Math.min(currentIndex + 1, coordinates.length - 1);
      const currentCoordinate = coordinates[currentIndex] as [number, number];
      const nextCoordinate = coordinates[nextIndex] as [number, number];
      const rawBearing = getBearing(currentCoordinate, nextCoordinate);
      const smoothedBearing = smoothAngle(lastBearingRef.current, rawBearing, 0.24);
      lastBearingRef.current = smoothedBearing;
      setVehicleBearing(smoothedBearing);

      if (followCamera && mapRef.current && timestamp - lastCameraUpdateRef.current > 130) {
        const aheadProgress = Math.min(
          nextProgress +
            (coordinates.length - 1) * (transportMode === "vuelo" ? 0.05 : 0.08),
          coordinates.length - 1
        );
        const aheadCoordinate = buildProgressCoordinates(coordinates, aheadProgress).at(-1) ?? nextCoordinate;
        const currentCenter = cameraCenterRef.current ?? currentCoordinate;
        const dampedCenter = lerpCoordinate(currentCenter, aheadCoordinate, 0.08);
        cameraCenterRef.current = dampedCenter;
        const currentCameraBearing = cameraBearingRef.current;
        const clampedBearing = clampAngleStep(currentCameraBearing, rawBearing, 10);
        const smoothedCameraBearing = smoothAngle(currentCameraBearing, clampedBearing, 0.1);
        cameraBearingRef.current = smoothedCameraBearing;
        mapRef.current.easeTo({
          center: dampedCenter,
          duration: 300,
          zoom: routeZoom,
          pitch: transportMode === "vuelo" ? 66 : 64,
          bearing:
            transportMode === "vuelo"
              ? smoothedCameraBearing - 18
              : smoothedCameraBearing - 12,
          essential: true
        });
        lastCameraUpdateRef.current = timestamp;
      }

      while (
        revealedCursor < stopIndexes.length &&
        nextProgress >= Math.max(0, stopIndexes[revealedCursor] - revealThreshold)
      ) {
        const nextStopId = stopIds[revealedCursor];
        if (nextStopId) {
          revealedLocal.add(nextStopId);
          setRevealedStopIds(Array.from(revealedLocal));
          setHighlightedStopId(nextStopId);
          showPoiMoment(nextStopId);
        }
        revealedCursor += 1;
      }

      if (nextProgress >= coordinates.length - 1) {
        if (finalStopId) {
          revealedLocal.add(finalStopId);
          setRevealedStopIds(Array.from(revealedLocal));
          setHighlightedStopId(finalStopId);
          showPoiMoment(finalStopId);
        }
        setJourneyActive(false);
        setJourneyCompleted(true);
        journeyStartTimeRef.current = null;
        journeyFrameRef.current = null;
        if (followCamera && mapRef.current) {
          const finalCoordinate = coordinates[coordinates.length - 1] as [number, number];
          cameraCenterRef.current = finalCoordinate;
          mapRef.current.easeTo({
            center: finalCoordinate,
            duration: 920,
            zoom: Math.min(routeZoom + 0.35, 12.8),
            pitch: 58,
            bearing: smoothedBearing - 8,
            essential: true
          });
        }
        return;
      }

      journeyFrameRef.current = window.requestAnimationFrame(animate);
    };

    journeyFrameRef.current = window.requestAnimationFrame(animate);

    return () => {
      if (journeyFrameRef.current) {
        window.cancelAnimationFrame(journeyFrameRef.current);
        journeyFrameRef.current = null;
      }
    };
  }, [followCamera, journeyActive, journeyPoints, journeySpeed, routeMeta, selectedTour, transportMode]);

  useEffect(() => {
    return () => {
      if (journeyFrameRef.current) {
        window.cancelAnimationFrame(journeyFrameRef.current);
      }
      if (poiClearTimeoutRef.current) {
        window.clearTimeout(poiClearTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedTour || !highlightedStopId) {
      return;
    }

    const target = stopRefs.current[highlightedStopId];
    if (target) {
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [detailTour, highlightedStopId, selectedTour]);

  const handleMapLoad = () => {
    const map = mapRef.current?.getMap();
    if (!map) {
      return;
    }

    if (!map.getSource("mapbox-dem")) {
      map.addSource("mapbox-dem", {
        type: "raster-dem",
        url: "mapbox://mapbox.mapbox-terrain-dem-v1",
        tileSize: 512,
        maxzoom: 14
      });
      map.setTerrain({ source: "mapbox-dem", exaggeration: 1.4 });
      map.setFog({
        color: "rgba(255,245,232,0.9)",
        "high-color": "rgba(54,88,112,0.18)",
        "space-color": "rgba(10,14,24,0.22)",
        "horizon-blend": 0.1
      });
    }

    setMapLoaded(true);
  };

  const handleHotelSelect = (hotelId: string) => {
    setSelectedHotelId(hotelId);
    setSelectedTourId(null);
    setDetailTourId(null);
    setHoveredTourId(null);
    setJourneyActive(false);
    setJourneyCompleted(false);
    setVehicleProgress(0);
    setVehicleBearing(-18);
    setRevealedStopIds([]);
    setActivePoiId(null);
    vehicleProgressRef.current = 0;
    revealedStopIdsRef.current = [];
    lastBearingRef.current = -18;
    cameraCenterRef.current = null;
    cameraBearingRef.current = -18;
  };

  const handleTourSelect = (tourId: string) => {
    const hotel = selectedHotel;
    setSelectedTourId(tourId);
    setDetailTourId(null);
    setJourneyActive(false);
    setJourneyCompleted(false);
    setVehicleProgress(0);
    setHighlightedStopId(null);
    setRevealedStopIds([]);
    setActivePoiId(null);
    journeyStartTimeRef.current = null;
    setVehicleBearing(-18);
    vehicleProgressRef.current = 0;
    revealedStopIdsRef.current = [];
    lastBearingRef.current = -18;
    cameraCenterRef.current = hotel?.coordinates ?? null;
    cameraBearingRef.current = -18;
    const tour = selectedHotel?.tours.find((item) => item.id === tourId);
    if (hotel && tour && mapRef.current) {
      const bounds = new mapboxgl.LngLatBounds();
      bounds.extend(hotel.coordinates);
      (tour.routePois?.length ? tour.routePois : tour.stops).forEach((stop) => bounds.extend(stop.coordinates));
      const maxZoom = Math.min(getBoundsZoom(bounds) + 0.25, 13);
      mapRef.current.fitBounds(bounds, {
        padding: { top: 108, right: 110, bottom: 110, left: 110 },
        duration: 1800,
        pitch: 62,
        bearing: transportMode === "vuelo" ? -8 : -18,
        maxZoom
      });
    }
  };

  const playJourneyPreview = (restart = false) => {
    if (!selectedTour) {
      return;
    }

    if (restart) {
      setVehicleProgress(0);
      setRevealedStopIds([]);
      setHighlightedStopId(null);
      setActivePoiId(null);
      setJourneyCompleted(false);
      journeyStartTimeRef.current = null;
      setVehicleBearing(-18);
      vehicleProgressRef.current = 0;
      revealedStopIdsRef.current = [];
      lastBearingRef.current = -18;
      cameraCenterRef.current = selectedHotel?.coordinates ?? null;
      cameraBearingRef.current = -18;
    }

    setDetailTourId(selectedTour.id);
    setJourneyActive(true);
  };

  const pauseJourneyPreview = () => {
    setJourneyActive(false);
  };

  const openTourDetail = (tourId: string) => {
    setDetailTourId(tourId);
    setJourneyActive(false);
  };

  const handleStopSelect = (stop: TourStopDemo) => {
    if (journeyActive) {
      return;
    }
    setHighlightedStopId(stop.id);
    setActivePoiId(stop.id);
    mapRef.current?.flyTo({
      center: stop.coordinates,
      zoom: 11.4,
      pitch: 60,
      bearing: transportMode === "vuelo" ? -10 : -18,
      duration: 1600,
      essential: true
    });

  };
  const routeVehicleCoordinate = routeMeta
    ? buildProgressCoordinates(routeMeta.geojson.geometry.coordinates, vehicleProgress).at(-1)
    : undefined;
  const progressRouteGeojson = useMemo(() => {
    if (!routeMeta) {
      return null;
    }

    const progressCoordinates = buildProgressCoordinates(
      routeMeta.geojson.geometry.coordinates,
      vehicleProgress
    );

    return {
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: progressCoordinates
      }
    };
  }, [routeMeta, vehicleProgress]);
  const activePoiIndex = useMemo(
    () => (activePoiId ? journeyPoints.findIndex((stop) => stop.id === activePoiId) : -1),
    [activePoiId, journeyPoints]
  );
  const storyFocusIndex = useMemo(() => {
    if (!journeyPoints.length) {
      return 0;
    }

    if (activePoiIndex >= 0) {
      return activePoiIndex;
    }

    if (revealedStopIds.length) {
      const lastRevealedIndex = journeyPoints.findIndex(
        (stop) => stop.id === revealedStopIds[revealedStopIds.length - 1]
      );
      return lastRevealedIndex >= 0 ? lastRevealedIndex : 0;
    }

    return 0;
  }, [activePoiIndex, journeyPoints, revealedStopIds]);
  const storyPanelPois = useMemo(
    () => journeyPoints.slice(storyFocusIndex, storyFocusIndex + 2),
    [journeyPoints, storyFocusIndex]
  );
  const shellClassName = [
    "experience-shell",
    selectedTour ? "is-story-mode" : "",
    journeyActive ? "is-journey-mode" : "",
    detailTour ? "has-detail-screen" : ""
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <section className="experience-section">
      <div className={shellClassName}>
        <div className="experience-map-stage">
          {mapboxToken ? (
            <Map
              antialias
              initialViewState={{
                longitude: -74.2,
                latitude: -13.5,
                zoom: 4.8,
                pitch: 58,
                bearing: -16
              }}
              mapStyle="mapbox://styles/mapbox/satellite-streets-v12"
              mapboxAccessToken={mapboxToken}
              onLoad={handleMapLoad}
              ref={mapRef}
              reuseMaps
              style={{ width: "100%", height: "100%" }}
            >
              <NavigationControl position="bottom-right" showCompass />

              {andeanHotels.map((hotel) => {
                const isSelected = hotel.id === selectedHotelId;
                return (
                  <Marker
                    anchor="bottom"
                    key={hotel.id}
                    latitude={hotel.coordinates[1]}
                    longitude={hotel.coordinates[0]}
                  >
                    <button
                      className={`experience-hotel-marker ${isSelected ? "is-selected" : ""}`}
                      onClick={() => handleHotelSelect(hotel.id)}
                      type="button"
                    >
                      <div className="experience-hotel-marker-image">
                        <MediaImage
                          alt={hotel.city}
                          className="experience-hotel-marker-image-media"
                          fallbackIcon="Stay"
                          fallbackLabel={hotel.city}
                          height={96}
                          src={hotel.images[0]}
                          width={96}
                        />
                      </div>
                      <span className="experience-hotel-marker-label">{hotel.city}</span>
                    </button>
                  </Marker>
                );
              })}

              {selectedHotel?.tours.map((tour) => {
                const finalStop = (tour.routePois?.length ? tour.routePois : tour.stops)[
                  (tour.routePois?.length ? tour.routePois : tour.stops).length - 1
                ];
                if (!finalStop) {
                  return null;
                }

                const isActive = tour.id === selectedTourId;
                return (
                  <Marker
                    anchor="bottom"
                    key={tour.id}
                    latitude={finalStop.coordinates[1]}
                    longitude={finalStop.coordinates[0]}
                  >
                    <button
                      className={`experience-tour-marker ${isActive ? "is-active" : ""}`}
                      onClick={() => handleTourSelect(tour.id)}
                      onMouseEnter={() => setHoveredTourId(tour.id)}
                      onMouseLeave={() => setHoveredTourId((current) => (current === tour.id ? null : current))}
                      type="button"
                    >
                      <div className="experience-tour-marker-image">
                        <MediaImage
                          alt={tour.name}
                          className="experience-tour-marker-image-media"
                          fallbackIcon="Tour"
                          fallbackLabel={tour.name}
                          height={64}
                          src={tour.heroImage}
                          width={64}
                        />
                      </div>
                      <span className="experience-tour-marker-label">{tour.name}</span>
                    </button>
                  </Marker>
                );
              })}

              {hoveredTour && (
                <Popup
                  anchor="top"
                  closeButton={false}
                  closeOnClick={false}
                  latitude={
                    (hoveredTour.routePois?.length
                      ? hoveredTour.routePois[hoveredTour.routePois.length - 1]?.coordinates[1]
                      : hoveredTour.stops[hoveredTour.stops.length - 1]?.coordinates[1]) ??
                    selectedHotel?.coordinates[1] ??
                    0
                  }
                  longitude={
                    (hoveredTour.routePois?.length
                      ? hoveredTour.routePois[hoveredTour.routePois.length - 1]?.coordinates[0]
                      : hoveredTour.stops[hoveredTour.stops.length - 1]?.coordinates[0]) ??
                    selectedHotel?.coordinates[0] ??
                    0
                  }
                  offset={16}
                >
                  <div className="experience-tooltip">
                    <strong>{hoveredTour.name}</strong>
                    <span>{hoveredTour.durationHours}h</span>
                  </div>
                </Popup>
              )}

              {routeMeta ? (
                <Source data={routeMeta.geojson} id="tour-route" type="geojson">
                  <Layer
                    id="tour-route-glow"
                    paint={{
                      "line-color": transportMode === "vuelo" ? "#e0f4ff" : "#ffd89b",
                      "line-opacity": transportMode === "vuelo" ? 0.22 : 0.18,
                      "line-width": transportMode === "vuelo" ? 7 : 8
                    }}
                    type="line"
                  />
                  <Layer
                    id="tour-route-main"
                    layout={{
                      "line-cap": "round",
                      "line-join": "round"
                    }}
                    paint={{
                      "line-color": transportMode === "vuelo" ? "#94d7ff" : "#f4bd55",
                      "line-opacity": transportMode === "vuelo" ? 0.54 : 0.46,
                      "line-width": transportMode === "vuelo" ? 3.4 : 4.2,
                      "line-dasharray": transportMode === "vuelo" ? [1.8, 1.5] : [0.35, 1.25]
                    }}
                    type="line"
                  />
                </Source>
              ) : null}

              {progressRouteGeojson ? (
                <Source data={progressRouteGeojson} id="tour-route-progress" type="geojson">
                  <Layer
                    id="tour-route-progress-glow"
                    layout={{
                      "line-cap": "round",
                      "line-join": "round"
                    }}
                    paint={{
                      "line-color": transportMode === "vuelo" ? "#d8f3ff" : "#ffe1ab",
                      "line-opacity": 0.42,
                      "line-width": transportMode === "vuelo" ? 8 : 9
                    }}
                    type="line"
                  />
                  <Layer
                    id="tour-route-progress-main"
                    layout={{
                      "line-cap": "round",
                      "line-join": "round"
                    }}
                    paint={{
                      "line-color": transportMode === "vuelo" ? "#38bdf8" : "#f59e0b",
                      "line-opacity": 0.98,
                      "line-width": transportMode === "vuelo" ? 4.4 : 5.1
                    }}
                    type="line"
                  />
                </Source>
              ) : null}

              {routeVehicleCoordinate && selectedTour && routeMeta ? (
                <Marker
                  anchor="center"
                  latitude={routeVehicleCoordinate[1]}
                  longitude={routeVehicleCoordinate[0]}
                >
                  <div
                    className={`experience-route-icon ${
                      transportMode === "vuelo" ? "is-flight" : "is-road"
                    }`}
                    style={{
                      transform: `rotate(${vehicleBearing - 90}deg)`
                    }}
                  >
                    {transportMode === "vuelo" ? "✈" : "🚗"}
                  </div>
                </Marker>
              ) : null}

              {routeMeta && selectedTour ? (
                <Marker
                  anchor="bottom"
                  latitude={routeMeta.midpoint[1] + (transportMode === "vuelo" ? 0.22 : 0.12)}
                  longitude={routeMeta.midpoint[0]}
                >
                  <div className="experience-route-chip">
                    {transportMode === "vuelo" ? "✈" : "🚗"} {selectedTour.durationHours}h · {journeySpeed}x
                  </div>
                </Marker>
              ) : null}

              {selectedTour?.stops.map((stop, index) => {
                const hasJourneyStarted = journeyActive || journeyCompleted || vehicleProgress > 0;
                const isVisible = hasJourneyStarted
                  ? journeyCompleted || revealedStopIds.includes(stop.id)
                  : false;

                if (!isVisible) {
                  return null;
                }

                return (
                  <Marker
                    anchor="center"
                    key={stop.id}
                    latitude={stop.coordinates[1]}
                    longitude={stop.coordinates[0]}
                  >
                    <button
                      className={`experience-stop-marker ${
                        highlightedStopId === stop.id ? "is-active" : ""
                      } ${activePoiId === stop.id ? "is-spotlight" : ""}`}
                      onClick={() => handleStopSelect(stop)}
                      type="button"
                    >
                      <span className="experience-stop-marker-order">{index + 1}</span>
                      <span className="experience-stop-marker-thumb">
                        <MediaImage
                          alt={stop.name}
                          className="experience-stop-marker-thumb-image"
                          fallbackIcon="Stop"
                          fallbackLabel={stop.name}
                          height={28}
                          src={stop.image}
                          width={28}
                        />
                      </span>
                    </button>
                  </Marker>
                );
              })}

              {activePoi ? (
                <Popup
                  anchor="top"
                  className="experience-poi-popup"
                  closeButton={false}
                  closeOnClick={false}
                  latitude={activePoi.coordinates[1]}
                  longitude={activePoi.coordinates[0]}
                  offset={20}
                >
                  <div className="experience-poi-spotlight">
                    <MediaImage
                      alt={activePoi.name}
                      className="experience-poi-spotlight-image"
                      fallbackIcon="Stop"
                      fallbackLabel={activePoi.name}
                      height={66}
                      src={activePoi.image}
                      width={88}
                    />
                    <div className="experience-poi-spotlight-copy">
                      <span className="experience-kicker">POI {activePoiIndex + 1}</span>
                      <strong>{activePoi.name}</strong>
                      <p>{activePoi.description}</p>
                      <small>{activePoi.estimatedTime}</small>
                    </div>
                  </div>
                </Popup>
              ) : null}
            </Map>
          ) : (
            <div className="experience-map-fallback">
              <h3>Mapbox token missing</h3>
              <p>
                Set <code>VITE_MAPBOX_TOKEN</code> to activate the 3D Peru experience.
              </p>
            </div>
          )}

          {selectedHotel && !journeyActive ? (
            <div className="experience-hotel-overlay">
              <div className="experience-hotel-overlay-copy">
                <span className="experience-kicker">Selected hotel</span>
                <h3>{selectedHotel.name}</h3>
                <p>
                  {selectedHotel.city} · {selectedHotel.description}
                </p>
                <button className="experience-link-button" type="button">
                  View hotel
                </button>
              </div>
              <div className="experience-hotel-overlay-thumbs">
                {selectedHotel.images.slice(0, 3).map((image, index) => (
                  <button
                    className={`experience-hotel-thumb ${
                      selectedHotelImage === image ? "is-active" : ""
                    }`}
                    key={`${selectedHotel.id}-${index}`}
                    onClick={() => setSelectedHotelImage(image)}
                    type="button"
                  >
                    <MediaImage
                      alt={`${selectedHotel.city} view ${index + 1}`}
                      className="experience-hotel-thumb-image"
                      fallbackIcon="Stay"
                      fallbackLabel={selectedHotel.city}
                      height={82}
                      src={image}
                      width={112}
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {selectedHotelImage && selectedHotel && !journeyActive ? (
            <div className="experience-map-hero-preview">
              <MediaImage
                alt={`${selectedHotel.city} hero`}
                className="experience-map-hero-preview-image"
                fallbackIcon="View"
                fallbackLabel={selectedHotel.city}
                height={220}
                src={selectedHotelImage}
                width={340}
              />
            </div>
          ) : null}

          {selectedTour && journeyCompleted ? (
            <div className="experience-arrival-card">
              <MediaImage
                alt={selectedTour.name}
                className="experience-arrival-card-image"
                fallbackIcon="Tour"
                fallbackLabel={selectedTour.name}
                height={88}
                src={selectedTour.heroImage}
                width={112}
              />
              <div className="experience-arrival-card-copy">
                <span className="experience-kicker">You've arrived</span>
                <strong>{selectedTour.name}</strong>
                <p>{selectedTour.emotionalDescription}</p>
              </div>
              <div className="experience-arrival-card-actions">
                <button
                  className="experience-secondary-button"
                  onClick={() => playJourneyPreview(true)}
                  type="button"
                >
                  Replay
                </button>
                <button
                  className="experience-primary-button"
                  onClick={() => openTourDetail(selectedTour.id)}
                  type="button"
                >
                  View details
                </button>
              </div>
            </div>
          ) : selectedTour ? (
            <div className="experience-journey-overlay">
              <div className="experience-journey-copy">
                <div className="experience-journey-copy-head">
                  <span className="experience-kicker">
                    {journeyActive ? "Journey in progress" : "Journey ready"}
                  </span>
                  <div className="experience-journey-meta">
                    <span>{selectedTour.durationHours}h</span>
                    <span>{journeyPoints.length} stops</span>
                    <span>{journeySpeed}x</span>
                  </div>
                </div>
                <strong>{selectedTour.name}</strong>
                <p>
                  {journeyActive
                    ? "Following the route in 3D while story moments reveal themselves along the way."
                    : "Preview the transfer, key moments and final arrival before opening the full experience."}
                </p>
              </div>
              <div className="experience-journey-actions">
                {!journeyActive ? (
                  <button
                    className="experience-primary-button"
                    onClick={() => playJourneyPreview(journeyCompleted)}
                    type="button"
                  >
                    {journeyCompleted ? "Replay journey" : vehicleProgress > 0 ? "Resume journey" : "Play journey"}
                  </button>
                ) : null}
                {journeyActive ? (
                  <button
                    className="experience-secondary-button"
                    onClick={pauseJourneyPreview}
                    type="button"
                  >
                    Pause
                  </button>
                ) : null}
                <button
                  className="experience-secondary-button"
                  onClick={() => playJourneyPreview(true)}
                  type="button"
                >
                  Restart
                </button>
                {!journeyActive ? (
                  <button
                    className="experience-secondary-button"
                    onClick={() => openTourDetail(selectedTour.id)}
                    type="button"
                  >
                    Tour details
                  </button>
                ) : null}
                <button
                  className={`experience-follow-toggle ${followCamera ? "is-active" : ""}`}
                  onClick={() => setFollowCamera((current) => !current)}
                  type="button"
                >
                  Follow camera
                </button>
                <div className="experience-speed-toggle" role="group" aria-label="Journey speed">
                  {[1, 2, 4].map((speed) => (
                    <button
                      className={journeySpeed === speed ? "is-active" : ""}
                      key={speed}
                      onClick={() => setJourneySpeed(speed as JourneySpeed)}
                      type="button"
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <aside
          className={`experience-side-panel ${selectedTour ? "is-story" : ""} ${
            journeyActive ? "is-collapsed" : ""
          }`}
        >
          {!selectedHotel ? (
            <div className="experience-empty-state">
              <span className="experience-kicker">Explore Peru</span>
              <h3>Select a hotel on the map to explore available tours.</h3>
              <p>
                The map is the entry point. Choose a base, then preview the experiences around it.
              </p>
            </div>
          ) : selectedTour ? (
            <div className="experience-story-panel">
              <div className="experience-story-panel-header">
                <span className="experience-kicker">Journey story</span>
                <h3>{selectedTour.name}</h3>
                <p>
                  {selectedTour.routeNarrative ??
                    "Follow the places, landscapes and transitions that shape this route before the final arrival."}
                </p>
              </div>

              <div className="experience-story-panel-rail">
                {storyPanelPois.map((stop, index) => (
                  <button
                    className={`experience-story-card ${
                      highlightedStopId === stop.id ? "is-active" : ""
                    }`}
                    key={stop.id}
                    onClick={() => handleStopSelect(stop)}
                    ref={(node) => {
                      stopRefs.current[stop.id] = node;
                    }}
                    type="button"
                  >
                    <div className="experience-story-card-order">{storyFocusIndex + index + 1}</div>
                    <MediaImage
                      alt={stop.name}
                      className="experience-story-card-image"
                      fallbackIcon="Stop"
                      fallbackLabel={stop.name}
                      height={110}
                      src={stop.image}
                      width={320}
                    />
                    <div className="experience-story-card-copy">
                      <div className="experience-story-card-head">
                        <strong>{stop.name}</strong>
                        <small>{stop.estimatedTime}</small>
                      </div>
                      {isRoutePoi(stop) ? (
                        <span className="experience-story-card-type">
                          {stop.type} · {stop.shortLabel}
                        </span>
                      ) : null}
                      <p>{stop.description}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="experience-story-panel-footer">
                <span>
                  Stop {Math.min(storyFocusIndex + 1, journeyPoints.length)} of {journeyPoints.length}
                </span>
                <button
                  className="experience-secondary-button"
                  onClick={() => openTourDetail(selectedTour.id)}
                  type="button"
                >
                  View details
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="experience-side-header">
                <MediaImage
                  alt={selectedHotel.city}
                  className="experience-side-header-image"
                  fallbackIcon="Stay"
                  fallbackLabel={selectedHotel.city}
                  height={132}
                  src={selectedHotel.images[0]}
                  width={188}
                />
                <div>
                  <span className="experience-kicker">{selectedHotel.region}</span>
                  <h3>{selectedHotel.name}</h3>
                  <p>{selectedHotel.description}</p>
                </div>
              </div>

              <div className="experience-tour-list">
                {selectedHotel.tours.map((tour) => {
                  const isSelected = selectedTourId === tour.id;

                  return (
                    <article
                      className={`experience-tour-card ${isSelected ? "is-selected" : ""}`}
                      key={tour.id}
                    >
                      <button
                        className="experience-tour-card-media-button"
                        onClick={() => handleTourSelect(tour.id)}
                        type="button"
                      >
                        <MediaImage
                          alt={tour.name}
                          className="experience-tour-card-image"
                          fallbackIcon="Tour"
                          fallbackLabel={tour.name}
                          height={110}
                          src={tour.heroImage}
                          width={110}
                        />
                      </button>
                      <div className="experience-tour-card-copy">
                        <div className="experience-tour-card-head">
                          <h4>{tour.name}</h4>
                          <span>{tour.durationHours}h</span>
                        </div>
                        <div className="experience-tour-card-tags">
                          <span>{getTourTypeLabel(tour.type)}</span>
                          <span>{tour.tags.slice(0, 2).join(" · ")}</span>
                        </div>
                        <p>{tour.shortDescription}</p>
                        <div className="experience-tour-card-actions">
                          <button
                            className="experience-secondary-button"
                            onClick={() => handleTourSelect(tour.id)}
                            type="button"
                          >
                            {selectedTourId === tour.id ? "Open tour" : "Explore tour"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </aside>

        {detailTour ? (
          <div className="experience-detail-screen">
            <div className="experience-detail-screen-topbar">
              <button
                className="experience-secondary-button experience-back-button"
                onClick={() => setDetailTourId(null)}
                type="button"
              >
                Back to journey
              </button>
            </div>
            <div className="experience-detail-screen-hero">
              <MediaImage
                alt={detailTour.name}
                className="experience-detail-screen-hero-image"
                fallbackIcon="Tour"
                fallbackLabel={detailTour.name}
                height={640}
                src={detailTour.heroImage}
                width={1400}
              />
              <div className="experience-detail-screen-hero-copy">
                <span className="experience-kicker">Immersive experience</span>
                <h2>{detailTour.name}</h2>
                <p>{detailTour.emotionalDescription}</p>
                <div className="experience-tour-drawer-meta">
                  <span>{detailTour.durationHours}h</span>
                  <span>{getTourTypeLabel(detailTour.type)}</span>
                </div>
              </div>
            </div>

            <div className="experience-detail-screen-body">
              <div className="experience-tour-drawer-content">
                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">Gallery</span>
                  <div className="experience-gallery-row">
                    {detailTour.galleryImages.slice(0, 6).map((image, index) => (
                      <div className="experience-gallery-frame" key={`${detailTour.id}-${index}`}>
                        <MediaImage
                          alt={`${detailTour.name} gallery ${index + 1}`}
                          className="experience-gallery-image"
                          fallbackIcon="View"
                          fallbackLabel={detailTour.name}
                          height={100}
                          src={image}
                          width={140}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">Experience preview</span>
                  <div className="experience-video-placeholder">
                    <div className="experience-video-play">▶</div>
                    <p>{detailTour.videoPlaceholder}</p>
                  </div>
                </section>

                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">Journey story</span>
                  <p className="experience-route-narrative">
                    {detailTour.routeNarrative ??
                      "Your route unfolds through a sequence of places that build anticipation before the final arrival."}
                  </p>
                </section>

                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">What you will do</span>
                  <div className="experience-steps-list">
                    {detailTour.steps.map((step) => (
                      <div className="experience-step-row" key={step}>
                        <span />
                        <p>{step}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">Places you'll pass through</span>
                  <div className="experience-stop-list">
                    {(detailTour.routePois?.length ? detailTour.routePois : detailTour.stops).map((stop, index) => (
                      <button
                        className={`experience-stop-card ${
                          highlightedStopId === stop.id ? "is-active" : ""
                        }`}
                        key={stop.id}
                        onClick={() => handleStopSelect(stop)}
                        ref={(node) => {
                          stopRefs.current[stop.id] = node;
                        }}
                        type="button"
                      >
                        <div className="experience-stop-card-order">{index + 1}</div>
                        <MediaImage
                          alt={stop.name}
                          className="experience-stop-card-image"
                          fallbackIcon="Stop"
                          fallbackLabel={stop.name}
                          height={86}
                          src={stop.image}
                          width={104}
                        />
                        <div className="experience-stop-card-copy">
                          <strong>{stop.name}</strong>
                          {isRoutePoi(stop) ? (
                            <span className="experience-stop-card-type">
                              {stop.type} · {stop.shortLabel}
                            </span>
                          ) : null}
                          <small>{stop.estimatedTime}</small>
                          <p>{stop.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="experience-tour-drawer-section">
                  <span className="experience-section-label">Includes</span>
                  <div className="experience-includes-row">
                    {detailTour.includes.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </section>

                <div className="experience-tour-drawer-actions">
                  <button
                    className="experience-primary-button"
                    disabled={journeyActive}
                    onClick={() => playJourneyPreview(journeyCompleted)}
                    type="button"
                  >
                    {journeyActive
                      ? "Journey playing"
                      : journeyCompleted
                        ? "Replay journey"
                        : vehicleProgress > 0
                          ? "Resume journey"
                          : "Play journey"}
                  </button>
                  <button className="experience-primary-button" type="button">
                    Request proposal
                  </button>
                  <button
                    className="experience-secondary-button"
                    onClick={() => playJourneyPreview(true)}
                    type="button"
                  >
                    Restart route
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

      </div>
    </section>
  );
}
