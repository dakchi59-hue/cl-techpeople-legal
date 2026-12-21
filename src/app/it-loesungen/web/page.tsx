import type { Metadata } from "next";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = { title: "Webentwicklung" };

export default function WebPage() {
  return <ServicePage prefix="it.web" />;
}
