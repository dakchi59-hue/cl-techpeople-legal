import type { Metadata } from "next";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = { title: "App-Entwicklung" };

export default function AppsPage() {
  return <ServicePage prefix="it.apps" />;
}
