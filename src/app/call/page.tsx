import { redirect } from "next/navigation";

export default function LegacyCallRedirect() {
  redirect("/elder/session");
}