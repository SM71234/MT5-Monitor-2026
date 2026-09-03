import { createFileRoute } from "@tanstack/react-router";
import { listAlerts } from "@/server/notification-store";
import { sendTelegramTestMessage, telegramConfigured } from "@/server/telegram";
import { jsonOk } from "@/server/errors";
import { withAuth } from "@/server/http";

export const Route = createFileRoute("/api/notifications")({ server: { handlers: {
  GET: ({ request }) => withAuth(request, async (user) => {
    return jsonOk({ alerts: listAlerts(user.id), telegramConfigured: telegramConfigured() });
  }),
  POST: ({ request }) => withAuth(request, async (_user) => {
    if (!telegramConfigured()) {
      return jsonOk({ ok: false, error: "Telegram bot token or chat ID is not configured." }, 400);
    }
    const res = await sendTelegramTestMessage();
    return jsonOk(res, res.ok ? 200 : 502);
  }),
} } });
