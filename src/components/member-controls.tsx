"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { updateMember } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ROLE_LABEL, toOptions } from "@/lib/constants";
import { Constants } from "@/lib/database.types";
import type { AppRole } from "@/lib/types";

export function MemberControls({ id, name, role, active }: { id: string; name: string; role: AppRole; active: boolean }) {
  const [pending, start] = useTransition();
  const save = (next: { role: AppRole; is_active: boolean }) =>
    start(async () => {
      const result = await updateMember(id, next);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label={`Role for ${name}`}
        value={role}
        disabled={pending}
        className="w-auto"
        onChange={(e) => save({ role: Constants.public.Enums.app_role.find((r) => r === e.target.value) ?? role, is_active: active })}
      >
        {toOptions(ROLE_LABEL).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Button variant={active ? "outline" : "default"} size="sm" disabled={pending} onClick={() => save({ role, is_active: !active })}>
        {active ? "Disable access" : "Activate"}
      </Button>
    </div>
  );
}
