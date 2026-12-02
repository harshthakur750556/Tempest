import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aurelian Archive — 3D Marble Sanctuary',
  description:
    'Interactive semi-realistic 3D architectural model of a classical white marble archive sanctuary with procedural Carrara veining, fluted colonnades, ribbed dome, and layer inspection.',
  openGraph: {
    title: 'Aurelian Archive — 3D Marble Sanctuary',
    description:
      'Interactive semi-realistic 3D architectural model of a classical white marble archive sanctuary with procedural Carrara veining, fluted colonnades, ribbed dome, and layer inspection.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aurelian Archive — 3D Marble Sanctuary',
    description:
      'Interactive semi-realistic 3D architectural model of a classical white marble archive sanctuary.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="m-0 p-0 overflow-hidden bg-[#0b101d] text-stone-100 antialiased selection:bg-stone-800 selection:text-stone-100"
      >
        {children}
      </body>
    </html>
  );
}
