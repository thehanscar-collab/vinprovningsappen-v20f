import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Vinprovningsappen v20D7',
  description: 'Skarp kontrollvy för Systembolaget-data',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="sv"><body>{children}</body></html>;
}
