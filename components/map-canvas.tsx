"use client";

import { useEffect, useMemo, useRef } from "react";
import { Hotel } from "@/lib/travel-data";

declare global {
  interface Window {
    google?: typeof google;
  }
}

interface RouteVisualLeg {
  fromHotelId: string;
  toHotelId: string;
  durationText: string;
}

interface RoutePoint {
  lat: number;
  lng: number;
}

interface MapCanvasProps {
  hotels: Hotel[];
  selectedHotelIds: string[];
  activeHotelId: string | null;
  routeLegs: RouteVisualLeg[];
  routePath: RoutePoint[];
  onHotelSelect: (hotelId: string) => void;
}

const loaderPromiseCache = new Map<string, Promise<void>>();

function loadGoogleMaps(apiKey: string) {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  if (window.google?.maps) {
    return Promise.resolve();
  }

  if (loaderPromiseCache.has(apiKey)) {
    return loaderPromiseCache.get(apiKey)!;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-google-maps-loader="true"]'
    );

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Maps.")), {
        once: true
      });
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.defer = true;
    script.dataset.googleMapsLoader = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps."));
    document.head.appendChild(script);
  });

  loaderPromiseCache.set(apiKey, promise);
  return promise;
}

export function MapCanvas({
  hotels,
  selectedHotelIds,
  activeHotelId,
  routeLegs,
  routePath,
  onHotelSelect
}: MapCanvasProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const routeRef = useRef<google.maps.Polyline | null>(null);
  const animationRef = useRef<number | null>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const selectedHotels = useMemo(
    () => hotels.filter((hotel) => selectedHotelIds.includes(hotel.id)),
    [hotels, selectedHotelIds]
  );

  useEffect(() => {
    if (!apiKey || !mapElementRef.current) {
      return;
    }

    let disposed = false;

    loadGoogleMaps(apiKey)
      .then(() => {
        if (disposed || !mapElementRef.current || mapRef.current) {
          return;
        }

        mapRef.current = new google.maps.Map(mapElementRef.current, {
          center: { lat: -13.5, lng: -74.2 },
          zoom: 5.8,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] }
          ]
        });
      })
      .catch(() => {
        mapRef.current = null;
      });

    return () => {
      disposed = true;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!mapRef.current || !window.google?.maps) {
      return;
    }

    const map = mapRef.current;
    const markers = markersRef.current;
    const selectedSet = new Set(selectedHotelIds);

    hotels.forEach((hotel) => {
      let marker = markers.get(hotel.id);

      if (!marker) {
        marker = new google.maps.Marker({
          map,
          position: { lat: hotel.lat, lng: hotel.lng },
          title: hotel.city
        });

        marker.addListener("click", () => onHotelSelect(hotel.id));
        markers.set(hotel.id, marker);
      }

      const isActive = activeHotelId === hotel.id;
      const isSelected = selectedSet.has(hotel.id);
      const orderIndex = selectedHotelIds.indexOf(hotel.id);

      marker.setIcon({
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: isActive ? "#12355b" : isSelected ? "#2563eb" : "#94a3b8",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: isActive ? 4 : isSelected ? 3 : 2,
        scale: isActive ? 16 : isSelected ? 13 : 8
      });

      marker.setLabel(
        isSelected
          ? {
              text: `${orderIndex + 1}`,
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: "700"
            }
          : null
      );
      marker.setZIndex(isActive ? 200 : isSelected ? 120 : 80);
    });

    const bounds = new google.maps.LatLngBounds();
    const focusHotels = selectedHotels.length > 0 ? selectedHotels : hotels;

    focusHotels.forEach((hotel) => {
      bounds.extend({ lat: hotel.lat, lng: hotel.lng });
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 110);
    }

    google.maps.event.trigger(map, "resize");
  }, [activeHotelId, hotels, onHotelSelect, selectedHotelIds, selectedHotels]);

  useEffect(() => {
    if (!mapRef.current || !window.google?.maps) {
      return;
    }

    if (routeRef.current) {
      routeRef.current.setMap(null);
      routeRef.current = null;
    }

    if (animationRef.current) {
      window.clearInterval(animationRef.current);
      animationRef.current = null;
    }

    if (selectedHotels.length < 2) {
      return;
    }

    const path =
      routePath.length > 1
        ? routePath
        : selectedHotels.map((hotel) => ({ lat: hotel.lat, lng: hotel.lng }));

    routeRef.current = new google.maps.Polyline({
      map: mapRef.current,
      path,
      strokeOpacity: 0,
      strokeWeight: 4,
      icons: [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            strokeColor: "#2563eb",
            scale: 3
          },
          offset: "0%",
          repeat: "16px"
        }
      ]
    });

    let offset = 0;
    animationRef.current = window.setInterval(() => {
      if (!routeRef.current) {
        return;
      }

      offset = (offset + 1) % 100;
      const icons = routeRef.current.get("icons");
      icons[0].offset = `${offset}%`;
      routeRef.current.set("icons", icons);
    }, 80);

    return () => {
      if (animationRef.current) {
        window.clearInterval(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [routePath, selectedHotels]);

  return (
    <div className="map-shell">
      {!apiKey ? (
        <div className="map-fallback">
          <div className="map-fallback-badge">Google Maps ready</div>
          <h3>Add your API key to activate the live map</h3>
          <p>
            Set <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> and this panel becomes a
            zoomable, pannable Google map with hotel markers and animated routes.
          </p>
          <div className="map-fallback-grid">
            {hotels.map((hotel) => (
              <button
                key={hotel.id}
                className={`map-fallback-pin ${
                  activeHotelId === hotel.id ? "is-active" : ""
                }`}
                onClick={() => onHotelSelect(hotel.id)}
                type="button"
              >
                <span>{hotel.city}</span>
                <small>{hotel.name}</small>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div
        className={`map-canvas ${!apiKey ? "is-hidden" : ""}`}
        ref={mapElementRef}
      />

      {routeLegs.length > 0 ? (
        <div className="map-route-overlay">
          <span>Route legs</span>
          {routeLegs.map((leg) => {
            const fromHotel = hotels.find((hotel) => hotel.id === leg.fromHotelId);
            const toHotel = hotels.find((hotel) => hotel.id === leg.toHotelId);

            return (
              <div key={`${leg.fromHotelId}-${leg.toHotelId}`} className="map-route-leg">
                <strong>
                  {fromHotel?.city} → {toHotel?.city}
                </strong>
                <small>{leg.durationText}</small>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
