import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { CHAT_WIDGET_DEFAULTS } from "@WBMSG/shared";
import { isAllowedAssetUrl, resolveBrand } from "../lib/brand.js";
import {
  WIDGET_TOKEN_RE,
  generateWidgetToken,
  toChatWidgetConfig,
  toPublicChatWidgetConfig,
  validateChatWidgetInput,
} from "../lib/chat-widget.js";
import { canAccess } from "../lib/permissions.js";
import { normalizeFullPhone } from "../lib/phone-normalize.js";
import { clientIp } from "../lib/public-api/client-ip.js";
import { deleteFromR2, R2_PUBLIC_URL, uploadToR2 } from "../lib/r2.js";
import { detectImageType } from "./brand.js";

const MAX_WIDGET_IMAGE_BYTES = 1024 * 1024;

const publicNotFound = (reply: FastifyReply) =>
  reply.status(404).send({ error: { code: "NOT_FOUND", message: "Not found" } });

async function findConnectedPhone(
  prisma: Parameters<FastifyPluginAsync>[0]["prisma"],
  organizationId: string
): Promise<string | null> {
  const [setting, org] = await Promise.all([
    prisma.vendorSetting.findUnique({
      where: { organizationId_key: { organizationId, key: "current_phone_number_number" } },
      select: { value: true },
    }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { phone: true },
    }),
  ]);
  const raw = setting?.value?.trim() || org?.phone?.trim() || "";
  if (!raw) return null;
  return normalizeFullPhone(raw) ?? raw.replace(/\D/g, "") ?? null;
}

async function removeOldWidgetAsset(organizationId: string, oldUrl: string | null): Promise<void> {
  const base = `${R2_PUBLIC_URL}/chat-widget/${organizationId}/`;
  if (!oldUrl || !R2_PUBLIC_URL || !oldUrl.startsWith(base) || oldUrl.includes("..")) return;
  await deleteFromR2(oldUrl.slice(R2_PUBLIC_URL.length + 1)).catch(() => undefined);
}

