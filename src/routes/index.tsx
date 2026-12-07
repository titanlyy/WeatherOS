import { createFileRoute } from "@tanstack/react-router";
import { CommandCenter } from "@/components/command-center";
import { getBriefing } from "@/lib/weather.functions";

export const Route = createFileRoute("/")({
  // The briefing is answered from the in-memory or on-disk snapshot, so this
  // costs a disk read, not a network round trip, and the first HTML paint
  // already carries readings instead of the empty "acquiring" shell.
  loader: async () => ({ briefing: await getBriefing() }),
  component: Home,
});

function Home() {
  const { briefing } = Route.useLoaderData();
  return <CommandCenter initialBriefing={briefing} />;
}
