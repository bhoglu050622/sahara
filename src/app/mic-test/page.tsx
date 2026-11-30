import type { Metadata } from "next";
import { MicTest } from "./mic-test";

export const metadata: Metadata = { title: "Mic test · Sahara" };

export default function MicTestPage() {
  return <MicTest />;
}
