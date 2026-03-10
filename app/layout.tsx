import { Inter, Syne } from 'next/font/google';
import './globals.css';

// 1. Initialize fonts
const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-sans' 
});

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-display', // This maps to our Tailwind v4 theme
});

// 2. Production-grade Metadata
export const metadata = {
  title: 'MediaCloud | Professional Downloader',
  description: 'High-performance media extraction for video, audio, and documents.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // 3. Use syne.variable instead of calSans.variable
    <html lang="en" className={`${inter.variable} ${syne.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}