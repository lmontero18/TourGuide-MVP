"use client";

import { useLocale, useTranslations } from "next-intl";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import { formatMoney } from "@/components/leads/leadMeta";
import { Table, Tr } from "@/components/ui/tourfy";
import type { ChannelStat } from "@/lib/metrics/channels";

// "De donde llegan tus clientes": WhatsApp contra la pagina web.
export default function ChannelTable({ channels }: { channels: ChannelStat[] }) {
  const t = useTranslations("dashboard.metrics.business.channels");
  const tChannel = useTranslations("dashboard.inbox.channels");
  const locale = useLocale();
  return (
    <Table>
      <thead>
        <tr>
          <th scope="col">{t("channel")}</th>
          <th scope="col" className="tf-r">{t("leads")}</th>
          <th scope="col" className="tf-r">{t("sales")}</th>
          <th scope="col" className="tf-r">{t("conversion")}</th>
          <th scope="col" className="tf-r">{t("sold")}</th>
        </tr>
      </thead>
      <tbody>
        {channels.map((c) => {
          const sold = Object.entries(c.amount).filter(([, v]) => v > 0);
          return (
            <Tr key={c.channel}>
              <td>
                <span className="tf-row">
                  <ChannelIcon channel={c.channel} />
                  {tChannel(c.channel)}
                </span>
              </td>
              <td className="tf-r tf-num">{c.leads}</td>
              <td className="tf-r tf-num">{c.sales}</td>
              <td className="tf-r tf-num">{c.leads ? `${Math.round((c.sales / c.leads) * 100)}%` : "—"}</td>
              <td className="tf-r tf-num">{sold.length ? sold.map(([cur, v]) => formatMoney(v, cur, locale)).join(" · ") : "—"}</td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}
