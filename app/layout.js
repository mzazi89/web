import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import Reveal from '../components/Reveal';
import BottomNav from '../components/BottomNav';
import AiChatWidget from '../components/AiChatWidget';
import PwaProvider from '../components/PwaProvider';
import AdSenseScript from '../components/AdSenseScript';
import SiteFooter from '../components/SiteFooter';
import BuildGuard from '../components/BuildGuard';
import { fontClassNames } from './fonts';
import { ThemeProvider, THEME_BOOT_SCRIPT } from '../components/ui/ThemeProvider';
import { ToastProvider } from '../components/ui/Toast';
import './globals.css';
import './corporate.css';
import './editorial.css';
// Brand layer last: it overrides values only, and must win over the sheets above.
import './brand.css';
// Compat layer: forces the shared visual language onto pages not yet rebuilt.
import './compat.css';
// Blue identity layer last: it restyles every page and must win over all above.
import './theme-blue.css';
// Clarity and fit layer last: backgrounds, type scale, phone/desktop fit.
import './polish.css';

export const metadata = {
  metadataBase: new URL('https://www.mzazi.shop'),
  title: {
    default: 'MZAZI TECH INC — Websites, cloud hosting & WhatsApp automation',
    template: '%s · MZAZI TECH INC',
  },
  description:
    'MZAZI TECH INC is a Nairobi technology company. Website design and development from KES 25,000, managed Pterodactyl panels, NVMe VPS, WhatsApp automation and a developer API platform, built and operated in Kenya.',
  keywords:
    'MZAZI TECH, mzazi.shop, website design Kenya, web design Nairobi, website developer Kenya, Pterodactyl hosting Kenya, VPS Nairobi, WhatsApp bot Kenya, developer API, M-PESA payments',
  applicationName: 'MZAZI TECH',
  authors: [{ name: 'Dominic Mokua Kerubo', url: 'https://www.mzazi.shop/about' }],
  creator: 'Dominic Mokua Kerubo',
  publisher: 'MZAZI TECH INC',
  category: 'technology',
  openGraph: {
    title: 'MZAZI TECH INC — Websites, cloud hosting & WhatsApp automation',
    description:
      'Website design and development, managed hosting, VPS, WhatsApp automation and developer APIs from Nairobi, Kenya.',
    type: 'website',
    locale: 'en_US',
    url: 'https://www.mzazi.shop',
    siteName: 'MZAZI TECH INC',
    images: [{ url: 'https://www.mzazi.shop/icons/icon-512.png', width: 512, height: 512, alt: 'MZAZI TECH' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MZAZI TECH INC — Websites, cloud hosting & WhatsApp automation',
    description: 'Website design and development, managed hosting, VPS, WhatsApp automation and developer APIs from Nairobi, Kenya.',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MZAZI TECH',
  },
  icons: {
    icon: [{ url: '/icon.png', sizes: '512x512', type: 'image/png' }],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

// Ownership and contact details, stated in a form a machine can read.
const FOUNDER_ID = 'https://www.mzazi.shop/#dominic-mokua-kerubo';
const ORG_ID = 'https://www.mzazi.shop/#organization';

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'MZAZI TECH INC',
      alternateName: 'MZAZI TECH',
      url: 'https://www.mzazi.shop',
      logo: 'https://www.mzazi.shop/icon.png',
      image: 'https://www.mzazi.shop/icons/icon-512.png',
      description:
        'Kenyan technology company: managed Pterodactyl panels, VPS hosting, WhatsApp automation and developer APIs.',
      foundingLocation: { '@type': 'Place', name: 'Nairobi, Kenya' },
      email: 'mzazitechinc@gmail.com',
      telephone: '+254741388986',
      founder: { '@id': FOUNDER_ID },
      owner: { '@id': FOUNDER_ID },
      employee: { '@id': FOUNDER_ID },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          telephone: '+254741388986',
          email: 'mzazitechinc@gmail.com',
          areaServed: 'KE',
          availableLanguage: ['en', 'sw'],
          hoursAvailable: [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
              opens: '08:00',
              closes: '17:30',
            },
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: 'Saturday',
              opens: '08:00',
              closes: '13:00',
            },
          ],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'WhatsApp',
          telephone: '+254743177847',
          url: 'https://wa.me/254743177847',
          areaServed: 'KE',
          availableLanguage: ['en', 'sw'],
        },
      ],
    },
    {
      '@type': 'Person',
      '@id': FOUNDER_ID,
      name: 'Dominic Mokua Kerubo',
      givenName: 'Dominic',
      additionalName: 'Mokua',
      familyName: 'Kerubo',
      jobTitle: 'Founder & Chief Executive Officer',
      description:
        'Founder and CEO of MZAZI TECH INC. BCOM student at the Cooperative University of Kenya, building WhatsApp automation and hosting platforms for African businesses.',
      image: 'https://www.mzazi.shop/images/dominic-mokua.webp',
      url: 'https://www.mzazi.shop/about',
      email: 'mzazitechinc@gmail.com',
      telephone: '+254741388986',
      worksFor: { '@id': ORG_ID },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Cooperative University of Kenya' },
      knowsAbout: ['Website design', 'Web development', 'WhatsApp automation', 'Cloud hosting', 'Pterodactyl panels', 'API development'],
    },
  ],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4EFE3' },
    { media: '(prefers-color-scheme: dark)', color: '#08090B' },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fontClassNames}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="google-adsense-account" content="ca-pub-6827095079937073" />
        <AdSenseScript />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {/* The commit this document was rendered from — BuildGuard compares it
            with the live deployment and reloads a tab that has fallen behind. */}
        <meta name="mzazi-build" content={process.env.VERCEL_GIT_COMMIT_SHA || ''} />
      </head>
      <body className="corp-body">
        <BuildGuard build={process.env.VERCEL_GIT_COMMIT_SHA || ''} />
        <ThemeProvider>
          <ToastProvider>
            <PwaProvider>
              <a href="#main-content" className="skip-link">Skip to content</a>
              <Navbar />
              <main id="main-content" className="corp-main">
                <PageTransition>{children}</PageTransition>
              </main>
              <Reveal />
              <SiteFooter />
              <BottomNav />
              <AiChatWidget />
            </PwaProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
