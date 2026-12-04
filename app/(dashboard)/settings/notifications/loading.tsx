import SettingsShell from "@/components/settings/SettingsShell";
import { AgentRowsSkeleton } from "@/components/skeletons/AgentsSkeleton";

export default function Loading() {
  return (
    <SettingsShell>
      <section className="tf-card" style={{ borderRadius: "var(--radius-xl)", overflow: "hidden" }}>
        <AgentRowsSkeleton variant="notifications" />
      </section>
    </SettingsShell>
  );
}
