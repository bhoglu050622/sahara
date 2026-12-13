/** Admin-only routes (reset, events, providers) — token never sent to the browser on deployed hosts. */
export function adminAuthorized(request: Request): boolean {
  const expected = process.env.SAHARA_ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${expected}`) return true;
  return request.headers.get("x-sahara-admin-token") === expected;
}