export const chatWidgetRouter: FastifyPluginAsync = async (fastify) => {
  async function widgetGuard(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply | undefined> {
    const { role, permissions } = request.auth;
    if (role === "whatsappAdmin" || !canAccess(role, permissions, "settings_access")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "settings_access permission required" } });
    }
    return undefined;
  }

  fastify.get(
    "/chat-widget",
    { preHandler: widgetGuard },
    async (request, reply) => {
      const { organizationId } = request.auth;
      const [row, connectedPhone] = await Promise.all([
        fastify.prisma.chatWidget.findUnique({ where: { organizationId } }),
        findConnectedPhone(fastify.prisma, organizationId),
      ]);
      return reply.send({ data: toChatWidgetConfig(row, connectedPhone) });
    }
  );

  fastify.put(
    "/chat-widget",
    { preHandler: widgetGuard },
    async (request, reply) => {
      const { organizationId } = request.auth;
      const parsed = validateChatWidgetInput(request.body);
      if (!parsed.ok) {
        return reply.status(400).send({
          error: { code: "VALIDATION_FAILED", field: parsed.field, message: parsed.message },
        });
      }
      const existing = await fastify.prisma.chatWidget.findUnique({
        where: { organizationId },
        select: { id: true, customImageUrl: true },
      });
      if (parsed.value.imagePreset === "custom" && !existing?.customImageUrl) {
        return reply.status(400).send({
          error: { code: "VALIDATION_FAILED", field: "imagePreset", message: "Upload an image before selecting custom image" },
        });
      }

      const row = await fastify.prisma.chatWidget.upsert({
        where: { organizationId },
        create: {
          organizationId,
          token: generateWidgetToken(),
          ...parsed.value,
        },
        update: parsed.value,
      });

      const connectedPhone = await findConnectedPhone(fastify.prisma, organizationId);
      return reply.send({ data: toChatWidgetConfig(row, connectedPhone) });
    }
  );

  fastify.post(
    "/chat-widget/regenerate-token",
    { preHandler: widgetGuard },
    async (request, reply) => {
      const { organizationId } = request.auth;
      const existing = await fastify.prisma.chatWidget.findUnique({
        where: { organizationId },
        select: { id: true },
      });
      if (!existing) {
        return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Save your widget settings first" } });
      }
      const row = await fastify.prisma.chatWidget.update({
        where: { organizationId },
        data: { token: generateWidgetToken() },
      });
      const connectedPhone = await findConnectedPhone(fastify.prisma, organizationId);
      return reply.send({ data: toChatWidgetConfig(row, connectedPhone) });
    }
  );

  fastify.post(
    "/chat-widget/image",
    {
      config: {
        rateLimit: {
          hook: "preHandler",
          max: 20,
          timeWindow: "1 hour",
          keyGenerator: (req) =>
            `chat-widget-upload:${req.auth?.organizationId ?? clientIp(req.ip, req.headers["x-forwarded-for"], req.headers["x-real-ip"])}`,
        },
      },
      preHandler: widgetGuard,
    },
    async (request, reply) => {
      const { organizationId } = request.auth;
      const publicBase = process.env["R2_PUBLIC_URL"] ?? "";
      if (!publicBase.startsWith("https://")) {
        return reply.status(503).send({
          error: { code: "UPLOADS_UNAVAILABLE", message: "Image uploads are not configured right now" },
        });
      }
      if (!request.isMultipart()) {
        return reply.status(400).send({ error: { code: "NO_FILE", message: "No file uploaded" } });
      }
      const part = await request.file({
        throwFileSizeLimit: false,
        limits: { fileSize: MAX_WIDGET_IMAGE_BYTES + 1, files: 1 },
      });
      if (!part) return reply.status(400).send({ error: { code: "NO_FILE", message: "No file uploaded" } });

      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of part.file) {
        size += (chunk as Buffer).length;
        if (size > MAX_WIDGET_IMAGE_BYTES) {
          part.file.destroy();
          reply.header("Connection", "close");
          return reply.status(413).send({ error: { code: "FILE_TOO_LARGE", message: "Image must be 1 MB or smaller" } });
        }
        chunks.push(chunk as Buffer);
      }
      const file = Buffer.concat(chunks);
      const mime = detectImageType(file, false);
      if (!mime) {
        return reply.status(415).send({
          error: { code: "UNSUPPORTED_TYPE", message: "Use a PNG, JPEG or WebP image" },
        });
      }

      const { key, url } = await uploadToR2(file, organizationId, mime, `chat-widget/${organizationId}`);
      if (!isAllowedAssetUrl(url)) {
        await deleteFromR2(key).catch(() => undefined);
        return reply.status(500).send({ error: { code: "UPLOAD_FAILED", message: "Upload failed" } });
      }

      const existing = await fastify.prisma.chatWidget.findUnique({
        where: { organizationId },
        select: { customImageUrl: true },
      });
      const connectedPhone = await findConnectedPhone(fastify.prisma, organizationId);

      let row;
      try {
        row = await fastify.prisma.chatWidget.upsert({
          where: { organizationId },
          create: {
            organizationId,
            token: generateWidgetToken(),
            ...CHAT_WIDGET_DEFAULTS,
            phoneNumber: connectedPhone ?? "",
            imagePreset: "custom",
            customImageUrl: url,
          },
          update: {
            imagePreset: "custom",
            customImageUrl: url,
          },
        });
      } catch (err) {
        await deleteFromR2(key).catch(() => undefined);
        throw err;
      }

      await removeOldWidgetAsset(organizationId, existing?.customImageUrl ?? null);
      return reply.send({ data: toChatWidgetConfig(row, connectedPhone) });
    }
  );

  fastify.delete(
    "/chat-widget/image",
    { preHandler: widgetGuard },
    async (request, reply) => {
      const { organizationId } = request.auth;
      const existing = await fastify.prisma.chatWidget.findUnique({
        where: { organizationId },
        select: { id: true, customImageUrl: true, imagePreset: true },
      });
      const connectedPhone = await findConnectedPhone(fastify.prisma, organizationId);
      if (!existing) {
        return reply.send({ data: toChatWidgetConfig(null, connectedPhone) });
      }
      const row = await fastify.prisma.chatWidget.update({
        where: { organizationId },
        data: {
          customImageUrl: null,
          imagePreset: existing.imagePreset === "custom" ? "none" : existing.imagePreset,
        },
      });
      await removeOldWidgetAsset(organizationId, existing.customImageUrl);
      return reply.send({ data: toChatWidgetConfig(row, connectedPhone) });
    }
  );

  // Public runtime endpoint consumed by widget.js / web proxy.
  fastify.get<{ Params: { token: string } }>(
    "/public/chat-widget/:token",
    {
      config: {
        public: true,
        rateLimit: {
          hook: "preHandler",
          max: 120,
          timeWindow: "1 minute",
          keyGenerator: (req: FastifyRequest) =>
            `public-chat-widget:${clientIp(req.ip, req.headers["x-forwarded-for"], req.headers["x-real-ip"])}`,
        },
      },
      schema: {
        params: {
          type: "object",
          properties: { token: { type: "string", maxLength: 64 } },
          required: ["token"],
        },
      },
    },
    async (request, reply) => {
      const { token } = request.params;
      if (!WIDGET_TOKEN_RE.test(token)) return publicNotFound(reply);

      const row = await fastify.prisma.chatWidget.findUnique({ where: { token } });
      if (!row || !row.isActive || !row.phoneNumber.trim()) {
        return publicNotFound(reply);
      }

      const brand = await resolveBrand(fastify.prisma, row.organizationId);
      const poweredBy = row.hidePoweredBy || brand.hidePoweredBy ? null : brand.name;
      const customUrl =
        row.imagePreset === "custom" && row.customImageUrl && isAllowedAssetUrl(row.customImageUrl)
          ? row.customImageUrl
          : null;

      reply.header("Cache-Control", "public, max-age=60");
      return reply.send({ data: toPublicChatWidgetConfig(row, poweredBy, customUrl) });
    }
  );
};
