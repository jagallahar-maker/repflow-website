import type { Metadata } from "next";
import LegalDocPage from "../components/LegalDocPage";
import { termsOfService } from "../legal-content";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for using Repflow.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalDocPage doc={termsOfService} />;
}
