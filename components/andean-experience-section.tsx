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
  TourDemo,
  TourStopDemo
} from "@/lib/andean-demo-data";

interface AndeanExperienceSectionProps {
  mapboxToken: string;
}

type RouteMeta = ReturnType<typeof buildRouteMeta>;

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
  tour: TourDemo,
  mode: DemoTransportMode,
  routeCoordinates?: [number, number][]
) {
  const points = [hotel.coordinates, ...tour.stops.map((stop) => stop.coordinates)];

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
    stopRouteIndexes: tour.stops.map((stop) => {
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
  const [mapLoaded, setMapLoaded] = useState(false);
  const [transportMode, setTransportMode] = useState<DemoTransportMode>("auto");
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);
  const [detailTourId, setDetailTourId] = useState<string | null>(null);
  const [hoveredTourId, setHoveredTourId] = useState<string | null>(null);
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [selectedHotelImage, setSelectedHotelImage] = useState<string | null>(null);
  const [vehicleProgress, setVehicleProgress] = useState(0);
  const [journeyActive, setJourneyActive] = useState(false);
  const [journeyCompleted, setJourneyCompleted] = useState(false);
  const [roadRouteCoordinates, setRoadRouteCoordinates] = useState<[number, number][] | null>(null);
  const [revealedStopIds, setRevealedStopIds] = useState<string[]>([]);

  const selectedHotel = useMemo(
    () => andeanHotels.find((hotel) => hotel.id === selectedHotelId) ?? null,
    [selectedHotelId]
  );
  const selectedTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === selectedTourId) ?? null,
    [selectedHotel, selectedTourId]
  );
  const detailTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === detailTourId) ?? null,
    [detailTourId, selectedHotel]
  );
  const hoveredTour = useMemo(
    () => selectedHotel?.tours.find((tour) => tour.id === hoveredTourId) ?? null,
    [hoveredTourId, selectedHotel]
  );
  const routeMeta: RouteMeta | null = useMemo(() => {
    if (!selectedHotel || !selectedTour) {
      return null;
    }

    return buildRouteMeta(
      selectedHotel,
      selectedTour,
      transportMode,
      transportMode === "auto" ? roadRouteCoordinates ?? undefined : undefined
    );
  }, [roadRouteCoordinates, selectedHotel, selectedTour, transportMode]);

  useEffect(() => {
    if (selectedHotel) {
      setSelectedHotelImage(selectedHotel.images[0] ?? null);
    }
  }, [selectedHotel]);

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

    mapRef.current.flyTo({
      center: selectedHotel.coordinates,
      zoom: 8.1,
      pitch: 60,
      bearing: -18,
      duration: 2200,
      essential: true
    });
  }, [mapLoaded, selectedHotel]);

  useEffect(() => {
    if (!selectedTour) {
      setHighlightedStopId(null);
      setVehicleProgress(0);
      setRevealedStopIds([]);
      return;
    }

    setHighlightedStopId(null);
  }, [selectedTour]);

  useEffect(() => {
    if (!selectedHotel || !selectedTour || transportMode !== "auto" || !mapboxToken) {
      setRoadRouteCoordinates(null);
      return;
    }

    const coords = [selectedHotel.coordinates, ...selectedTour.stops.map((stop) => stop.coordinates)]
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
  }, [mapboxToken, selectedHotel, selectedTour, transportMode]);

  useEffect(() => {
    if (!routeMeta || !journeyActive) {
      setVehicleProgress(0);
      return;
    }

    const coordinates = routeMeta.geojson.geometry.coordinates;
    if (coordinates.length < 2) {
      return;
    }
    const finalStopId = selectedTour?.stops[selectedTour.stops.length - 1]?.id ?? null;
    const stopIndexes = routeMeta.stopRouteIndexes;
    const stopIds = selectedTour?.stops.map((stop) => stop.id) ?? [];
    const autoMode = transportMode === "auto";
    const frameStep = autoMode ? 2 : 1;
    const baseDelay = autoMode ? 58 : 165;
    const revealLead = autoMode ? 12 : 5;
    const stopPause = autoMode ? 340 : 240;

    let frame = 0;
    let timeoutId: number | null = null;
    let revealedCursor = 0;
    const revealedLocal = new Set<string>();

    setRevealedStopIds([]);

    const tick = (delay: number) => {
      timeoutId = window.setTimeout(() => {
        frame = Math.min(frame + frameStep, coordinates.length - 1);
        setVehicleProgress(frame);

        const coordinate = coordinates[Math.min(frame, coordinates.length - 1)] as [number, number];
        mapRef.current?.easeTo({
          center: coordinate,
          duration: autoMode ? 160 : 240,
          zoom: autoMode ? 10.8 : 9.8,
          pitch: 60,
          bearing: transportMode === "vuelo" ? -10 : -18,
          essential: true
        });

        let nextDelay = baseDelay;
        const nextStopIndex = stopIndexes[revealedCursor];
        const nextStopId = stopIds[revealedCursor];

        if (
          nextStopIndex !== undefined &&
          nextStopId &&
          frame >= Math.max(0, nextStopIndex - revealLead)
        ) {
          revealedLocal.add(nextStopId);
          setRevealedStopIds(Array.from(revealedLocal));
          setHighlightedStopId(nextStopId);
          revealedCursor += 1;
          nextDelay = stopPause;
        }

        if (frame >= coordinates.length - 1) {
          if (finalStopId) {
            revealedLocal.add(finalStopId);
            setRevealedStopIds(Array.from(revealedLocal));
          }
          setJourneyActive(false);
          setJourneyCompleted(true);
          setHighlightedStopId(finalStopId);
          return;
        }

        tick(nextDelay);
      }, delay);
    };

    tick(baseDelay);

    return () => {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [journeyActive, routeMeta, selectedTour, transportMode]);

  useEffect(() => {
    if (!selectedTour || !highlightedStopId) {
      return;
    }

    const target = stopRefs.current[highlightedStopId];
    if (target) {
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [highlightedStopId, selectedTour]);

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
  };

  const handleTourSelect = (tourId: string) => {
    if (selectedTourId === tourId && !journeyActive) {
      openTourDetail(tourId);
      return;
    }

    setSelectedTourId(tourId);
    setDetailTourId(null);
    setJourneyActive(true);
    setJourneyCompleted(false);
    setVehicleProgress(0);
    setHighlightedStopId(null);
    setRevealedStopIds([]);

    const hotel = selectedHotel;
    const tour = selectedHotel?.tours.find((item) => item.id === tourId);
    if (hotel && tour && mapRef.current) {
      const bounds = new mapboxgl.LngLatBounds();
      bounds.extend(hotel.coordinates);
      tour.stops.forEach((stop) => bounds.extend(stop.coordinates));
      mapRef.current.fitBounds(bounds, {
        padding: { top: 120, right: 120, bottom: 120, left: 120 },
        duration: 1800,
        pitch: 62,
        bearing: transportMode === "vuelo" ? -8 : -18,
        maxZoom: 11.6
      });
    }
  };

  const stopJourneyPreview = () => {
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
    mapRef.current?.flyTo({
      center: stop.coordinates,
      zoom: 10.6,
      pitch: 60,
      bearing: transportMode === "vuelo" ? -10 : -18,
      duration: 1600,
      essential: true
    });

    if (
      selectedTour &&
      (journeyCompleted || !journeyActive) &&
      stop.id === selectedTour.stops[selectedTour.stops.length - 1]?.id
    ) {
      setDetailTourId(selectedTour.id);
    }
  };

  const topOverlayHotelName = selectedHotel ? `${selectedHotel.city} · ${selectedHotel.name}` : "Select a hotel";
  const routeVehicleCoordinate = routeMeta?.geojson.geometry.coordinates[
    Math.min(vehicleProgress, Math.max(routeMeta.geojson.geometry.coordinates.length - 1, 0))
  ] as [number, number] | undefined;

  return (
    <section className="experience-section">
      <div className="experience-shell">
        <div className="experience-map-stage">
          <div className="experience-topbar">
            <div className="experience-brand">Andean Planner</div>
            <div className="experience-topbar-title">{topOverlayHotelName}</div>
            <div className="experience-transport-switch">
              <button
                className={transportMode === "auto" ? "is-active" : ""}
                onClick={() => setTransportMode("auto")}
                type="button"
              >
                Auto
              </button>
              <button
                className={transportMode === "vuelo" ? "is-active" : ""}
                onClick={() => setTransportMode("vuelo")}
                type="button"
              >
                Vuelo
              </button>
            </div>
          </div>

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
              mapStyle="mapbox://styles/mapbox/outdoors-v12"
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
                const finalStop = tour.stops[tour.stops.length - 1];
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
                    hoveredTour.stops[hoveredTour.stops.length - 1]?.coordinates[1] ??
                    selectedHotel?.coordinates[1] ??
                    0
                  }
                  longitude={
                    hoveredTour.stops[hoveredTour.stops.length - 1]?.coordinates[0] ??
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
                      "line-opacity": transportMode === "vuelo" ? 0.4 : 0.34,
                      "line-width": transportMode === "vuelo" ? 8 : 9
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
                      "line-color": transportMode === "vuelo" ? "#7dd3fc" : "#f59e0b",
                      "line-opacity": transportMode === "vuelo" ? 0.94 : 0.96,
                      "line-width": transportMode === "vuelo" ? 4.2 : 5,
                      "line-dasharray": transportMode === "vuelo" ? [1.4, 1.4] : [0.2, 1.2]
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
                      transform: `rotate(${routeMeta.heading + (transportMode === "vuelo" ? 90 : 0)}deg)`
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
                    {transportMode === "vuelo" ? "✈" : "🚗"} {selectedTour.durationHours}h
                  </div>
                </Marker>
              ) : null}

              {selectedTour?.stops.map((stop, index) => {
                const isVisible =
                  !journeyActive || journeyCompleted || revealedStopIds.includes(stop.id);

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
                    }`}
                    onClick={() => handleStopSelect(stop)}
                    type="button"
                  >
                    {index + 1}
                  </button>
                </Marker>
                );
              })}
            </Map>
          ) : (
            <div className="experience-map-fallback">
              <h3>Mapbox token missing</h3>
              <p>
                Set <code>VITE_MAPBOX_TOKEN</code> to activate the 3D Peru experience.
              </p>
            </div>
          )}

          {selectedHotel ? (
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

          {selectedHotelImage && selectedHotel ? (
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

          {selectedTour ? (
            <div className="experience-journey-overlay">
              <div>
                <span className="experience-kicker">
                  {journeyActive
                    ? "Journey in progress"
                    : journeyCompleted
                      ? "Arrival reached"
                      : "Route paused"}
                </span>
                <strong>{selectedTour.name}</strong>
                <p>
                  {journeyActive
                    ? "Traveling from the hotel across the route. Stops appear as the journey advances."
                    : journeyCompleted
                      ? "You reached the final stop. Click the last marker or Preview to open the experience details."
                      : "Route interaction is paused. You can now click the visible stops or open the tour details."}
                </p>
              </div>
              <div className="experience-journey-actions">
                {journeyActive ? (
                  <button
                    className="experience-secondary-button"
                    onClick={stopJourneyPreview}
                    type="button"
                  >
                    Stop journey
                  </button>
                ) : null}
                {!journeyActive ? (
                  <button
                    className="experience-secondary-button"
                    onClick={() => openTourDetail(selectedTour.id)}
                    type="button"
                  >
                    Show details
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <aside className={`experience-side-panel ${detailTour ? "is-detail" : ""}`}>
          {!selectedHotel ? (
            <div className="experience-empty-state">
              <span className="experience-kicker">Explore Peru</span>
              <h3>Select a hotel on the map to explore available tours.</h3>
              <p>
                The map is the entry point. Choose a base, then preview the experiences around it.
              </p>
            </div>
          ) : detailTour ? (
            <div className="experience-side-detail">
              <button
                className="experience-secondary-button experience-back-button"
                onClick={() => setDetailTourId(null)}
                type="button"
              >
                Back to tours
              </button>
              <MediaImage
                alt={detailTour.name}
                className="experience-side-detail-hero"
                fallbackIcon="Tour"
                fallbackLabel={detailTour.name}
                height={260}
                src={detailTour.heroImage}
                width={520}
              />
              <div className="experience-tour-drawer-content">
                <div className="experience-tour-drawer-header">
                  <div>
                    <span className="experience-kicker">Experience preview</span>
                    <h2>{detailTour.name}</h2>
                    <p>{detailTour.emotionalDescription}</p>
                  </div>
                  <div className="experience-tour-drawer-meta">
                    <span>{detailTour.durationHours}h</span>
                    <span>{getTourTypeLabel(detailTour.type)}</span>
                  </div>
                </div>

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
                  <span className="experience-section-label">Stops visited</span>
                  <div className="experience-stop-list">
                    {detailTour.stops.map((stop, index) => (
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
                  <button className="experience-primary-button" type="button">
                    Request proposal
                  </button>
                  <button className="experience-secondary-button" type="button">
                    View route summary
                  </button>
                </div>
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
                            {selectedTourId === tour.id && !journeyActive ? "Open details" : "Preview"}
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

      </div>
    </section>
  );
}
