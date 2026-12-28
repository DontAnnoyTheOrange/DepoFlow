"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { useForm, type FieldValues } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { activitySchema, companySchema, contactSchema, dealSchema, passwordSchema, profileSchema, taskSchema } from "@/lib/schemas";
import type { ActionResult, Option } from "@/lib/types";

type SchemaName = "company" | "contact" | "deal" | "activity" | "task" | "profile" | "password";

const schemas: Record<SchemaName, z.ZodType<FieldValues, FieldValues>> = {
  company: companySchema,
  contact: contactSchema,
  deal: dealSchema,
  activity: activitySchema,
  task: taskSchema,
  profile: profileSchema,
  password: passwordSchema,
};

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "datetime-local" | "password" | "textarea" | "select";
  options?: Option[];
  /** Label of the blank choice in a select. */
  blank?: string;
  wide?: boolean;
};

export type RecordAction = (input: unknown, confirmed?: boolean) => Promise<ActionResult>;

type Props = {
  schema: SchemaName;
  fields: FieldDef[];
  defaults: Record<string, string>;
  action: RecordAction;
  submitLabel: string;
  onDone?: () => void;
  /** Path prefix to open after creating, e.g. "/contacts". */
  goTo?: string;
  resetAfter?: boolean;
};

export function RecordForm({ schema, fields, defaults, action, submitLabel, onDone, goTo, resetAfter }: Props) {
  const uid = useId();
  const router = useRouter();
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FieldValues>({
    // raw: send the typed strings; the server parses them again with the same schema.
    resolver: zodResolver(schemas[schema], undefined, { raw: true }),
    defaultValues: defaults,
  });

  const submit = (confirmed: boolean) =>
    handleSubmit(async (values) => {
      let result: ActionResult;
      try {
        result = await action(values, confirmed);
      } catch (error) {
        // Re-throw Next.js redirects (e.g. an expired session) so navigation still happens.
        if (error && typeof error === "object" && "digest" in error) throw error;
        toast.error("Could not reach the server. Check your connection and try again.");
        return;
      }
      if (!result.ok) {
        Object.entries(result.fieldErrors ?? {}).forEach(([name, message]) => setError(name, { message }));
        setDuplicates(result.duplicates ?? []);
        if (!result.duplicates) toast.error(result.message);
        return;
      }
      setDuplicates([]);
      toast.success(result.message);
      if (resetAfter) reset(defaults);
      onDone?.();
      if (goTo && result.id) router.push(`${goTo}/${result.id}`);
    });

  return (
    <form onSubmit={submit(false)} noValidate className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `${uid}-${f.name}`;
        const error = errors[f.name]?.message as string | undefined;
        const common = { id, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined, ...register(f.name) };
        return (
          <Field key={f.name} id={id} label={f.label} error={error} className={f.wide || f.type === "textarea" ? "sm:col-span-2" : undefined}>
            {f.type === "textarea" ? (
              <Textarea {...common} />
            ) : f.type === "select" ? (
              <Select {...common}>
                {f.blank !== undefined && <option value="">{f.blank}</option>}
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            ) : (
              <Input type={f.type ?? "text"} {...(f.type === "number" ? { min: 0, step: "0.01", inputMode: "decimal" as const } : {})} {...common} />
            )}
          </Field>
        );
      })}

      {duplicates.length > 0 && (
        <div role="alert" className="rounded-md border border-signal bg-signal/10 p-3 text-sm sm:col-span-2">
          <p className="font-medium">This may be a duplicate contact:</p>
          <ul className="mt-1 list-disc pl-5">
            {duplicates.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <Button variant="outline" size="sm" className="mt-2" onClick={submit(true)} disabled={isSubmitting}>
            Save anyway
          </Button>
        </div>
      )}

      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function FormDialog({ title, trigger, ...form }: Omit<Props, "onDone"> & { title: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen} title={title} trigger={trigger}>
      <RecordForm {...form} onDone={() => setOpen(false)} />
    </Dialog>
  );
}
