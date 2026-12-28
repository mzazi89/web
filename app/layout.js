// TEMPORARY bare shell for bisecting a dynamic-render fault.
export const metadata = { title: 'diag' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
