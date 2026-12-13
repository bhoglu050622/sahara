import { redirect } from "next/navigation";

/** Judge demo desk removed from public nav; sign-up is the primary entry. */
export default function DemoRedirectPage() {
  redirect("/signup");
}