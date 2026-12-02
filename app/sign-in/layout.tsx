import type { Metadata } from "next";

// The sign-in page is a Client Component, which can't export metadata, so
// its noindex lives here. robots.ts disallows /sign-in too.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SignInLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
