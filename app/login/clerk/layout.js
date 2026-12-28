import { ClerkProvider } from '@clerk/nextjs';

// Clerk's SDK is only needed where a Clerk widget is rendered. Keeping the
// provider on this segment means every other page ships without it.
export default function ClerkSegmentLayout({ children }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}
