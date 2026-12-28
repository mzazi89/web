import { ClerkProvider } from '@clerk/nextjs';

export const metadata = {
  title: "Create an account",
  description: "Open a MZAZI TECH account. You get a KES wallet, a dashboard and access to hosting, bots and APIs.",
  robots: { index: false, follow: false },
  alternates: { canonical: "https://www.mzazi.shop/signup" },
};

// Clerk's SDK is scoped to the pages that render a Clerk widget.
export default function SegmentLayout({ children }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}
