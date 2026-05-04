"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MediaImage } from "@/components/media-image";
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
  activeTourId: string | null;
  previewImages: string[];
  transportMode: TransportMode;
  routeLegs: RouteVisualLeg[];
  routePath: RoutePoint[];
  onHotelSelect: (hotelId: string) => void;
  onTourPreview: (hotelId: string, tourId: string) => void;
}

interface HtmlMarkerHandle {
  setPosition: (position: google.maps.LatLngLiteral) => void;
  setHtml: (html: string) => void;
  setZIndex: (zIndex: number) => void;
  setMap: (map: google.maps.Map | null) => void;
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

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function createMarkerFallback(label: string, accent: string) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.96"/>
          <stop offset="100%" stop-color="#f3d5b2" stop-opacity="1"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" rx="80" fill="url(#g)"/>
      <circle cx="80" cy="80" r="64" fill="rgba(255,250,244,0.18)"/>
      <text x="80" y="66" text-anchor="middle" fill="#fffaf4" font-family="Arial, sans-serif" font-size="20" font-weight="700">Andes</text>
      <text x="80" y="94" text-anchor="middle" fill="#fffaf4" font-family="Arial, sans-serif" font-size="18">${escapeHtml(label)}</text>
    </svg>
  `)}`;
}

function createHtmlMarkerClass() {
  class HtmlMarker extends google.maps.OverlayView {
    private position: google.maps.LatLngLiteral;
    private html: string;
    private zIndex: number;
    private element: HTMLDivElement | null = null;
    private clickHandler?: () => void;

    constructor(
      position: google.maps.LatLngLiteral,
      map: google.maps.Map,
      html: string,
      zIndex: number,
      clickHandler?: () => void
    ) {
      super();
      this.position = position;
      this.html = html;
      this.zIndex = zIndex;
      this.clickHandler = clickHandler;
      this.setMap(map);
    }

    onAdd() {
      const element = document.createElement("div");
      element.className = "map-html-overlay";
      element.style.position = "absolute";
      element.style.transform = "translate(-50%, -50%)";
      element.style.zIndex = String(this.zIndex);
      element.innerHTML = this.html;

      if (this.clickHandler) {
        element.addEventListener("click", this.clickHandler);
      }

      this.element = element;
      this.getPanes()?.overlayMouseTarget.appendChild(element);
    }

    draw() {
      if (!this.element) {
        return;
      }

      const projection = this.getProjection();
      if (!projection) {
        return;
      }

      const point = projection.fromLatLngToDivPixel(new google.maps.LatLng(this.position));
      if (!point) {
        return;
      }

      this.element.style.left = `${point.x}px`;
      this.element.style.top = `${point.y}px`;
      this.element.style.zIndex = String(this.zIndex);
    }

    onRemove() {
      if (this.element && this.clickHandler) {
        this.element.removeEventListener("click", this.clickHandler);
      }

      this.element?.remove();
      this.element = null;
    }

    setPosition(position: google.maps.LatLngLiteral) {
      this.position = position;
      this.draw();
    }

    setHtml(html: string) {
      this.html = html;

      if (this.element) {
        this.element.innerHTML = html;
      }
    }

    setZIndex(zIndex: number) {
      this.zIndex = zIndex;

      if (this.element) {
        this.element.style.zIndex = String(zIndex);
      }
    }

    update(position: google.maps.LatLngLiteral, html: string, zIndex: number) {
      this.setPosition(position);
      this.setHtml(html);
      this.setZIndex(zIndex);
    }
  }

  return HtmlMarker;
}

function buildHotelMarkerHtml(
  hotel: Hotel,
  options: { isActive: boolean; isSelected: boolean; orderIndex: number }
) {
  const fallbackImage = createMarkerFallback(hotel.city, hotel.accent);
  const stateClass = options.isActive
    ? "is-active"
    : options.isSelected
      ? "is-selected"
      : "is-available";

  return `
    <div class="hotel-rich-marker ${stateClass}">
      ${options.isSelected ? `<span class="hotel-rich-marker-order">${options.orderIndex + 1}</span>` : ""}
      <div class="hotel-rich-marker-thumb">
        <img
          alt="${escapeHtml(hotel.city)}"
          src="${escapeHtml(hotel.image)}"
          onerror="this.onerror=null;this.src='${fallbackImage}'"
        />
      </div>
      <div class="hotel-rich-marker-label">
        ${options.isSelected ? `<strong>${options.orderIndex + 1}</strong>` : ""}
        <span>${escapeHtml(hotel.city)}</span>
      </div>
    </div>
  `;
}

function buildTourMarkerHtml(tour: Hotel["tours"][number], hotel: Hotel, isActive: boolean) {
  const fallbackImage = createMarkerFallback(tour.name.split(" ")[0] ?? hotel.city, hotel.accent);

  return `
    <div class="tour-rich-marker ${isActive ? "is-active" : ""}">
      <div class="tour-rich-marker-thumb">
        <img
          alt="${escapeHtml(tour.name)}"
          src="${escapeHtml(tour.image)}"
          onerror="this.onerror=null;this.src='${fallbackImage}'"
        />
      </div>
      <div class="tour-rich-marker-label">${escapeHtml(tour.name)}</div>
    </div>
  `;
}

export function MapCanvas({
  hotels,
  selectedHotelIds,
  activeHotelId,
  activeHotel,
  activeTourId,
  previewImages,
  transportMode,
  routeLegs,
  routePath,
  onHotelSelect,
  onTourPreview
}: MapCanvasProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const hotelMarkersRef = useRef<Map<string, HtmlMarkerHandle>>(new Map());
  const tourMarkersRef = useRef<HtmlMarkerHandle[]>([]);
  const chipMarkersRef = useRef<google.maps.Marker[]>([]);
  const routeMainRef = useRef<google.maps.Polyline | null>(null);
  const routeGlowRef = useRef<google.maps.Polyline | null>(null);
  const animationRef = useRef<number | null>(null);
  const hasFittedRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const selectedHotels = useMemo(
    () => hotels.filter((hotel) => selectedHotelIds.includes(hotel.id)),
    [hotels, selectedHotelIds]
  );
  const googleMapsUrl = activeHotel
    ? `https://www.google.com/maps/search/?api=1&query=${activeHotel.lat},${activeHotel.lng}`
    : "#";
  const previewGallery = useMemo(
    () => previewImages.filter((image, index, all) => all.indexOf(image) === index).slice(0, 3),
    [previewImages]
  );

  useEffect(() => {
    setSelectedPreviewImage(previewGallery[0] ?? null);
  }, [activeHotel?.id, previewGallery]);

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
            { elementType: "geometry", stylers: [{ saturation: -24 }, { lightness: 9 }] },
            { elementType: "labels.text.fill", stylers: [{ saturation: -56 }, { lightness: 16 }] },
            { elementType: "labels.text.stroke", stylers: [{ visibility: "off" }] },
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
            { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
            { featureType: "administrative", elementType: "labels.text", stylers: [{ lightness: 18 }] }
          ]
        });

        const bounds = new google.maps.LatLngBounds();
        hotels.forEach((hotel) => bounds.extend({ lat: hotel.lat, lng: hotel.lng }));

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

    const HtmlMarker = createHtmlMarkerClass();
    const markerMap = hotelMarkersRef.current;
    const selectedSet = new Set(selectedHotelIds);

    hotels.forEach((hotel) => {
      const isActive = activeHotelId === hotel.id;
      const isSelected = selectedSet.has(hotel.id);
      const orderIndex = selectedHotelIds.indexOf(hotel.id);
      const html = buildHotelMarkerHtml(hotel, { isActive, isSelected, orderIndex });
      const zIndex = isActive ? 460 : isSelected ? 360 : 220;
      const position = { lat: hotel.lat, lng: hotel.lng };
      const existing = markerMap.get(hotel.id);

      if (existing) {
        existing.setPosition(position);
        existing.setHtml(html);
        existing.setZIndex(zIndex);
      } else {
        const marker = new HtmlMarker(position, mapRef.current!, html, zIndex, () =>
          onHotelSelect(hotel.id)
        ) as unknown as HtmlMarkerHandle;
        markerMap.set(hotel.id, marker);
      }
    });

    markerMap.forEach((marker, hotelId) => {
      if (!hotels.some((hotel) => hotel.id === hotelId)) {
        marker.setMap(null);
        markerMap.delete(hotelId);
      }
    });
  }, [activeHotelId, hotels, mapReady, onHotelSelect, selectedHotelIds]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !activeHotel || !window.google?.maps) {
      tourMarkersRef.current.forEach((marker) => marker.setMap(null));
      tourMarkersRef.current = [];
      return;
    }

    tourMarkersRef.current.forEach((marker) => marker.setMap(null));
    tourMarkersRef.current = [];

    const HtmlMarker = createHtmlMarkerClass();
    const offsets = [
      { lat: 0.2, lng: -0.22 },
      { lat: -0.14, lng: 0.24 },
      { lat: 0.08, lng: 0.32 }
    ];

    activeHotel.tours.slice(0, 3).forEach((tour, index) => {
      const offset = offsets[index] ?? offsets[offsets.length - 1];
      const position = {
        lat: activeHotel.lat + offset.lat,
        lng: activeHotel.lng + offset.lng
      };
      const html = buildTourMarkerHtml(tour, activeHotel, activeTourId === tour.id);
      const marker = new HtmlMarker(position, mapRef.current!, html, activeTourId === tour.id ? 520 : 300, () =>
        onTourPreview(activeHotel.id, tour.id)
      ) as unknown as HtmlMarkerHandle;
      tourMarkersRef.current.push(marker);
    });
  }, [activeHotel, activeTourId, mapReady, onTourPreview]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.google?.maps || hasFittedRef.current) {
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    hotels.forEach((hotel) => bounds.extend({ lat: hotel.lat, lng: hotel.lng }));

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
      strokeOpacity: 0.24,
      strokeWeight: transportMode === "vuelo" ? 8 : 10,
      geodesic: transportMode === "vuelo"
    });

    routeMainRef.current = new google.maps.Polyline({
      map: mapRef.current,
      path,
      strokeColor: transportMode === "vuelo" ? "#4e7a92" : "#b9742f",
      strokeOpacity: transportMode === "vuelo" ? 0.92 : 0.84,
      strokeWeight: transportMode === "vuelo" ? 4 : 5,
      geodesic: transportMode === "vuelo",
      icons: [
        {
          icon: {
            path: transportMode === "vuelo" ? "M -1,0 1,0" : "M 0,-1 0,1",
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
          <div className="map-preview-gallery">
            <div className="map-preview-featured">
              <MediaImage
                alt={`${activeHotel.city} featured`}
                className="map-preview-featured-image"
                fallbackIcon="View"
                fallbackLabel={activeHotel.city}
                height={180}
                src={selectedPreviewImage ?? previewGallery[0] ?? activeHotel.image}
                width={280}
              />
            </div>
            <div className="map-preview-carousel">
              {previewGallery.map((image, index) => (
                <button
                  key={`${activeHotel.id}-${index}`}
                  className={`map-preview-slide ${
                    (selectedPreviewImage ?? previewGallery[0]) === image ? "is-active" : ""
                  }`}
                  onClick={() => setSelectedPreviewImage(image)}
                  type="button"
                >
                  <MediaImage
                    alt={`${activeHotel.city} preview ${index + 1}`}
                    className="map-preview-image"
                    fallbackIcon="Stay"
                    fallbackLabel={activeHotel.city}
                    height={80}
                    src={image}
                    width={96}
                  />
                </button>
              ))}
            </div>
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

      <div className={`map-canvas ${!apiKey ? "is-hidden" : ""}`} ref={mapElementRef} />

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
