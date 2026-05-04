import { Hotel, Tour } from "@/lib/travel-data";

export interface RouteLeg {
  fromHotelId: string;
  toHotelId: string;
  durationHours: number;
  durationText: string;
}

export const HOURS_PER_DAY = 8;

export function getHotelById(hotels: Hotel[], hotelId: string) {
  return hotels.find((hotel) => hotel.id === hotelId);
}

export function getToursByIds(hotel: Hotel, tourIds: string[]) {
  const selectedIds = new Set(tourIds);
  return hotel.tours.filter((tour) => selectedIds.has(tour.id));
}

export function getTotalTourHours(tours: Tour[]) {
  return tours.reduce((sum, tour) => sum + tour.durationHours, 0);
}

export function getHotelDays(totalHours: number) {
  if (totalHours === 0) {
    return 0;
  }

  return Math.ceil(totalHours / HOURS_PER_DAY);
}

export function formatDays(days: number) {
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function formatHours(hours: number) {
  return `${hours.toFixed(hours % 1 === 0 ? 0 : 1)}h`;
}

export function getTravelDays(totalTravelHours: number) {
  return Number((totalTravelHours / HOURS_PER_DAY).toFixed(1));
}

export function getTripDays(totalHotelDays: number, totalTravelHours: number) {
  return Number((totalHotelDays + totalTravelHours / HOURS_PER_DAY).toFixed(1));
}

export function haversineHours(from: Hotel, to: Hotel) {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const originLat = toRadians(from.lat);
  const destinationLat = toRadians(to.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(originLat) *
      Math.cos(destinationLat) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const distanceKm = 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
  const averageRoadFactor = 1.28;
  const averageSpeedKmH = 62;

  return (distanceKm * averageRoadFactor) / averageSpeedKmH;
}

export function buildFallbackLegs(hotels: Hotel[], hotelIds: string[]) {
  return hotelIds.slice(0, -1).reduce<RouteLeg[]>((legs, hotelId, index) => {
    const fromHotel = getHotelById(hotels, hotelId);
    const toHotel = getHotelById(hotels, hotelIds[index + 1]);

    if (!fromHotel || !toHotel) {
      return legs;
    }

    const durationHours = Number(haversineHours(fromHotel, toHotel).toFixed(1));

    legs.push({
      fromHotelId: fromHotel.id,
      toHotelId: toHotel.id,
      durationHours,
      durationText: `${durationHours.toFixed(1)}h`
    });

    return legs;
  }, []);
}

export function getTotalTravelHours(legs: RouteLeg[]) {
  return legs.reduce((sum, leg) => sum + leg.durationHours, 0);
}

export function getUtilizationLevel(totalHours: number) {
  if (totalHours >= 18) {
    return "high";
  }

  if (totalHours >= 8) {
    return "medium";
  }

  return "low";
}

export function getPacingSuggestion(totalHours: number, totalDays: number) {
  if (totalHours === 0 || totalDays === 0) {
    return null;
  }

  const dailyAverage = totalHours / totalDays;

  if (dailyAverage > 9 || totalHours >= 18) {
    return "This day is overloaded, consider splitting into 2 days.";
  }

  if (dailyAverage > 7.5 && totalHours >= 12) {
    return "This hotel stay is packed. An extra day would make the pace smoother.";
  }

  return null;
}

export function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) {
    return [items];
  }

  return items.flatMap((item, index) => {
    const remaining = [...items.slice(0, index), ...items.slice(index + 1)];
    return permutations(remaining).map((rest) => [item, ...rest]);
  });
}
