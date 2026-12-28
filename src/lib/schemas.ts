import { z } from "zod";
import { Constants } from "@/lib/database.types";

const E = Constants.public.Enums;

// Each schema accepts raw form strings and also its own output, so the server can re-validate safely.
const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null));
const required = (label: string, max: number) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `Use ${max} characters or fewer`);
const optional = (max: number) => z.preprocess(empty, z.string().trim().max(max, `Use ${max} characters or fewer`).nullable());
const id = z.guid("Choose a value");
const optionalId = z.preprocess(empty, id.nullable());

export const companySchema = z.object({
  name: required("Company name", 160),
  industry: optional(80),
  website: z.preprocess(
    (v) => {
      const s = empty(v);
      return typeof s === "string" && !/^[a-z]+:\/\//i.test(s.trim()) ? `https://${s.trim()}` : s;
    },
    z.url({ protocol: /^https?$/, hostname: z.regexes.domain, error: "Enter a web address like example.com" }).max(200).nullable(),
  ),
  phone: optional(40),
  address: optional(300),
});

export const contactSchema = z.object({
  first_name: required("First name", 80),
  last_name: required("Last name", 80),
  email: z.preprocess(empty, z.email("Enter a valid email address").max(254).nullable()),
  phone: z.preprocess(empty, z.string().trim().regex(/^[0-9+()\-. ]{7,40}$/, "Enter a valid phone number").nullable()),
  status: z.enum(E.contact_status),
  company_id: optionalId,
  assigned_to: optionalId,
});

export const dealSchema = z.object({
  title: required("Title", 160),
  contact_id: z.guid("Choose a contact"),
  company_id: optionalId,
  value: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? Number(v.replaceAll(",", "")) : v),
    z.number({ error: "Enter the expected value" }).min(0, "Value cannot be negative").max(999_999_999_999),
  ),
  stage: z.enum(E.deal_stage),
  expected_close_date: z.preprocess(empty, z.iso.date("Enter a valid date").nullable()),
  assigned_to: optionalId,
  description: optional(4000),
});

export const activitySchema = z
  .object({
    activity_type: z.enum(["call", "email", "meeting", "note"]),
    description: required("Description", 4000),
    contact_id: optionalId,
    deal_id: optionalId,
  })
  .refine((v) => v.contact_id || v.deal_id, { path: ["contact_id"], message: "Link a contact or a deal" });

export const taskSchema = z
  .object({
    title: required("Title", 160),
    description: optional(4000),
    contact_id: optionalId,
    deal_id: optionalId,
    assigned_to: optionalId,
    priority: z.enum(E.task_priority),
    status: z.enum(E.task_status),
    due_at: z.string({ error: "Set a due date and time" }).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Set a due date and time"),
  })
  .refine((v) => v.contact_id || v.deal_id, { path: ["contact_id"], message: "Link a contact or a deal" });

export const loginSchema = z.object({
  email: z.email("Enter your work email"),
  password: z.string().min(1, "Enter your password"),
});

export const profileSchema = z.object({ full_name: required("Name", 120), timezone: required("Timezone", 64) });
export const passwordSchema = z
  .object({ password: z.string().min(12, "Use at least 12 characters").max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
export const memberSchema = z.object({ role: z.enum(E.app_role), is_active: z.boolean() });
