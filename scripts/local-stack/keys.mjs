// Signs local-only API keys with the throwaway JWT secret.
import { createHmac } from "node:crypto";

const secret = process.argv[2];
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sign = (role) => {
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, iss: "local", exp: 2147483647 })}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
};

console.log(`NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321`);
console.log(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${sign("anon")}`);
console.log(`TEST_SERVICE_ROLE_KEY=${sign("service_role")}`);
