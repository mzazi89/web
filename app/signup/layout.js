export const metadata = {
  title: "Create an account",
  description:
    "Open a MZAZI TECH account. You get a KES wallet, a dashboard and access to hosting, bots and APIs.",
  robots: { index: false, follow: false },
  alternates: { canonical: "https://www.mzazi.shop/signup" },
};

// Sign-up uses the site's own account system (bcrypt + users table), so this
// segment no longer needs Clerk's provider. Clerk stays at /signup/clerk-route
// equivalents: /login/clerk.
export default function SegmentLayout({ children }) {
  return children;
}
