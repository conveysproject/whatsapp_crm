import type { PrismaClient } from "@prisma/client";

export interface InboundContactResult {
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string;
  };
  /** True when the contact did not exist yet or was previously soft-deleted and just restored. */
  isNewOrRestored: boolean;
}

/**
 * Ensures an active (non-soft-deleted) contact row exists for an inbound WhatsApp message.
 * Restores `deletedAt = null` if the contact had been soft-deleted previously so conversations
 * and contacts never stay hidden from the Inbox or Contacts UI.
 */
export async function ensureInboundContact(
  prisma: Pick<PrismaClient, "contact">,
  organizationId: string,
  phoneNumber: string,
): Promise<InboundContactResult> {
  const existing = await prisma.contact.findUnique({
    where: { organizationId_phoneNumber: { organizationId, phoneNumber } },
    select: { id: true, deletedAt: true },
  });

  const contact = await prisma.contact.upsert({
    where: { organizationId_phoneNumber: { organizationId, phoneNumber } },
    create: { organizationId, phoneNumber },
    update: { deletedAt: null },
    select: { id: true, firstName: true, lastName: true, phoneNumber: true },
  });

  return {
    contact,
    isNewOrRestored: !existing || existing.deletedAt !== null,
  };
}
