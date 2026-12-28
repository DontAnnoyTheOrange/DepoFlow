// Creates one test user per role in the LOCAL stack. Run after start.sh.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const env = Object.fromEntries(
  readFileSync(new URL("../../.env.test.local", import.meta.url), "utf8")
    .trim().split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
const users = [
  ["admin@test.local", "Ada Admin", "super_admin", true],
  ["manager@test.local", "Manny Manager", "manager", true],
  ["rep1@test.local", "Rita Rep", "sales_rep", true],
  ["rep2@test.local", "Ramon Rep", "sales_rep", true],
  ["disabled@test.local", "Dina Disabled", "sales_rep", false],
];
for (const [email, full_name, role, active] of users) {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.TEST_SERVICE_ROLE_KEY}`, apikey: env.TEST_SERVICE_ROLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Test-password-123", email_confirm: true, user_metadata: { full_name } }),
  });
  if (!res.ok) throw new Error(`${email}: ${res.status} ${await res.text()}`);
  execFileSync("psql", ["-h", "/tmp", "-p", "54322", "-U", "postgres", "-d", "depoflow", "-v", "ON_ERROR_STOP=1", "-qc",
    `update public.profiles set role='${role}', is_active=${active} where email='${email}'`]);
}
console.log("Test users created");
