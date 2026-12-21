import type { Metadata } from "next";
import { TermsView } from "../../site/views";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using the TerraScape studio prototype, including demo checkout.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <TermsView />;
}
