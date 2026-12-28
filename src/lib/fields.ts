import type { FieldDef } from "@/components/record-form";
import { PRIORITY_LABEL, STAGE_LABEL, STATUS_LABEL, TASK_STATUS_LABEL, toOptions } from "@/lib/constants";
import type { Option } from "@/lib/types";

export const companyFields: FieldDef[] = [
  { name: "name", label: "Company name", wide: true },
  { name: "industry", label: "Industry" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "website", label: "Website", wide: true },
  { name: "address", label: "Address", wide: true },
];

export const contactFields = (o: { companies: Option[]; members?: Option[] }): FieldDef[] => [
  { name: "first_name", label: "First name" },
  { name: "last_name", label: "Last name" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "company_id", label: "Company", type: "select", options: o.companies, blank: "No company (independent)" },
  { name: "status", label: "Status", type: "select", options: toOptions(STATUS_LABEL) },
  ...(o.members ? [{ name: "assigned_to", label: "Representative", type: "select" as const, options: o.members, blank: "Unassigned", wide: true }] : []),
];

export const dealFields = (o: { contacts: Option[]; companies: Option[]; members?: Option[] }): FieldDef[] => [
  { name: "title", label: "Deal title", wide: true },
  { name: "contact_id", label: "Contact", type: "select", options: o.contacts, blank: "Choose a contact" },
  { name: "company_id", label: "Company", type: "select", options: o.companies, blank: "No company" },
  { name: "value", label: "Expected value (PHP)", type: "number" },
  { name: "expected_close_date", label: "Expected close date", type: "date" },
  { name: "stage", label: "Stage", type: "select", options: toOptions(STAGE_LABEL) },
  ...(o.members ? [{ name: "assigned_to", label: "Representative", type: "select" as const, options: o.members }] : []),
  { name: "description", label: "Description", type: "textarea" },
];

export const activityFields: FieldDef[] = [
  {
    name: "activity_type",
    label: "Type",
    type: "select",
    wide: true,
    options: [
      { value: "call", label: "Call" },
      { value: "email", label: "Email" },
      { value: "meeting", label: "Meeting" },
      { value: "note", label: "Note" },
    ],
  },
  { name: "description", label: "What happened?", type: "textarea" },
];

export const taskFields = (o: { contacts?: Option[]; deals?: Option[]; members?: Option[] }): FieldDef[] => [
  { name: "title", label: "Task", wide: true },
  { name: "due_at", label: "Due date and time", type: "datetime-local" },
  { name: "priority", label: "Priority", type: "select", options: toOptions(PRIORITY_LABEL) },
  { name: "status", label: "Status", type: "select", options: toOptions(TASK_STATUS_LABEL) },
  ...(o.members ? [{ name: "assigned_to", label: "Assigned to", type: "select" as const, options: o.members }] : []),
  ...(o.contacts ? [{ name: "contact_id", label: "Contact", type: "select" as const, options: o.contacts, blank: "None" }] : []),
  ...(o.deals ? [{ name: "deal_id", label: "Deal", type: "select" as const, options: o.deals, blank: "None" }] : []),
  { name: "description", label: "Notes", type: "textarea" },
];
