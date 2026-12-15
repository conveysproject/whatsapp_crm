import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { sentryPlugin } from "./plugins/sentry.js";
import errorHandlerPlugin from "./plugins/error-handler.js";
import prismaPlugin from "./plugins/prisma.js";
import swaggerPlugin from "./plugins/swagger.js";
import authPlugin from "./plugins/auth.js";
import impersonationGuardPlugin from "./lib/impersonation-guard.js";
import { routes } from "./routes/index.js";

import multipart from "@fastify/multipart";
import socketioPlugin from "./plugins/socketio.js";
import { rateLimitPlugin } from "./plugins/rate-limit.js";
import "./workers/inbound-message.worker.js";
import { scheduleCampaignRetrySweepCron } from "./workers/campaign.worker.js";
import "./workers/flow.worker.js";
import "./workers/contact-import.worker.js";
import "./workers/conversation-summary.worker.js";
import "./workers/no-reply.worker.js";
import "./workers/resume-flow.worker.js";
import "./workers/delayed-response.worker.js";
import { startMessageCleanupWorker, scheduleMessageCleanupCron, scheduleApiUsageCleanupCron } from "./workers/message-cleanup.js";
import { startTrustScoreWorker, scheduleTrustScoreCron } from "./workers/trust-score.js";
import { startClosureDeadlineWorker, scheduleClosureDeadlineCron } from "./workers/closure-deadline.worker.js";
import { startRegisterPhoneWorker, scheduleRegisterPhoneSweepCron } from "./workers/register-phone.worker.js";
import { startBillingGraceWorker, scheduleBillingGraceCron } from "./workers/billing-grace.worker.js";
import { startBillingMeteringWorker, scheduleBillingMeteringCron } from "./workers/billing-metering.worker.js";
import { isBillingV2Enabled } from "./lib/billing/flags.js";
import { startPublicApiSendWorker } from "./workers/public-api-send.worker.js";
import { startPublicApiCallbackWorker } from "./workers/public-api-callbacks.worker.js";
import { startApiUsageFlusher, flushApiUsage, drainUsageOnShutdown } from "./lib/public-api/usage.js";
import { prisma } from "./lib/prisma.js";
console.log("[startup] all workers ready");

if (process.env["NODE_ENV"] === "production" && process.env["IS_DEMO_MODE"] === "true") {
  console.error("[startup] FATAL: IS_DEMO_MODE=true must never be set in production");
  process.exit(1);
}

const PORT = Number(process.env["API_PORT"] ?? 4000);
const HOST = process.env["API_HOST"] ?? "0.0.0.0";

const server = Fastify({
  logger: {
    level: process.env["NODE_ENV"] === "production" ? "info" : "debug",
    transport:
      process.env["NODE_ENV"] !== "production"
        ? { target: "pino-pretty" }
        : undefined,
  },
});

async function start() {
  await server.register(sentryPlugin);
  await server.register(errorHandlerPlugin); // global generic 5xx body; must precede routes
  await server.register(helmet);
  const corsOrigins = (process.env["CORS_ORIGIN"] ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim());
  await server.register(cors, {
    origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
  });
  await server.register(prismaPlugin);
  await server.register(multipart, { limits: { fileSize: 50 * 1024 * 1024 } });
  await server.register(swaggerPlugin);
  await server.register(authPlugin);
  await server.register(impersonationGuardPlugin); // must follow auth: reads request.auth.impersonation
  await server.register(rateLimitPlugin);
  await server.register(socketioPlugin);
  await server.register(routes);

  await server.listen({ port: PORT, host: HOST });
  server.log.info(`API running on http://${HOST}:${PORT}`);
  startMessageCleanupWorker();
  scheduleMessageCleanupCron().catch((err) => server.log.warn({ err }, "Message cleanup cron schedule failed"));
  startTrustScoreWorker();
  scheduleTrustScoreCron().catch((err) => server.log.warn({ err }, "Trust score cron schedule failed"));
  startClosureDeadlineWorker();
  scheduleClosureDeadlineCron().catch((err) => server.log.warn({ err }, "Closure deadline cron schedule failed"));
  // Auto-register WhatsApp numbers: off unless explicitly enabled (see docs/prd-auto-register-phone.md).
  if (process.env["AUTO_REGISTER_PHONE_ENABLED"] === "true") {
    startRegisterPhoneWorker();
    scheduleRegisterPhoneSweepCron().catch((err) => server.log.warn({ err }, "Register-phone sweep schedule failed"));
  }
  // Billing grace expiry: only when BILLING_V2_ENABLED=true (see docs/prd-billing-phase1.md).
  if (isBillingV2Enabled()) {
    startBillingGraceWorker();
    scheduleBillingGraceCron().catch((err) => server.log.warn({ err }, "Billing grace cron schedule failed"));
  }
  // Billing metering (shadow mode, counts only, never charges): always on (see docs/prd-billing-phase2a.md).
  startBillingMeteringWorker();
  scheduleBillingMeteringCron().catch((err) => server.log.warn({ err }, "Billing metering cron schedule failed"));
  scheduleCampaignRetrySweepCron().catch((err) => server.log.warn({ err }, "Campaign 131049 retry sweep schedule failed"));
  if (process.env["PUBLIC_API_ENABLED"] === "true") {
    const publicApiWorkers = [startPublicApiSendWorker(), startPublicApiCallbackWorker()];
    // Usage metering: buffered in memory, flushed in batches (single-flight); the raw-log retention purge runs hourly.
    startApiUsageFlusher(prisma, server.log);
    scheduleApiUsageCleanupCron().catch((err) => server.log.warn({ err }, "API usage cleanup cron schedule failed"));
    // Let in-flight public-API sends finish on a deploy instead of dying mid-send (a stalled send is reported
    // failed, never re-run). Capped at 10 s; only registered when the public API is on.
    process.once("SIGTERM", () => {
      // Usage flush starts immediately AND runs again after the workers close (single-flight); the whole drain is capped at 10 s.
      void drainUsageOnShutdown(
        () => Promise.allSettled(publicApiWorkers.map((w) => w.close())),
        () => flushApiUsage(prisma, server.log),
        10_000
      ).finally(() => process.exit(0));
    });
  }
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
