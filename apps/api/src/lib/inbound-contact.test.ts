import { describe, it, expect, vi } from "vitest";
import { ensureInboundContact } from "./inbound-contact.js";

describe("ensureInboundContact", () => {
  it("creates a new contact and marks isNewOrRestored=true when none exists", async () => {
    const prisma = {
      contact: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn().mockResolvedValue({
          id: "c-1",
          firstName: null,
          lastName: null,
          phoneNumber: "918779506101",
        }),
      },
    };

    const res = await ensureInboundContact(prisma as never, "org-1", "918779506101");
    expect(res.isNewOrRestored).toBe(true);
    expect(prisma.contact.upsert).toHaveBeenCalledWith({
      where: { organizationId_phoneNumber: { organizationId: "org-1", phoneNumber: "918779506101" } },
      create: { organizationId: "org-1", phoneNumber: "918779506101" },
      update: { deletedAt: null },
      select: { id: true, firstName: true, lastName: true, phoneNumber: true },
    });
  });

  it("restores a soft-deleted contact (clears deletedAt) and marks isNewOrRestored=true", async () => {
    const prisma = {
      contact: {
        findUnique: vi.fn().mockResolvedValue({ id: "c-1", deletedAt: new Date("2026-07-07T09:03:59Z") }),
        upsert: vi.fn().mockResolvedValue({
          id: "c-1",
          firstName: "Aparna",
          lastName: null,
          phoneNumber: "918779506101",
        }),
      },
    };

    const res = await ensureInboundContact(prisma as never, "org-1", "918779506101");
    expect(res.isNewOrRestored).toBe(true);
    expect(prisma.contact.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { deletedAt: null } }),
    );
  });

  it("keeps an active contact untouched and marks isNewOrRestored=false", async () => {
    const prisma = {
      contact: {
        findUnique: vi.fn().mockResolvedValue({ id: "c-1", deletedAt: null }),
        upsert: vi.fn().mockResolvedValue({
          id: "c-1",
          firstName: "Devendra",
          lastName: null,
          phoneNumber: "919907072035",
        }),
      },
    };

    const res = await ensureInboundContact(prisma as never, "org-1", "919907072035");
    expect(res.isNewOrRestored).toBe(false);
  });
});
