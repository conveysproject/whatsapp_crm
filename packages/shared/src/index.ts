// Shared domain types for WBMSG

export type OrganizationId = string & { readonly __brand: "OrganizationId" };
export type UserId = string & { readonly __brand: "UserId" };
export type InvitationId = string & { readonly __brand: "InvitationId" };
export type ConversationId = string & { readonly __brand: "ConversationId" };
export type MessageId = string & { readonly __brand: "MessageId" };
export type ContactId = string & { readonly __brand: "ContactId" };
export type DealId = string & { readonly __brand: "DealId" };
export type PipelineId = string & { readonly __brand: "PipelineId" };
export type TemplateId = string & { readonly __brand: "TemplateId" };
export type SegmentId = string & { readonly __brand: "SegmentId" };
export type CampaignId = string & { readonly __brand: "CampaignId" };
export type ContactImportId = string & { readonly __brand: "ContactImportId" };

export type DbField =
  | "fullPhoneNumber"
  | "phoneNumber"
  | "countryCode"
  | "firstName"
  | "lastName"
  | "fullName"
  | "name"
  | "email"
  | "leadStatusId"
  | "tags"
  | `customField:${string}`
  | "skip";

export interface FieldMappingEntry {
  csvColumn: string;
  dbField: DbField;
}

export type FieldMapping = FieldMappingEntry[];

export interface ImportAnalysisResult {
  totalRows: number;
  newContacts: number;
  duplicatesInCsv: number;
  existingInDb: number;
}

export interface ImportProgress {
  processed: number;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  status: "pending" | "processing" | "completed" | "failed";
  errorCount?: number;
}

export type IntentType = "question" | "complaint" | "order" | "compliment" | "other";
export type SentimentType = "positive" | "negative" | "neutral";

export type Role = "admin" | "manager" | "agent" | "viewer";
export type PlanTier = "starter" | "growth" | "scale" | "enterprise";

export interface ApiResponse<T> {
  data: T;
  meta?: {
    timestamp?: string;
    nextCursor?: string;
    hasMore?: boolean;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export const API_VERSION = "v1" as const;

export * from "./ip.js";
export * from "./phone.js";
export * from "./smtp-presets.js";
export * from "./turnstile.js";
export * from "./chat-widget.js";
