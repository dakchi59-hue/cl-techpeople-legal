import type { Metadata } from "next";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = { title: "Software Test" };

export default function SoftwareTestPage() {
  return <ServicePage prefix="test" />;
}
