import './globals.css';
import '@fontsource-variable/lexend';
import '@fontsource-variable/source-sans-3';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Staff Documents Portal',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0013dc' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
