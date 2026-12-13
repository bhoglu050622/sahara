export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertSaharaBootEnv } = await import("@/lib/env");
    assertSaharaBootEnv();
  }
}