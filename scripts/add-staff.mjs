// Creates (or reuses) a login for an email and grants it a backoffice role.
// Usage: npm run staff:add -- <email> <admin|tesoureiro|secretario|conselho_fiscal>
import { createClient } from "@supabase/supabase-js";

const ROLES = ["admin", "tesoureiro", "secretario", "conselho_fiscal"];

const [email, role] = process.argv.slice(2);
if (!email?.includes("@") || !ROLES.includes(role)) {
  console.error(`Usage: npm run staff:add -- <email> <${ROLES.join("|")}>`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (see .env.example).");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findOrCreateUser(address) {
  const created = await supabase.auth.admin.createUser({ email: address, email_confirm: true });
  if (!created.error) return created.data.user;
  if (created.error.code !== "email_exists") throw created.error;

  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const existing = data.users.find((user) => user.email?.toLowerCase() === address.toLowerCase());
  if (!existing) throw new Error(`user ${address} reported as existing but not found`);
  return existing;
}

const user = await findOrCreateUser(email.trim());
const { error } = await supabase
  .from("staff_roles")
  .upsert({ user_id: user.id, role }, { onConflict: "user_id,role", ignoreDuplicates: true });
if (error) throw error;

console.log(`${user.email} now has the role "${role}".`);
