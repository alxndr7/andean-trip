"use client";

import Image from "next/image";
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
  RouteLeg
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

export function TravelPlanner() {
  const [selectedHotelIds, setSelectedHotelIds] = useState<string[]>(["lima", "cusco"]);
  const [activeHotelId, setActiveHotelId] = useState<string>("cusco");
  const [itinerary, setItinerary] = useState<ItineraryState>({
    cusco: ["cusco-machu-picchu", "cusco-city-tour"],
    lima: ["lima-catacombs"]
  });
  const [routePath, setRoutePath] = useState<{ lat: number; lng: number }[]>([]);
  const [routeLegs, setRouteLegs] = useState<RouteLeg[]>(() =>
    buildFallbackLegs(hotels, ["lima", "cusco"])
  );

  const apiKeyPresent = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

  const selectedHotels = useMemo(
    () =>
      selectedHotelIds
        .map((hotelId) => getHotelById(hotels, hotelId))
        .filter((hotel): hotel is Hotel => Boolean(hotel)),
    [selectedHotelIds]
  );

  useEffect(() => {
    if (!selectedHotelIds.includes(activeHotelId) && selectedHotelIds.length > 0) {
      setActiveHotelId(selectedHotelIds[selectedHotelIds.length - 1]);
    }
  }, [activeHotelId, selectedHotelIds]);

  useEffect(() => {
    if (selectedHotelIds.length < 2) {
      setRoutePath([]);
      setRouteLegs([]);
      return;
    }

    const fallbackLegs = buildFallbackLegs(hotels, selectedHotelIds);
    setRoutePath(selectedHotels.map((hotel) => ({ lat: hotel.lat, lng: hotel.lng })));
    setRouteLegs(fallbackLegs);

    const directionsService = getDirectionsService(apiKeyPresent);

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

        const legs = result.routes[0]?.legs?.map((leg, index) => ({
          fromHotelId: selectedHotelIds[index],
          toHotelId: selectedHotelIds[index + 1],
          durationHours: Number(((leg.duration?.value ?? 0) / 3600).toFixed(1)),
          durationText: leg.duration?.text ?? "Unavailable"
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
  }, [apiKeyPresent, selectedHotelIds, selectedHotels]);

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

  const activeHotel = getHotelById(hotels, activeHotelId) ?? hotels[0];
  const activeHotelTourIds = new Set(itinerary[activeHotel.id] ?? []);

  const suggestions = useMemo<PlannerSuggestions>(() => {
    const selectedSet = new Set(selectedHotelIds);
    const currentHours = getTotalTourHours(getToursByIds(activeHotel, itinerary[activeHotel.id] ?? []));
    const remainingTours = activeHotel.tours.filter((tour) => !activeHotelTourIds.has(tour.id));
    const addTourSuggestion =
      remainingTours.find((tour) => currentHours + tour.durationHours <= 8) ??
      remainingTours[0] ??
      null;

    let routeSuggestion: { sequence: string[]; hours: number } | null = null;

    if (selectedHotelIds.length >= 3 && selectedHotelIds.length <= 6) {
      const currentTravelHours = getTotalTravelHours(buildFallbackLegs(hotels, selectedHotelIds));
      const currentPermutations = permutations(selectedHotelIds);

      currentPermutations.forEach((sequence) => {
        const hours = getTotalTravelHours(buildFallbackLegs(hotels, sequence));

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
  }, [activeHotel, activeHotelTourIds, itinerary, selectedHotelIds]);

  const handleHotelSelect = (hotelId: string) => {
    setActiveHotelId(hotelId);
    setSelectedHotelIds((current) =>
      current.includes(hotelId) ? current : [...current, hotelId]
    );
  };

  const handleAddTour = (hotelId: string, tourId: string) => {
    setSelectedHotelIds((current) =>
      current.includes(hotelId) ? current : [...current, hotelId]
    );
    setActiveHotelId(hotelId);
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

  return (
    <main className="planner-page">
      <header className="planner-header">
        <div>
          <span className="eyebrow">Hotel-first multi-destination planner</span>
          <h1>Build the trip around hotels and their tours</h1>
        </div>
        <div className="trip-metrics">
          <div className="metric-card">
            <span>Total trip</span>
            <strong>{totalTripDays} days</strong>
            <small>{selectedHotelIds.length} hotels selected</small>
          </div>
          <div className="metric-card">
            <span>Travel load</span>
            <strong>{formatHours(totalTravelHours)}</strong>
            <small>{getTravelDays(totalTravelHours)} travel days</small>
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
              <span className="panel-kicker">Your journey</span>
              <h2>{totalTripDays} days planned</h2>
            </div>
          </div>

          <div className="journey-summary">
            <span>{selectedHotelIds.length} hotels</span>
            <span>{formatHours(totalTravelHours)} transfers</span>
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
                  summary.hotel.id === activeHotelId ? "is-active" : ""
                }`}
                onClick={() => setActiveHotelId(summary.hotel.id)}
              >
                <div className="hotel-card-top">
                  <div className="hotel-order">{index + 1}</div>
                  <div>
                    <h3>{summary.hotel.city}</h3>
                    <p>{summary.hotel.name}</p>
                  </div>
                  <div className="hotel-days">{formatDays(summary.totalDays)}</div>
                </div>

                <div className="hotel-hours">
                  <span>{formatHours(summary.totalHours)} of tours</span>
                  <span>{summary.tours.length} experiences</span>
                </div>

                <div className="tour-list">
                  {summary.tours.length === 0 ? (
                    <div className="tour-empty">No tours selected yet for this hotel.</div>
                  ) : null}

                  {summary.tours.map((tour) => (
                    <div key={tour.id} className="tour-item">
                      <div>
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
          <div className="panel-header">
            <div>
              <span className="panel-kicker">Route map</span>
              <h2>Selected hotels only</h2>
            </div>
            <div className="route-inline">
              {selectedHotels.map((hotel, index) => (
                <span key={hotel.id}>
                  {index + 1}. {hotel.city}
                </span>
              ))}
            </div>
          </div>

          <MapCanvas
            activeHotelId={activeHotelId}
            hotels={hotels}
            onHotelSelect={handleHotelSelect}
            routeLegs={routeLegs}
            routePath={routePath}
            selectedHotelIds={selectedHotelIds}
          />
        </section>

        <aside className="panel detail-panel">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">{activeHotel.region}</span>
              <h2>{activeHotel.city}</h2>
              <p>{activeHotel.name}</p>
            </div>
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
              <strong>{activeHotel.tagline}</strong>
              <p>{activeHotel.description}</p>
            </div>
          </div>

          <div className="tours-heading">
            <span>Available tours</span>
            <strong>{activeHotel.tours.length}</strong>
          </div>

          <div className="tour-catalog">
            {activeHotel.tours.map((tour) => {
              const isAdded = activeHotelTourIds.has(tour.id);

              return (
                <article key={tour.id} className={`tour-card ${isAdded ? "is-added" : ""}`}>
                  <Image
                    alt={tour.name}
                    className="tour-card-image"
                    height={140}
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
                    <button
                      className={`primary-button ${isAdded ? "is-disabled" : ""}`}
                      disabled={isAdded}
                      onClick={() => handleAddTour(activeHotel.id, tour.id)}
                      type="button"
                    >
                      {isAdded ? "Added to itinerary" : "Add to itinerary"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="suggestions-card">
            <div className="suggestions-heading">
              <span>Smart suggestions</span>
              <strong>Adaptive</strong>
            </div>

            {suggestions.addTourSuggestion ? (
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
    </main>
  );
}
