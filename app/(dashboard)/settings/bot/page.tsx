import SettingsShell from "@/components/settings/SettingsShell";
import BotGreetingSettings from "@/components/settings/BotGreetingSettings";
import CurrencySettings from "@/components/settings/CurrencySettings";
import PartnerContactsSettings from "@/components/settings/PartnerContactsSettings";

export default function BotSettingsPage() {
  return (
    <SettingsShell>
      <BotGreetingSettings />
      <PartnerContactsSettings />
      <CurrencySettings />
    </SettingsShell>
  );
}
