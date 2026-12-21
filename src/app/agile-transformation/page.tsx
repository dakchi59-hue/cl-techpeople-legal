import type { Metadata } from "next";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = { title: "Agile Transformation" };

export default function AgilePage() {
  return <ServicePage prefix="agile" />;
}
