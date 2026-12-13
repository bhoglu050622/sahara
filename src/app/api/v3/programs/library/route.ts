import { EXERCISE_LIBRARY, LIBRARY_LABEL } from "@/v3/programs/library";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    label: LIBRARY_LABEL,
    exercises: EXERCISE_LIBRARY,
  });
}