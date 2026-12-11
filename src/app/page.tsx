import { loadTrack } from "@/lib/content/loader";
import { DashboardClient } from "@/components/DashboardClient";

export default async function HomePage() {
  const [pythonTrack, sqlTrack] = await Promise.all([
    loadTrack("python"),
    loadTrack("sql"),
  ]);

  return <DashboardClient pythonTrack={pythonTrack} sqlTrack={sqlTrack} />;
}
