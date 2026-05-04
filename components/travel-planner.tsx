"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { MapCanvas } from "@/components/map-canvas";
import { Hotel, hotels } from "@/lib/travel-data";
import {
  buildFallbackLegs,
  formatDays,
  formatHours,
  getHotelById,
  getHotelDays,
  getPacingSuggestion,
  getTotalTourHours,
  getTotalTravelHours,
  getTravelDays,
  getTripDays,
  getToursByIds,
  permutations,
  RouteLeg,
  TransportMode
} from "@/lib/travel-utils";

type ItineraryState = Record<string, string[]>;

interface PlannerSuggestions {
  addTourSuggestion: Hotel["tours"][number] | null;
  routeSuggestion: { sequence: string[]; hours: number } | null;
  extraHotelSuggestion: Hotel | null;
}

function getDirectionsService(apiKeyPresent: boolean) {
  if (!apiKeyPresent || typeof window === "undefined" || !window.google?.maps) {
    return null;
  }

  return new google.maps.DirectionsService();
}

function getHotelPreviewImages(hotel: Hotel) {
  const uniqueImages = [hotel.image, ...hotel.tours.map((tour) => tour.image)].filter(
    (image, index, allImages) => allImages.indexOf(image) === index
  );

  return uniqueImages.slice(0, 3);
}

function buildTourJourney(tour: Hotel["tours"][number], hotel: Hotel) {
  return [
    `Departure from ${hotel.name}`,
    tour.type === "Full day"
      ? `Main experience: ${tour.name} with guided highlights`
      : `Main activity: ${tour.name} at a slower half-day rhythm`,
    `Return to ${hotel.city} hotel base`
  ];
}

function buildTourTags(tour: Hotel["tours"][number], hotel: Hotel) {
  const tags = [];

  if (hotel.altitude) {
    tags.push(hotel.altitude);
  }

  if (tour.durationHours >= 8) {
    tags.push("High energy");
  } else {
    tags.push("Easy pace");
  }

  tags.push(hotel.bestFor);
  return tags.slice(0, 3);
}

