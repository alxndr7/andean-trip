import { AndeanExperienceSection } from "@/components/andean-experience-section";

export default function Home() {
  return <AndeanExperienceSection mapboxToken={process.env.VITE_MAPBOX_TOKEN ?? ""} />;
}
