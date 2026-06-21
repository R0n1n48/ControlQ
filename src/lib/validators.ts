import { z } from "zod";

export const appEnvironmentSchema = z.enum(["production", "staging", "local"]);
export const accessStatusSchema = z.enum([
  "active",
  "suspended",
  "disabled",
  "pending",
  "trial",
  "past_due",
]);

export const variablePayloadSchema = z.object({
  key: z.string().trim().min(2).max(120),
  value: z.string().max(20000),
  is_secret: z.boolean().default(false),
  category: z.string().trim().min(2).max(80),
  environment: appEnvironmentSchema,
  description: z.string().trim().max(500).nullable().optional(),
});

export const promptPayloadSchema = z.object({
  prompt_key: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  provider: z.string().trim().min(2).max(80),
  model: z.string().trim().min(2).max(80),
  system_prompt: z.string().min(1).max(50000),
  user_prompt_template: z.string().min(1).max(50000),
  json_schema: z.unknown(),
  version: z.coerce.number().int().positive().default(1),
  is_active: z.boolean().default(false),
});

export const userPayloadSchema = z.object({
  first_name: z.string().trim().max(80).nullable().optional(),
  last_name: z.string().trim().max(80).nullable().optional(),
  email: z.string().trim().email(),
  phone_number: z.string().trim().max(40).nullable().optional(),
  country: z.string().trim().max(80).nullable().optional(),
  province_state: z.string().trim().max(80).nullable().optional(),
  organisation_name: z.string().trim().max(160).nullable().optional(),
  user_type: z.string().trim().max(80).nullable().optional(),
  app_role: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const accessPayloadSchema = z.object({
  access_status: accessStatusSchema,
  reason: z.string().trim().max(500).nullable().optional(),
});

export const planPayloadSchema = z.object({
  app_id: z.string().uuid(),
  plan_key: z.string().trim().min(1).max(100),
  billing_cycle: z.string().trim().max(40).nullable().optional(),
  access_status: accessStatusSchema,
  manual_override: z.boolean().default(false),
  override_reason: z.string().trim().max(500).nullable().optional(),
  override_expires_at: z.string().datetime().nullable().optional(),
  stripe_customer_id: z.string().trim().max(160).nullable().optional(),
  stripe_subscription_id: z.string().trim().max(160).nullable().optional(),
});

export const auditQuerySchema = z.object({
  type: z.enum(["app", "access", "all"]).default("all"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