export function TravelPlanner() {
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const [selectedHotelIds, setSelectedHotelIds] = useState<string[]>([]);
  const [itinerary, setItinerary] = useState<ItineraryState>({});
  const [routePath, setRoutePath] = useState<{ lat: number; lng: number }[]>([]);
  const [routeLegs, setRouteLegs] = useState<RouteLeg[]>(() =>
    buildFallbackLegs(hotels, [])
  );
  const [transportMode, setTransportMode] = useState<TransportMode>("auto");
  const [expandedTourId, setExpandedTourId] = useState<string | null>(null);
  const [totalHours, setTotalHours] = useState(0);
  const [totalDays, setTotalDays] = useState(0);

  const apiKeyPresent = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

  const selectedHotels = useMemo(
    () =>
      selectedHotelIds
        .map((hotelId) => getHotelById(hotels, hotelId))
        .filter((hotel): hotel is Hotel => Boolean(hotel)),
    [selectedHotelIds]
  );

  useEffect(() => {
    if (selectedHotelId && !selectedHotelIds.includes(selectedHotelId)) {
      setSelectedHotelId(selectedHotelIds[0] ?? null);
    }
  }, [selectedHotelId, selectedHotelIds]);

  useEffect(() => {
    if (selectedHotelIds.length < 2) {
      setRoutePath([]);
      setRouteLegs([]);
      return;
    }

    const fallbackLegs = buildFallbackLegs(hotels, selectedHotelIds, transportMode);
    setRoutePath(selectedHotels.map((hotel) => ({ lat: hotel.lat, lng: hotel.lng })));
    setRouteLegs(fallbackLegs);

    const directionsService = transportMode === "auto" ? getDirectionsService(apiKeyPresent) : null;

    if (!directionsService) {
      return;
    }

    const firstHotel = selectedHotels[0];
    const lastHotel = selectedHotels[selectedHotels.length - 1];

    if (!firstHotel || !lastHotel) {
      return;
    }

    directionsService.route(
      {
        origin: { lat: firstHotel.lat, lng: firstHotel.lng },
        destination: { lat: lastHotel.lat, lng: lastHotel.lng },
        waypoints: selectedHotels.slice(1, -1).map((hotel) => ({
          location: { lat: hotel.lat, lng: hotel.lng },
          stopover: true
        })),
        travelMode: google.maps.TravelMode.DRIVING,
        optimizeWaypoints: false
      },
      (result, status) => {
        if (status !== "OK" || !result) {
          return;
        }

        const legs = result.routes[0]?.legs?.map((leg, index): RouteLeg => ({
          fromHotelId: selectedHotelIds[index],
          toHotelId: selectedHotelIds[index + 1],
          durationHours: Number(((leg.duration?.value ?? 0) / 3600).toFixed(1)),
          durationText: leg.duration?.text ?? "Unavailable",
          summaryText: `${selectedHotels[index]?.city} → ${selectedHotels[index + 1]?.city} · ${
            leg.duration?.text ?? "Unavailable"
          } drive`,
          mode: "auto"
        }));

        if (legs?.length) {
          setRouteLegs(legs);
        }

        const path =
          result.routes[0]?.overview_path?.map((point) => ({
            lat: point.lat(),
            lng: point.lng()
          })) ?? [];

        if (path.length > 1) {
          setRoutePath(path);
        }
      }
    );
  }, [apiKeyPresent, selectedHotelIds, selectedHotels, transportMode]);

  const hotelSummaries = useMemo(
    () =>
      selectedHotels.map((hotel) => {
        const tourIds = itinerary[hotel.id] ?? [];
        const tours = getToursByIds(hotel, tourIds);
        const totalHours = getTotalTourHours(tours);
        const totalDays = getHotelDays(totalHours);
        const pacingSuggestion = getPacingSuggestion(totalHours, totalDays);

        return {
          hotel,
          tours,
          totalHours,
          totalDays,
          pacingSuggestion
        };
      }),
    [itinerary, selectedHotels]
  );

  const totalHotelDays = useMemo(
    () => hotelSummaries.reduce((sum, summary) => sum + summary.totalDays, 0),
    [hotelSummaries]
  );
  const totalTravelHours = useMemo(() => getTotalTravelHours(routeLegs), [routeLegs]);
  const totalTripDays = useMemo(
    () => getTripDays(totalHotelDays, totalTravelHours),
    [totalHotelDays, totalTravelHours]
  );

  useEffect(() => {
    const nextTotalHours = hotelSummaries.reduce((sum, summary) => sum + summary.totalHours, 0);
    setTotalHours(nextTotalHours);
    setTotalDays(totalTripDays);
  }, [hotelSummaries, totalTripDays]);

  const activeHotel = selectedHotelId ? getHotelById(hotels, selectedHotelId) ?? null : null;
  const activeHotelTourIds = new Set(activeHotel ? itinerary[activeHotel.id] ?? [] : []);
  const expandedTour =
    activeHotel && expandedTourId
      ? activeHotel.tours.find((tour) => tour.id === expandedTourId) ?? null
      : null;

  useEffect(() => {
    if (!expandedTourId) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpandedTourId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedTourId]);

  useEffect(() => {
    setExpandedTourId(null);
  }, [selectedHotelId]);

  const suggestions = useMemo<PlannerSuggestions>(() => {
    if (!activeHotel) {
      return {
        addTourSuggestion: null,
        routeSuggestion: null,
        extraHotelSuggestion: hotels.find((hotel) => !selectedHotelIds.includes(hotel.id)) ?? null
      };
    }

    const selectedSet = new Set(selectedHotelIds);
    const currentHours = getTotalTourHours(getToursByIds(activeHotel, itinerary[activeHotel.id] ?? []));
    const remainingTours = activeHotel.tours.filter((tour) => !activeHotelTourIds.has(tour.id));
    const addTourSuggestion =
      remainingTours.find((tour) => currentHours + tour.durationHours <= 8) ??
      remainingTours[0] ??
      null;

    let routeSuggestion: { sequence: string[]; hours: number } | null = null;

    if (selectedHotelIds.length >= 3 && selectedHotelIds.length <= 6) {
      const currentTravelHours = getTotalTravelHours(
        buildFallbackLegs(hotels, selectedHotelIds, transportMode)
      );
      const currentPermutations = permutations(selectedHotelIds);

      currentPermutations.forEach((sequence) => {
        const hours = getTotalTravelHours(buildFallbackLegs(hotels, sequence, transportMode));

        if (hours + 0.3 < currentTravelHours) {
          if (!routeSuggestion || hours < routeSuggestion.hours) {
            routeSuggestion = { sequence, hours };
          }
        }
      });
    }

    const extraHotelSuggestion =
      hotels.find((hotel) => {
        if (selectedSet.has(hotel.id)) {
          return false;
        }

        return hotel.region === activeHotel.region || hotel.city === "Arequipa";
      }) ?? null;

    return {
      addTourSuggestion,
      routeSuggestion,
      extraHotelSuggestion
    };
  }, [activeHotel, activeHotelTourIds, itinerary, selectedHotelIds, transportMode]);

  const handleHotelSelect = (hotelId: string) => {
    setSelectedHotelId(hotelId);
    setSelectedHotelIds((current) =>
      current.includes(hotelId) ? current : [...current, hotelId]
    );
  };

  const handleAddTour = (hotelId: string, tourId: string) => {
    setSelectedHotelIds((current) =>
      current.includes(hotelId) ? current : [...current, hotelId]
    );
    setSelectedHotelId(hotelId);
    setItinerary((current) => {
      const hotelTours = current[hotelId] ?? [];

      if (hotelTours.includes(tourId)) {
        return current;
      }

      return {
        ...current,
        [hotelId]: [...hotelTours, tourId]
      };
    });
  };

  const handleRemoveTour = (hotelId: string, tourId: string) => {
    setItinerary((current) => ({
      ...current,
      [hotelId]: (current[hotelId] ?? []).filter((id) => id !== tourId)
    }));
  };

  const handleClearTrip = () => {
    setSelectedHotelIds([]);
    setSelectedHotelId(null);
    setItinerary({});
    setRoutePath([]);
    setRouteLegs([]);
  };

  const applySuggestedRoute = () => {
    if (!suggestions.routeSuggestion) {
      return;
    }

    setSelectedHotelIds(suggestions.routeSuggestion.sequence);
  };

  const moveHotel = (hotelId: string, direction: "up" | "down") => {
    setSelectedHotelIds((current) => {
      const index = current.indexOf(hotelId);

      if (index === -1) {
        return current;
      }

      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= current.length) {
        return current;
      }

      const next = [...current];
      const [hotel] = next.splice(index, 1);
      next.splice(targetIndex, 0, hotel);
      return next;
    });
  };

  const previewImages = activeHotel ? getHotelPreviewImages(activeHotel) : [];
  const googleMapsUrl = activeHotel
    ? `https://www.google.com/maps/search/?api=1&query=${activeHotel.lat},${activeHotel.lng}`
    : null;
  const routeSummary =
    selectedHotels.length > 0
      ? selectedHotels.map((hotel) => hotel.city).join(" → ")
      : "Select hotels on map";
  const pageStyle = activeHotel
      ? ({
          "--destination-accent": activeHotel.accent,
          "--destination-accent-soft": activeHotel.accentSoft,
          "--destination-glow": activeHotel.glow,
          "--destination-atmosphere": activeHotel.atmosphere
      } as CSSProperties)
    : undefined;

  return (
    <main className="planner-page" style={pageStyle}>
      <header className="planner-header">
        <div className="topbar-brand">
          <span className="brand-mark">A</span>
          <span className="brand-name">Andean Planner</span>
        </div>
        <div className="topbar-route">{routeSummary}</div>
        <div className="trip-metrics">
          <div className="metric-card">
            <strong>{totalDays} days</strong>
          </div>
          <div className="metric-card">
            <strong>{formatHours(totalHours)}</strong>
          </div>
          <button className="ghost-button" onClick={handleClearTrip} type="button">
            Clear itinerary
          </button>
        </div>
      </header>

      <section className="planner-shell">
        <aside className="panel itinerary-panel">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">Journey</span>
            </div>
          </div>

          <div className="journey-summary">
            <span>{selectedHotelIds.length} stops</span>
            <span>{totalDays} days</span>
          </div>

          <div className="hotel-stack">
            {hotelSummaries.length === 0 ? (
              <div className="empty-card">
                <h3>Pick hotels on the map</h3>
                <p>Your itinerary appears here grouped by hotel, with tours nested inside.</p>
              </div>
            ) : null}

            {hotelSummaries.map((summary, index) => (
              <article
                key={summary.hotel.id}
                className={`hotel-card ${
                  summary.hotel.id === selectedHotelId ? "is-active" : ""
                }`}
                onClick={() => setSelectedHotelId(summary.hotel.id)}
              >
                <div className="hotel-accent-line" />
                <div className="hotel-card-top">
                  <div className="hotel-card-main">
                    <div className="hotel-order">{index + 1}</div>
                    <Image
                      alt={summary.hotel.city}
                      className="hotel-thumb"
                      height={56}
                      src={summary.hotel.image}
                      width={56}
                    />
                    <div className="hotel-card-identity">
                      <span className="stop-kicker">Stop {index + 1}</span>
                      <h3>{summary.hotel.city}</h3>
                      <p>{summary.hotel.name}</p>
                    </div>
                  </div>
                  <div className="hotel-card-actions">
                    <div className="hotel-card-stats">
                      <div className="hotel-days">{formatDays(summary.totalDays)}</div>
                      <span className="hotel-hours-inline">
                        {formatHours(summary.totalHours)} tours
                      </span>
                    </div>
                    <div className="order-controls">
                      <button
                        aria-label={`Move ${summary.hotel.city} up`}
                        className="icon-button"
                        disabled={index === 0}
                        onClick={(event) => {
                          event.stopPropagation();
                          moveHotel(summary.hotel.id, "up");
                        }}
                        type="button"
                      >
                        ↑
                      </button>
                      <button
                        aria-label={`Move ${summary.hotel.city} down`}
                        className="icon-button"
                        disabled={index === hotelSummaries.length - 1}
                        onClick={(event) => {
                          event.stopPropagation();
                          moveHotel(summary.hotel.id, "down");
                        }}
                        type="button"
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                </div>

                <div className="hotel-journal-row">
                  <span>{summary.hotel.region}</span>
                </div>

                <div className="tour-list">
                  {summary.tours.length === 0 ? (
                    <div className="tour-empty">No tours selected yet for this hotel.</div>
                  ) : null}

                  {summary.tours.map((tour) => (
                    <div key={tour.id} className="tour-item">
                      <div className="tour-item-icon">
                        {tour.type === "Full day" ? "FD" : "HD"}
                      </div>
                      <div className="tour-item-copy">
                        <strong>{tour.name}</strong>
                        <small>
                          {tour.type} · {formatHours(tour.durationHours)}
                        </small>
                      </div>
                      <button
                        className="text-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemoveTour(summary.hotel.id, tour.id);
                        }}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {summary.pacingSuggestion ? (
                  <div className="alert-card">{summary.pacingSuggestion}</div>
                ) : null}

                {routeLegs[index] ? (
                  <div className="transfer-chip">
                    Transfer to {getHotelById(hotels, routeLegs[index].toHotelId)?.city}:{" "}
                    {routeLegs[index].durationText}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </aside>

        <section className="panel map-panel">
          <div className="transport-toolbar">
            <span className="map-caption">Peru hotel network</span>
            <span className="transport-label">Transport</span>
            <div className="transport-switch">
              <button
                className={`transport-button ${transportMode === "auto" ? "is-active" : ""}`}
                onClick={() => setTransportMode("auto")}
                type="button"
              >
                Auto
              </button>
              <button
                className={`transport-button ${transportMode === "vuelo" ? "is-active" : ""}`}
                onClick={() => setTransportMode("vuelo")}
                type="button"
              >
                Vuelo
              </button>
            </div>
          </div>

          <div className="map-workspace">
            <MapCanvas
              activeHotel={activeHotel}
              activeHotelId={selectedHotelId}
              hotels={hotels}
              onHotelSelect={handleHotelSelect}
              previewImages={previewImages}
              transportMode={transportMode}
              routeLegs={routeLegs}
              routePath={routePath}
              selectedHotelIds={selectedHotelIds}
            />
          </div>

          {routeLegs.length > 0 ? (
            <div className="route-summary-list">
              {routeLegs.map((leg) => (
                <div key={`${leg.fromHotelId}-${leg.toHotelId}-${leg.mode}`} className="route-summary-item">
                  <span>{leg.mode === "vuelo" ? "✈" : "🚗"}</span>
                  <strong>{leg.summaryText}</strong>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        <aside className="panel detail-panel">
          {activeHotel ? (
            <>
              <div className="panel-header">
                <span className="panel-kicker">Tours</span>
              </div>

              <div className="detail-hero">
                <Image
                  alt={activeHotel.city}
                  className="detail-image"
                  height={240}
                  src={activeHotel.image}
                  width={480}
                />
                <div className="detail-copy">
                  <strong>{activeHotel.name}</strong>
                  <p className="detail-location">
                    {activeHotel.city} · {activeHotel.region}
                  </p>
                  <p>{activeHotel.description}</p>
                  <small className="detail-meta">
                    {activeHotel.altitude} · {activeHotel.category}
                  </small>
                </div>
              </div>

              <div className="tours-heading">
                <span>Available tours</span>
                <strong>{activeHotel.tours.length}</strong>
              </div>

              <div className="tour-catalog">
                {activeHotel.tours.map((tour) => {
                  const isAdded = activeHotelTourIds.has(tour.id);
                  const isExpanded = expandedTourId === tour.id;

                  return (
                    <article
                      key={tour.id}
                      className={`tour-card ${isAdded ? "is-added" : ""} ${
                        isExpanded ? "is-expanded" : ""
                      }`}
                      onClick={() => setExpandedTourId((current) => (current === tour.id ? null : tour.id))}
                    >
                      <Image
                        alt={tour.name}
                        className="tour-card-image"
                        height={164}
                        src={tour.image}
                        width={280}
                      />
                      <div className="tour-card-body">
                        <div className="tour-card-header">
                          <h3>{tour.name}</h3>
                          <span>{formatHours(tour.durationHours)}</span>
                        </div>
                        <div className="tour-meta">
                          <span>{tour.type}</span>
                          <span>{tour.tags.join(" · ")}</span>
                        </div>
                        <p>{tour.description}</p>
                        <div className="tour-card-actions">
                          <button
                            className={`primary-button ${isAdded ? "is-disabled" : ""}`}
                            disabled={isAdded}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleAddTour(activeHotel.id, tour.id);
                            }}
                            type="button"
                          >
                            {isAdded ? "Added" : "Add to itinerary"}
                          </button>
                          <button
                            className="ghost-button secondary-inline"
                            onClick={(event) => {
                              event.stopPropagation();
                              setExpandedTourId((current) => (current === tour.id ? null : tour.id));
                            }}
                            type="button"
                          >
                            {isExpanded ? "Close preview" : "Preview"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-card">
              <h3>Select a hotel on the map</h3>
              <p>
                Click any hotel marker to see available tours, hotel details and destination
                imagery here.
              </p>
            </div>
          )}

          <div className="suggestions-card">
            <div className="suggestions-heading">
              <span>Smart suggestions</span>
            </div>

            {activeHotel && suggestions.addTourSuggestion ? (
              <div className="suggestion-row">
                <div>
                  <strong>Add one more tour</strong>
                  <p>
                    {suggestions.addTourSuggestion.name} fits naturally into the current stay at{" "}
                    {activeHotel.city}.
                  </p>
                </div>
                <button
                  className="text-button"
                  onClick={() =>
                    handleAddTour(activeHotel.id, suggestions.addTourSuggestion!.id)
                  }
                  type="button"
                >
                  Add
                </button>
              </div>
            ) : null}

            {suggestions.routeSuggestion ? (
              <div className="suggestion-row">
                <div>
                  <strong>Reduce travel time</strong>
                  <p>
                    Move to{" "}
                    {suggestions.routeSuggestion.sequence
                      .map((hotelId) => getHotelById(hotels, hotelId)?.city)
                      .join(" → ")}{" "}
                    to save time on transfers.
                  </p>
                </div>
                <button className="text-button" onClick={applySuggestedRoute} type="button">
                  Apply
                </button>
              </div>
            ) : null}

            {suggestions.extraHotelSuggestion ? (
              <div className="suggestion-row">
                <div>
                  <strong>Consider another stop</strong>
                  <p>
                    {suggestions.extraHotelSuggestion.city} complements the current route with a
                    different pace and tour mix.
                  </p>
                </div>
                <button
                  className="text-button"
                  onClick={() => handleHotelSelect(suggestions.extraHotelSuggestion!.id)}
                  type="button"
                >
                  Add hotel
                </button>
              </div>
            ) : null}

            {!suggestions.addTourSuggestion &&
            !suggestions.routeSuggestion &&
            !suggestions.extraHotelSuggestion ? (
              <p className="suggestion-empty">
                Keep selecting hotels and tours to unlock routing and pacing suggestions.
              </p>
            ) : null}
          </div>
        </aside>
      </section>

      {expandedTour && activeHotel ? (
        <div
          aria-hidden="true"
          className="tour-detail-layer"
          onClick={() => setExpandedTourId(null)}
        >
          <aside
            aria-label={`${expandedTour.name} details`}
            className="tour-detail-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              aria-label="Close tour preview"
              className="tour-detail-close"
              onClick={() => setExpandedTourId(null)}
              type="button"
            >
              ×
            </button>

            <Image
              alt={expandedTour.name}
              className="tour-detail-hero"
              height={380}
              src={expandedTour.image}
              width={960}
            />

            <div className="tour-detail-content">
              <div className="tour-detail-header">
                <div>
                  <span className="panel-kicker">Experience preview</span>
                  <h2>{expandedTour.name}</h2>
                  <p className="tour-detail-description">{expandedTour.description}</p>
                </div>
                <div className="tour-detail-meta">
                  <span>{formatHours(expandedTour.durationHours)}</span>
                  <span>{expandedTour.type}</span>
                </div>
              </div>

              <section className="tour-detail-section">
                <span className="tour-section-label">Itinerary</span>
                <div className="tour-journey-list">
                  {buildTourJourney(expandedTour, activeHotel).map((step) => (
                    <div key={step} className="tour-journey-step">
                      <span />
                      <p>{step}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="tour-detail-section">
                <span className="tour-section-label">Includes</span>
                <div className="tour-includes-list">
                  <span>Transport</span>
                  <span>Guide</span>
                  <span>Tickets</span>
                </div>
              </section>

              <section className="tour-detail-section">
                <span className="tour-section-label">Details</span>
                <div className="tour-tag-row">
                  {buildTourTags(expandedTour, activeHotel).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </section>

              <section className="tour-detail-section">
                <span className="tour-section-label">Gallery</span>
                <div className="tour-gallery-row">
                  {[expandedTour.image, ...previewImages]
                    .filter((image, index, allImages) => allImages.indexOf(image) === index)
                    .slice(0, 5)
                    .map((image, index) => (
                      <div key={`${expandedTour.id}-${index}`} className="tour-gallery-frame">
                        <Image
                          alt={`${expandedTour.name} gallery ${index + 1}`}
                          className="tour-gallery-image"
                          height={128}
                          src={image}
                          width={180}
                        />
                      </div>
                    ))}
                </div>
              </section>

              <div className="tour-detail-actions">
                <button
                  className={`primary-button ${activeHotelTourIds.has(expandedTour.id) ? "is-disabled" : ""}`}
                  disabled={activeHotelTourIds.has(expandedTour.id)}
                  onClick={() => handleAddTour(activeHotel.id, expandedTour.id)}
                  type="button"
                >
                  {activeHotelTourIds.has(expandedTour.id)
                    ? "Added to itinerary"
                    : "Add to itinerary"}
                </button>
                <button
                  className="ghost-button secondary-inline"
                  onClick={() => setExpandedTourId(null)}
                  type="button"
                >
                  Back
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
