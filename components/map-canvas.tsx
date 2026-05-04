"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Hotel } from "@/lib/travel-data";
import { TransportMode } from "@/lib/travel-utils";

declare global {
  interface Window {
    google?: typeof google;
  }
}

interface RouteVisualLeg {
  fromHotelId: string;
  toHotelId: string;
  durationText: string;
  mode: TransportMode;
}

interface RoutePoint {
  lat: number;
  lng: number;
}

interface MapCanvasProps {
  hotels: Hotel[];
  selectedHotelIds: string[];
  activeHotelId: string | null;
  activeHotel: Hotel | null;
  previewImages: string[];
  transportMode: TransportMode;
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
  activeHotel,
  previewImages,
  transportMode,
  routeLegs,
  routePath,
  onHotelSelect
}: MapCanvasProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const labelMarkersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const chipMarkersRef = useRef<google.maps.Marker[]>([]);
  const routeMainRef = useRef<google.maps.Polyline | null>(null);
  const routeGlowRef = useRef<google.maps.Polyline | null>(null);
  const animationRef = useRef<number | null>(null);
  const hasFittedRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const selectedHotels = useMemo(
    () => hotels.filter((hotel) => selectedHotelIds.includes(hotel.id)),
    [hotels, selectedHotelIds]
  );
  const googleMapsUrl = activeHotel
    ? `https://www.google.com/maps/search/?api=1&query=${activeHotel.lat},${activeHotel.lng}`
    : "#";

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
            { elementType: "geometry", stylers: [{ saturation: -18 }, { lightness: 8 }] },
            { elementType: "labels.text.fill", stylers: [{ saturation: -50 }, { lightness: 18 }] },
            { elementType: "labels.text.stroke", stylers: [{ visibility: "off" }] },
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
            { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] }
          ]
        });

        const bounds = new google.maps.LatLngBounds();
        hotels.forEach((hotel) => {
          bounds.extend({ lat: hotel.lat, lng: hotel.lng });
        });

        if (!bounds.isEmpty()) {
          mapRef.current.fitBounds(bounds, 90);
          hasFittedRef.current = true;
        }

        setMapReady(true);
      })
      .catch(() => {
        mapRef.current = null;
        setMapReady(false);
      });

    return () => {
      disposed = true;
    };
  }, [apiKey, hotels]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) {
      return;
    }

    const map = mapRef.current;
    const markers = markersRef.current;
    const labelMarkers = labelMarkersRef.current;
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
        fillColor: isActive ? "#8f5724" : isSelected ? "#c48a4c" : "#8d9aa9",
        fillOpacity: isSelected ? 1 : 0.78,
        strokeColor: isActive ? "#fff7eb" : isSelected ? "#ffffff" : "#f8fafc",
        strokeWeight: isActive ? 5 : isSelected ? 3.5 : 2.5,
        scale: isActive ? 19 : isSelected ? 15 : 8.5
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
      marker.setZIndex(isActive ? 240 : isSelected ? 160 : 80);

      let labelMarker = labelMarkers.get(hotel.id);

      if (!labelMarker) {
        labelMarker = new google.maps.Marker({
          map,
          clickable: false,
          icon: {
            url:
              "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='2' height='2'></svg>",
            scaledSize: new google.maps.Size(2, 2),
            anchor: new google.maps.Point(-26, 0),
            labelOrigin: new google.maps.Point(0, 0)
          },
          zIndex: 260
        });
        labelMarkers.set(hotel.id, labelMarker);
      }

      labelMarker.setPosition({ lat: hotel.lat, lng: hotel.lng });
      labelMarker.setLabel({
        text: isSelected ? `${orderIndex + 1} ${hotel.city}` : hotel.city,
        color: isActive ? "#5b3713" : isSelected ? "#71431c" : "#6f7c89",
        fontSize: isSelected ? "12px" : "11px",
        fontWeight: isSelected ? "700" : "600",
        className: [
          "map-label-chip",
          isSelected ? "is-selected" : "is-available",
          isActive ? "is-active" : ""
        ]
          .filter(Boolean)
          .join(" ")
      });

      if (isSelected) {
        labelMarker.setZIndex(isActive ? 300 : 270);
      } else {
        labelMarker.setZIndex(120);
      }
    });
  }, [activeHotelId, hotels, mapReady, onHotelSelect, selectedHotelIds]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps || hasFittedRef.current) {
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    hotels.forEach((hotel) => {
      bounds.extend({ lat: hotel.lat, lng: hotel.lng });
    });

    if (!bounds.isEmpty()) {
      mapRef.current.fitBounds(bounds, 90);
      hasFittedRef.current = true;
      google.maps.event.trigger(mapRef.current, "resize");
    }
  }, [hotels, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps) {
      return;
    }

    if (routeMainRef.current) {
      routeMainRef.current.setMap(null);
      routeMainRef.current = null;
    }

    if (routeGlowRef.current) {
      routeGlowRef.current.setMap(null);
      routeGlowRef.current = null;
    }

    chipMarkersRef.current.forEach((marker) => marker.setMap(null));
    chipMarkersRef.current = [];

    if (animationRef.current) {
      window.clearInterval(animationRef.current);
      animationRef.current = null;
    }

    if (selectedHotels.length < 2) {
      return;
    }

    const path =
      transportMode === "vuelo"
        ? selectedHotels.flatMap((hotel, index, allHotels) => {
            if (index === allHotels.length - 1) {
              return [{ lat: hotel.lat, lng: hotel.lng }];
            }

            const nextHotel = allHotels[index + 1];
            const midLat = (hotel.lat + nextHotel.lat) / 2 + 1.6;
            const midLng = (hotel.lng + nextHotel.lng) / 2;
            return [
              { lat: hotel.lat, lng: hotel.lng },
              { lat: midLat, lng: midLng },
              { lat: nextHotel.lat, lng: nextHotel.lng }
            ];
          })
        : routePath.length > 1
          ? routePath
          : selectedHotels.map((hotel) => ({ lat: hotel.lat, lng: hotel.lng }));

    routeGlowRef.current = new google.maps.Polyline({
      map: mapRef.current,
      path,
      strokeColor: transportMode === "vuelo" ? "#7aa6bb" : "#d7a364",
      strokeOpacity: 0.2,
      strokeWeight: transportMode === "vuelo" ? 8 : 10,
      geodesic: transportMode === "vuelo"
    });

    routeMainRef.current = new google.maps.Polyline({
      map: mapRef.current,
      path,
      strokeColor: transportMode === "vuelo" ? "#4e7a92" : "#b9742f",
      strokeOpacity: transportMode === "vuelo" ? 0.9 : 0.82,
      strokeWeight: transportMode === "vuelo" ? 4 : 5,
      geodesic: transportMode === "vuelo",
      icons: [
        {
          icon: {
            path:
              transportMode === "vuelo"
                ? "M -1,0 1,0"
                : "M 0,-1 0,1",
            strokeOpacity: 0.8,
            strokeColor: transportMode === "vuelo" ? "#d8eef7" : "#f2d7b0",
            scale: transportMode === "vuelo" ? 4 : 3.4
          },
          offset: "0%",
          repeat: transportMode === "vuelo" ? "24px" : "18px"
        }
      ]
    });

    routeLegs.forEach((leg) => {
      const fromHotel = hotels.find((hotel) => hotel.id === leg.fromHotelId);
      const toHotel = hotels.find((hotel) => hotel.id === leg.toHotelId);

      if (!fromHotel || !toHotel) {
        return;
      }

      const chipMarker = new google.maps.Marker({
        map: mapRef.current,
        position: {
          lat: (fromHotel.lat + toHotel.lat) / 2,
          lng: (fromHotel.lng + toHotel.lng) / 2
        },
        clickable: false,
        icon: {
          url:
            "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='2' height='2'></svg>",
          scaledSize: new google.maps.Size(2, 2),
          labelOrigin: new google.maps.Point(0, 0)
        },
        label: {
          text: `${leg.mode === "vuelo" ? "✈" : "🚗"} ${leg.durationText}`,
          color: "#6a3f16",
          fontSize: "11px",
          fontWeight: "700",
          className: "map-duration-chip"
        },
        zIndex: 280
      });

      chipMarkersRef.current.push(chipMarker);
    });

    let offset = 0;
    animationRef.current = window.setInterval(() => {
      if (!routeMainRef.current) {
        return;
      }

      offset = (offset + 1) % 100;
      const icons = routeMainRef.current.get("icons");
      icons[0].offset = `${offset}%`;
      routeMainRef.current.set("icons", icons);
    }, 80);

    return () => {
      if (animationRef.current) {
        window.clearInterval(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [hotels, mapReady, routeLegs, routePath, selectedHotels, transportMode]);

  return (
    <div className="map-shell">
      <div className="map-atmosphere" />
      <div className="map-vignette" />
      {activeHotel ? (
        <div className="map-preview-overlay" key={activeHotel.id}>
          <div className="map-preview-header">
            <div>
              <span className="panel-kicker">Destination preview</span>
              <h3>{activeHotel.name}</h3>
              <p>
                {activeHotel.city} · {activeHotel.tagline}
              </p>
            </div>
            <div className="map-preview-actions">
              <a
                className="primary-button preview-primary preview-link"
                href={googleMapsUrl}
                rel="noreferrer"
                target="_blank"
              >
                View hotel
              </a>
              <a
                className="ghost-button preview-link"
                href={googleMapsUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open in Google Maps
              </a>
            </div>
          </div>
          <div className="map-preview-carousel">
            {previewImages.map((image, index) => (
              <div key={`${activeHotel.id}-${index}`} className="map-preview-slide">
                <Image
                  alt={`${activeHotel.city} preview ${index + 1}`}
                  className="map-preview-image"
                  height={112}
                  src={image}
                  width={176}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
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
