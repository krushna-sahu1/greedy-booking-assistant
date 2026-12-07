import type { Metadata, Viewport } from "next";
import { Inter, League_Gothic } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const leagueGothic = League_Gothic({ subsets: ["latin"], variable: "--font-league-gothic" });

export const metadata: Metadata = {
  title: "Greedy Adventures — Find your kind of adventure",
  description: "Skydive around the world. Pick your first jump and book it in the chat.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${leagueGothic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
