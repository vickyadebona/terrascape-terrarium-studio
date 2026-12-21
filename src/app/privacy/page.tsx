import type { Metadata } from "next";
import { PrivacyView } from "../../site/views";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How TerraScape handles account data and demo checkout information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
