import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Entanglement — Quantum Particle Simulation",
  description:
    "An interactive quantum-inspired particle simulation. 200 particles, Verlet physics, Brownian motion, and four entanglement modes. Drag particles to entangle them.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Entanglement",
    description:
      "Quantum-inspired particle simulation with Verlet physics and spatial hashing.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Entanglement",
    description: "Quantum-inspired particle simulation.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="bg-black text-white antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
