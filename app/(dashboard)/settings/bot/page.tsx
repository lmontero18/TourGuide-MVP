import SettingsShell from "@/components/settings/SettingsShell";
import BotGreetingSettings from "@/components/settings/BotGreetingSettings";
import CurrencySettings from "@/components/settings/CurrencySettings";

export default function BotSettingsPage() {
  return (
    <SettingsShell>
      <BotGreetingSettings />
      <CurrencySettings />
    </SettingsShell>
  );
}
