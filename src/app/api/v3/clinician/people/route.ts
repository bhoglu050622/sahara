import { withAuth } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";
import { clinicianPeople } from "@/v3/programs/seed-programs";

export const dynamic = "force-dynamic";

async function handleGET() {
  const data = readStore();
  const people = clinicianPeople(data);
  return Response.json({ people });
}

export const GET = withAuth(handleGET);