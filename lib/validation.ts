import { z } from "zod";
export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(80), username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/),
  bio: z.string().max(500).optional(), avatar_url: z.string().url().or(z.literal("")).optional(), location: z.string().max(120).optional(), organization: z.string().max(120).optional(),
  role: z.string().max(100).optional(), skills: z.array(z.string().max(40)).max(30).optional(),
  interests: z.array(z.string().max(40)).max(30).optional(), industries: z.array(z.string().max(40)).max(20).optional(),
  can_offer: z.array(z.string().max(40)).max(20).optional(), looking_for: z.array(z.string().max(40)).max(20).optional(),
  connection_types: z.array(z.string().max(40)).max(20).optional(), availability: z.string().max(80).optional(),
  meeting_preference: z.enum(["Remote","In person","Either"]).optional(), portfolio_url: z.string().url().or(z.literal("")).optional(),
  is_onboarded: z.boolean().optional(), is_discoverable: z.boolean().optional(),
});
export const intentSchema = z.object({
  title: z.string().trim().min(3).max(100), description: z.string().max(1200).optional(),
  person_needed: z.string().max(100).optional(), skills: z.array(z.string().max(40)).max(30).optional(),
  category: z.string().max(60).optional(), location_preference: z.string().max(120).optional(),
  meeting_preference: z.enum(["Remote","In person","Either"]).optional(), duration: z.string().max(60).optional(),
  tags: z.array(z.string().max(40)).max(30).optional(), status: z.enum(["active","paused","completed"]).optional(), is_active: z.boolean().optional(),
});
export const pullSchema = z.object({ receiver_id: z.string().uuid(), intent_id: z.string().uuid().optional(), message: z.string().max(500).optional() });
export const messageSchema = z.object({ conversation_id: z.string().uuid(), body: z.string().trim().min(1).max(5000) });
export const meetingSchema = z.object({ recipient_id: z.string().uuid(), conversation_id: z.string().uuid().optional(), scheduled_at: z.string().datetime(), duration_minutes: z.union([z.literal(15),z.literal(30),z.literal(45)]), message: z.string().max(500).optional(), meeting_url: z.string().url().optional() });
