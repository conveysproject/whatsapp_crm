import type { FastifyPluginAsync } from "fastify";
import type { TemplateCategory, TemplateStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { submitTemplateToMeta, deleteTemplateOnMeta, MetaTemplateError } from "../lib/meta-templates.js";
import { sendTemplateMessage, sendMarketingTemplateMessage, getMetaTemplateAnalytics, uploadMediaHandle } from "../lib/whatsapp.js";
import { buildTemplateComponents, contactBodyVars, extractTemplateFields } from "../lib/template-components.js";
import type { TemplateId, ContactId } from "@WBMSG/shared";
import { canAccess, canAccessSub } from "../lib/permissions.js";
import { parseRange, getTemplateAnalytics, getTemplateListStats } from "../lib/template-analytics.js";
import { TEMPLATE_LINK_RELEASED_AT } from "../lib/template-link-release.js";
import { fromMetaTemplateStatus } from "../lib/template-status.js";

interface TemplateBody {
  name: string;
  category: TemplateCategory;
  language: string;
  components: object[];
}

interface SendToContactBody {
  contactId: ContactId;
  variables: string[];
  mediaUrl?: string;
  cardMediaUrls?: string[];
}

export const templatesRouter: FastifyPluginAsync = async (fastify) => {
  // Section gate (Phase 2 / D15): every templates route requires templates_access.
  // admin/superAdmin bypass via canAccess; writes still check their sub-permissions.
  fastify.addHook("preHandler", async (request, reply) => {
    const { role, permissions } = request.auth;
    if (!canAccess(role, permissions, "templates_access")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "templates_access permission required" } });
    }
  });

  fastify.get("/templates", async (request, reply) => {
    const { organizationId } = request.auth;
    const templates = await fastify.prisma.template.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    });
    return reply.send({ data: templates });
  });

  fastify.get<{ Querystring: { range?: string } }>("/templates/stats", async (request, reply) => {
    const { organizationId } = request.auth;
    const range = parseRange(request.query.range);
    if (!range) {
      return reply.status(400).send({ error: { code: "INVALID_RANGE", message: "range must be one of 7d, 30d, 90d, all" } });
    }
    try {
      const data = await getTemplateListStats(fastify.prisma, { organizationId, range });
      return reply.send({ data, range });
    } catch (err) {
      request.log.error({ err }, "template list stats failed");
      return reply.status(500).send({ error: { code: "INTERNAL_ERROR", message: "Could not load template statistics" } });
    }
  });

  fastify.get<{ Params: { id: TemplateId } }>("/templates/:id", async (request, reply) => {
    const { organizationId } = request.auth;
    const template = await fastify.prisma.template.findFirst({
      where: { id: request.params.id, organizationId },
    });
    if (!template) {
      return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
    }
    return reply.send({ data: template });
  });

  fastify.post<{ Body: TemplateBody }>("/templates", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    // GAP-S04: templates_access + templates_create sub-permission required to create templates
    if (!canAccessSub(role, permissions, "templates_access", "templates_create")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "templates_create permission required" } });
    }
    const template = await fastify.prisma.template.create({
      data: {
        organizationId,
        name: request.body.name,
        category: request.body.category.toLowerCase() as TemplateCategory,
        language: request.body.language,
        components: request.body.components,
        status: "draft" as TemplateStatus,
      },
    });
    return reply.status(201).send({ data: template });
  });

  fastify.post<{ Params: { id: TemplateId }; Body: { exampleImageUrl?: string } }>("/templates/:id/submit", async (request, reply) => {
    const { organizationId } = request.auth;
    const template = await fastify.prisma.template.findFirst({
      where: { id: request.params.id, organizationId },
    });
    if (!template) {
      return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
    }

    const org = await fastify.prisma.organization.findFirst({ where: { id: organizationId } });
    if (!org?.whatsappBusinessAccountId) {
      return reply.status(400).send({ error: { code: "NO_WABA", message: "Organization has no WhatsApp Business Account configured" } });
    }

    const vsRows = await fastify.prisma.vendorSetting.findMany({
      where: { organizationId, key: { in: ["whatsapp_access_token", "facebook_app_id"] } },
    });
    const vsMap = Object.fromEntries(vsRows.map((r) => [r.key, r.value]));
    const accessToken = vsMap["whatsapp_access_token"] ?? process.env["WA_ACCESS_TOKEN"] ?? "";
    if (!accessToken) {
      return reply.status(400).send({ error: { code: "NO_TOKEN", message: "No WhatsApp access token configured for this organization" } });
    }

    // For IMAGE/VIDEO/DOCUMENT headers: if header_handle contains a URL (not a real handle),
    // upload it to Meta and replace with the actual handle. Also accepts exampleImageUrl in body.
    type ComponentJson = { type?: string; format?: string; example?: { header_handle?: string[] } };
    let components = template.components as ComponentJson[];
    const exampleImageUrl = request.body?.exampleImageUrl;

    const appId = vsMap["facebook_app_id"];
    const mediaComponents = ["IMAGE", "VIDEO", "DOCUMENT"];

    for (let i = 0; i < components.length; i++) {
      const c = components[i];
      if (!c || c.type?.toUpperCase() !== "HEADER") continue;
      if (!mediaComponents.includes(c.format?.toUpperCase() ?? "")) continue;

      // Determine the example URL: body param takes priority, then stored header_handle if it looks like a URL
      const storedHandle = c.example?.header_handle?.[0] ?? "";
      const urlToUpload = exampleImageUrl ?? (storedHandle.startsWith("http") ? storedHandle : "");

      if (!urlToUpload) {
        return reply.status(400).send({
          error: { code: "MISSING_EXAMPLE", message: `An example image URL is required for ${c.format} header templates. Edit the template and add an image URL in the Header section.` },
        });
      }

      if (!appId) {
        return reply.status(400).send({ error: { code: "NO_APP_ID", message: "facebook_app_id not configured" } });
      }

      const handle = await uploadMediaHandle(appId, accessToken, urlToUpload);
      components = components.map((comp, idx) => idx === i ? { ...comp, example: { header_handle: [handle] } } : comp);
    }

    const { metaTemplateId } = await submitTemplateToMeta({
      wabaId: org.whatsappBusinessAccountId,
      accessToken,
      name: template.name,
      category: template.category,
      language: template.language,
      components: components as unknown as Parameters<typeof submitTemplateToMeta>[0]["components"],
    });

    const updated = await fastify.prisma.template.update({
      where: { id: template.id },
      data: { metaTemplateId, status: "pending" as TemplateStatus },
    });

    return reply.send({ data: updated });
  });

  fastify.patch<{ Params: { id: TemplateId }; Body: Partial<TemplateBody> }>(
    "/templates/:id",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const existing = await fastify.prisma.template.findFirst({
        where: { id: request.params.id, organizationId },
      });
      if (!existing) {
        return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
      }
      const template = await fastify.prisma.template.update({
        where: { id: request.params.id },
        data: {
          name: request.body.name,
          category: request.body.category,
          language: request.body.language,
          components: request.body.components,
        },
      });
      return reply.send({ data: template });
    }
  );

  fastify.get<{ Params: { id: TemplateId }; Querystring: { range?: string } }>("/templates/:id/analytics", async (request, reply) => {
    const { organizationId } = request.auth;
    const template = await fastify.prisma.template.findFirst({
      where: { id: request.params.id, organizationId },
    });
    if (!template) {
      return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
    }

    const range = parseRange(request.query.range);
    if (!range) {
      return reply.status(400).send({ error: { code: "INVALID_RANGE", message: "range must be 7d, 30d, 90d or all" } });
    }

    // Older template sends were not linked to a template id. A cheap existence check (stops at the first row,
    // org-scoped, only rows sent after this template was created, so newer templates never show the note) tells the
    // UI the figures may be incomplete. No message text is read or returned.
    let analytics: Awaited<ReturnType<typeof getTemplateAnalytics>>;
    let unlinked: { id: string } | null;
    try {
      [analytics, unlinked] = await Promise.all([
        getTemplateAnalytics(fastify.prisma, { organizationId, template, range }),
        // Templates created on/after the release only ever have linked sends: skip the scan entirely.
        template.createdAt >= TEMPLATE_LINK_RELEASED_AT
          ? Promise.resolve(null)
          : fastify.prisma.message.findFirst({
              where: {
                organizationId, direction: "outbound", contentType: "template", templateId: null,
                sentAt: { gte: template.createdAt, lt: TEMPLATE_LINK_RELEASED_AT },
              },
              select: { id: true },
            }),
      ]);
    } catch (err) {
      // Log server-side only; never return the driver/stack text to the client.
      request.log.error({ err }, "template analytics failed");
      return reply.status(500).send({ error: { code: "INTERNAL_ERROR", message: "Could not load template analytics" } });
    }

    const { delivered, read } = analytics;
    // GAP-S21: readPercentage = (read / delivered) × 100, capped at 100, rounded
    const readPercentage = delivered > 0 ? Math.min(100, Math.round((read / delivered) * 100)) : 0;
    return reply.send({
      data: {
        ...analytics,
        readPercentage,
        attributionNote: unlinked ? "Messages sent before this feature was introduced may not be included." : null,
      },
    });
  });

  fastify.get<{ Params: { id: TemplateId }; Querystring: { startDate?: string; endDate?: string } }>(
    "/templates/:id/meta-analytics",
    async (request, reply) => {
      const { organizationId } = request.auth;
      const template = await fastify.prisma.template.findFirst({
        where: { id: request.params.id, organizationId },
      });
      if (!template) {
        return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
      }
      if (!template.metaTemplateId) {
        return reply.status(400).send({ error: { code: "NOT_SUBMITTED", message: "Template not submitted to Meta" } });
      }
      const startDate = request.query.startDate ?? "";
      const endDate = request.query.endDate ?? "";
      if (!startDate || !endDate) {
        return reply.status(400).send({ error: { code: "MISSING_PARAMS", message: "startDate and endDate are required (YYYY-MM-DD)" } });
      }
      const data = await getMetaTemplateAnalytics(organizationId, {
        templateId: template.metaTemplateId,
        startDate,
        endDate,
      });
      return reply.send({ data });
    }
  );

  fastify.delete<{ Params: { id: TemplateId } }>("/templates/:id", async (request, reply) => {
    const { organizationId, role, permissions } = request.auth;
    // GAP-S04: templates_access + templates_delete sub-permission required
    if (!canAccessSub(role, permissions, "templates_access", "templates_delete")) {
      return reply.status(403).send({ error: { code: "FORBIDDEN", message: "templates_delete permission required" } });
    }
    const template = await fastify.prisma.template.findFirst({
      where: { id: request.params.id, organizationId },
    });
    if (!template) {
      return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
    }
    const org = template.metaTemplateId ? await fastify.prisma.organization.findFirst({ where: { id: organizationId } }) : null;
    // No WhatsApp Business Account (disconnected or moved): there is nothing this org can manage at Meta, so the local row is removed.
    if (template.metaTemplateId && org?.whatsappBusinessAccountId) {
      // Same token order as the submit route: vendor setting, then the org token, then the env fallback.
      const vs = await fastify.prisma.vendorSetting.findFirst({ where: { organizationId, key: "whatsapp_access_token" }, select: { value: true } });
      const accessToken = vs?.value || org.wabaAccessToken || process.env["WA_ACCESS_TOKEN"] || "";
      if (!accessToken) {
        return reply.status(400).send({ error: { code: "NO_TOKEN", message: "No WhatsApp access token configured for this organization" } });
      }
      // A refused delete must not drop the local row, or the template would live on at Meta with no way to manage it.
      try {
        await deleteTemplateOnMeta({ wabaId: org.whatsappBusinessAccountId, accessToken, name: template.name, metaTemplateId: template.metaTemplateId });
      } catch (err) {
        const code = err instanceof MetaTemplateError ? err.code : null;
        request.log.error({ templateId: template.id, metaCode: code }, "Meta template delete failed");
        return reply.status(502).send({ error: { code: "META_ERROR", message: code === null ? "Meta could not delete the template" : `Meta could not delete the template (code ${code})` } });
      }
    }
    await fastify.prisma.template.delete({ where: { id: template.id } });
    return reply.status(204).send();
  });

  fastify.post("/templates/sync", async (request, reply) => {
    const { organizationId } = request.auth;
    const org = await fastify.prisma.organization.findFirst({ where: { id: organizationId } });
    if (!org?.whatsappBusinessAccountId) {
      return reply.status(400).send({ error: { code: "NO_WABA", message: "No WhatsApp Business Account configured" } });
    }
    const accessToken = org.wabaAccessToken ?? process.env["WA_ACCESS_TOKEN"] ?? "";
    const metaFields = [
      "id", "name", "status", "category", "language", "components",
      "quality_score", "rejected_reason", "correct_category",
      "cta_url_link_tracking_opted_out", "message_send_ttl_seconds",
      "parameter_format", "library_template_name", "last_edited_time",
    ].join(",");
    const res = await fetch(
      `https://graph.facebook.com/v25.0/${org.whatsappBusinessAccountId}/message_templates?limit=100&fields=${metaFields}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) return reply.status(400).send({ error: { code: "META_ERROR", message: "Failed to fetch templates from Meta" } });

    type MetaQualityScore = { score?: string; date?: string; reasons?: string[] };
    type MetaTemplate = {
      id: string; name: string; status: string; category: string; language: string;
      components: unknown[];
      quality_score?: MetaQualityScore;
      rejected_reason?: string;
      correct_category?: string;
      cta_url_link_tracking_opted_out?: boolean;
      message_send_ttl_seconds?: number;
      parameter_format?: string;
      library_template_name?: string;
      last_edited_time?: string;
    };
    const json = await res.json() as { data: MetaTemplate[] };

    let synced = 0;
    for (const t of json.data ?? []) {
      const lang = t.language ?? "en";
      const existing = await fastify.prisma.template.findFirst({
        where: { organizationId, name: t.name, language: lang },
      });
      // Unknown Meta statuses keep an existing row's status (new rows start as pending).
      const statusVal = fromMetaTemplateStatus(t.status) ?? existing?.status ?? "pending";
      const componentsVal = (t.components ?? []) as object[];
      const extracted = extractTemplateFields(componentsVal);

      const metaData = {
        status: statusVal,
        components: componentsVal,
        metaTemplateId: t.id,
        ...extracted,
        qualityScore: t.quality_score?.score ?? null,
        qualityDate: t.quality_score?.date ? new Date(t.quality_score.date) : null,
        qualityReasons: t.quality_score?.reasons
          ? (t.quality_score.reasons as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        rejectedReason: t.rejected_reason ?? null,
        correctCategory: t.correct_category ?? null,
        parameterFormat: t.parameter_format ?? null,
        messageSendTtlSeconds: t.message_send_ttl_seconds ?? null,
        ctaUrlTrackingOptedOut: t.cta_url_link_tracking_opted_out ?? null,
        libraryTemplateName: t.library_template_name ?? null,
        lastEditedTime: t.last_edited_time ? new Date(t.last_edited_time) : null,
      };

      if (existing) {
        // Meta can re-categorise a template after approval (utility -> marketing); an unrecognised value keeps ours.
        const metaCategory = t.category?.toLowerCase();
        const categoryVal = metaCategory === "utility" || metaCategory === "marketing" || metaCategory === "authentication" ? metaCategory : undefined;
        await fastify.prisma.template.update({
          where: { id: existing.id },
          data: { ...metaData, ...(categoryVal ? { category: categoryVal } : {}) },
        });
      } else {
        await fastify.prisma.template.create({
          data: {
            organizationId,
            name: t.name,
            category: ((t.category?.toLowerCase() ?? "utility") as "utility" | "marketing" | "authentication"),
            language: lang,
            ...metaData,
          },
        });
      }
      synced++;
    }
    return reply.send({ data: { synced } });
  });

  fastify.post<{ Params: { id: TemplateId }; Body: SendToContactBody }>(
    "/templates/:id/send-to-contact",
    async (request, reply) => {
      const { organizationId } = request.auth;

      const template = await fastify.prisma.template.findFirst({
        where: { id: request.params.id, organizationId },
      });
      if (!template) {
        return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Template not found" } });
      }

      const contact = await fastify.prisma.contact.findFirst({
        where: { id: request.body.contactId, organizationId, deletedAt: null },
      });
      if (!contact) {
        return reply.status(404).send({ error: { code: "NOT_FOUND", message: "Contact not found" } });
      }

      if (!template.metaTemplateId) {
        return reply.status(400).send({ error: { code: "TEMPLATE_NOT_SUBMITTED", message: "Template has not been submitted to or approved by Meta" } });
      }

      const org = await fastify.prisma.organization.findUnique({
        where: { id: organizationId },
        select: { phoneNumberId: true, wabaAccessToken: true },
      });
      if (!org?.phoneNumberId) {
        return reply.status(400).send({ error: { code: "WA_NOT_CONNECTED", message: "WhatsApp account not connected" } });
      }

      const recipientPhone = contact.phoneNumber;
      const accessToken = org.wabaAccessToken ?? process.env["WA_ACCESS_TOKEN"] ?? "";

      type StoredComp = { type?: string; format?: string; text?: string; example?: { header_url?: string[]; header_text?: string[]; body_text?: string[][] }; cards?: Array<{ components?: StoredComp[] }> };
      let storedComponents = (template.components ?? []) as StoredComp[];

      // If the template has an IMAGE/VIDEO/DOCUMENT header with no stored example URL,
      // fetch the full template from Meta to get header_url. Meta requires the image
      // parameter on every send — it does not fall back to its own stored sample.
      const storedHeader = storedComponents.find((c) => c.type?.toUpperCase() === "HEADER");
      const headerNeedsMedia = storedHeader &&
        ["IMAGE", "VIDEO", "DOCUMENT"].includes((storedHeader.format ?? "").toUpperCase()) &&
        !storedHeader.example?.header_url?.[0];

      if (headerNeedsMedia && template.metaTemplateId) {
        // Try to fetch the example header_url from Meta — it's present for
        // user-created templates but absent for Meta's own test templates.
        const metaRes = await fetch(
          `https://graph.facebook.com/v25.0/${template.metaTemplateId}?fields=components`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (metaRes.ok) {
          const metaData = await metaRes.json() as { components?: StoredComp[] };
          const metaHeader = (metaData.components ?? []).find((c) => c.type?.toUpperCase() === "HEADER");
          if (metaHeader?.example?.header_url?.[0]) {
            storedComponents = storedComponents.map((c) =>
              c.type?.toUpperCase() === "HEADER" ? { ...c, example: metaHeader.example } : c
            );
            await fastify.prisma.template.update({
              where: { id: template.id },
              data: { components: storedComponents as object[] },
            });
          }
        }
      }

      // If caller supplied a mediaUrl, inject it into the header component so
      // buildTemplateComponents picks it up via example.header_url.
      if (request.body.mediaUrl) {
        storedComponents = storedComponents.map((c) =>
          c.type?.toUpperCase() === "HEADER"
            ? { ...c, example: { ...(c.example ?? {}), header_url: [request.body.mediaUrl!] } }
            : c
        );
      }

      // After best-effort fetch, if we still have no media source, reject early.
      // Meta always requires a media parameter for IMAGE/VIDEO/DOCUMENT headers —
      // it never falls back to the template's stored sample image automatically.
      const resolvedHeader = storedComponents.find((c) => c.type?.toUpperCase() === "HEADER");
      if (
        resolvedHeader &&
        ["IMAGE", "VIDEO", "DOCUMENT"].includes((resolvedHeader.format ?? "").toUpperCase()) &&
        !resolvedHeader.example?.header_url?.[0]
      ) {
        return reply.status(400).send({
          error: {
            code: "MEDIA_REQUIRED",
            message: `This template has an ${resolvedHeader.format} header that requires a media URL. Re-sync your templates or provide a mediaUrl when sending.`,
          },
        });
      }

      const carouselComp = storedComponents.find((c) => (c.type ?? "").toUpperCase() === "CAROUSEL");
      if (carouselComp) {
        const imageCardCount = (carouselComp.cards ?? []).filter((card) =>
          (card.components ?? []).some((cc) =>
            (cc.type ?? "").toUpperCase() === "HEADER" &&
            ["IMAGE", "VIDEO", "DOCUMENT"].includes((cc.format ?? "").toUpperCase())
          )
        ).length;
        if (imageCardCount > 0 && (request.body.cardMediaUrls ?? []).length !== imageCardCount) {
          return reply.status(400).send({
            error: {
              code: "MEDIA_REQUIRED",
              message: `This template has a carousel with ${imageCardCount} image card(s). Provide cardMediaUrls with exactly ${imageCardCount} entries.`,
            },
          });
        }
      }

      const bodyComp = storedComponents.find((c) => c.type?.toUpperCase() === "BODY");
      const varCount = bodyComp?.text ? (bodyComp.text.match(/\{\{\d+\}\}/g) ?? []).length : 0;
      const callerVars = request.body.variables ?? [];
      const bodyVars = callerVars.length > 0
        ? callerVars
        : contactBodyVars({ firstName: contact.firstName, lastName: contact.lastName, phoneNumber: contact.phoneNumber, email: contact.email }, varCount);

      // Derive header variable values for TEXT headers with {{n}} placeholders.
      // buildTemplateComponents falls back to example.header_text but many templates
      // have no stored example — Meta rejects the send if the parameter is missing.
      const headerTextComp = storedComponents.find(
        (c) => c.type?.toUpperCase() === "HEADER" && (c.format ?? "TEXT").toUpperCase() === "TEXT"
      );
      const headerVarCount = headerTextComp?.text
        ? (headerTextComp.text.match(/\{\{\d+\}\}/g) ?? []).length
        : 0;
      const headerVars = headerVarCount > 0
        ? contactBodyVars({ firstName: contact.firstName, lastName: contact.lastName, phoneNumber: contact.phoneNumber, email: contact.email }, headerVarCount)
        : [];

      const cardVars = request.body.cardMediaUrls?.map((url) => ({ headerMediaUrl: url }));
      const components = buildTemplateComponents(storedComponents as unknown[], {
        header: headerVars,
        body: bodyVars,
        ...(cardVars ? { cards: cardVars } : {}),
      });

      const { messageId } = template.category === "marketing" && typeof sendMarketingTemplateMessage === "function"
        ? await sendMarketingTemplateMessage(
            org.phoneNumberId,
            recipientPhone,
            template.name,
            template.language,
            components,
            accessToken,
            { productPolicy: "CLOUD_API_FALLBACK" },
          )
        : await sendTemplateMessage(
            org.phoneNumberId, recipientPhone, template.name, template.language, components, accessToken
          );

      // Build a renderable JSON body from the template components + variables
      // Use storedComponents (not template.components) — it has the resolved media URL injected
      type WaComp = { type?: string; format?: string; text?: string; example?: { header_url?: string[] }; buttons?: Array<{ type?: string; text?: string; url?: string; phone_number?: string }>; cards?: Array<{ components?: WaComp[] }> };
      const comps = storedComponents as WaComp[];
      const headerComp = comps.find((c) => c.type?.toUpperCase() === "HEADER");
      const renderedBodyComp = comps.find((c) => c.type?.toUpperCase() === "BODY");
      const footerComp = comps.find((c) => c.type?.toUpperCase() === "FOOTER");
      const buttonsComp = comps.find((c) => c.type?.toUpperCase() === "BUTTONS");
      const carouselRendComp = comps.find((c) => c.type?.toUpperCase() === "CAROUSEL");
      let bodyText = renderedBodyComp?.text ?? "";
      bodyVars.forEach((v, i) => {
        bodyText = bodyText.replace(new RegExp(`\\{\\{${i + 1}\\}\\}`, "g"), v);
      });
      const isMediaHeader = ["IMAGE", "VIDEO", "DOCUMENT"].includes((headerComp?.format ?? "").toUpperCase());
      const cardMediaUrls = request.body.cardMediaUrls ?? [];
      const carouselCards = carouselRendComp
        ? (carouselRendComp.cards ?? []).map((card, i) => {
            const cc = card.components ?? [];
            const cardHeader = cc.find((c) => c.type?.toUpperCase() === "HEADER");
            const cardBody = cc.find((c) => c.type?.toUpperCase() === "BODY");
            const cardBtns = cc.find((c) => c.type?.toUpperCase() === "BUTTONS");
            return {
              headerFormat: cardHeader?.format ?? null,
              headerMediaUrl: cardMediaUrls[i] ?? null,
              body: cardBody?.text ?? null,
              buttons: cardBtns?.buttons ?? [],
            };
          })
        : null;
      const renderedBody = JSON.stringify({
        templateName: template.name,
        header: headerComp ? {
          format: headerComp.format ?? "TEXT",
          text: headerComp.text ?? null,
          mediaUrl: isMediaHeader ? (headerComp.example?.header_url?.[0] ?? null) : null,
        } : null,
        body: bodyText || template.name,
        footer: footerComp?.text ?? null,
        buttons: buttonsComp?.buttons ?? [],
        carousel: carouselCards,
      });

      let conversation = await fastify.prisma.conversation.findFirst({
        where: { organizationId, contactId: contact.id },
        orderBy: { createdAt: "desc" },
      });

      if (!conversation) {
        conversation = await fastify.prisma.conversation.create({
          data: { organizationId, contactId: contact.id, whatsappContactId: recipientPhone },
        });
      }

      const message = await fastify.prisma.message.create({
        data: {
          conversationId: conversation.id,
          organizationId,
          direction: "outbound",
          contentType: "template",
          body: renderedBody,
          whatsappMessageId: messageId,
          templateId: template.id,
          source: "test",
          status: "sent",
        },
      });

      return reply.send({ data: { message } });
    }
  );
};
