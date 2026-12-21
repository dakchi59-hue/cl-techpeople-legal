import type { Metadata } from "next";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = {
  title: "Entwicklung individueller Softwarelösungen",
};

export default function SoftwarePage() {
  return <ServicePage prefix="it.software" />;
}
