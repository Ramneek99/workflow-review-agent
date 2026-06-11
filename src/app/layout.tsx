import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Zenda — AI Workflow Review',
  description:
    'AI-assisted workflow review tool that analyzes process diagrams and surfaces actionable findings for enterprise teams.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
