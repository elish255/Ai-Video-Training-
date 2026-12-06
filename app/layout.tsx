import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Video Training | Jifunze Kutengeneza Video za AI",
  description: "Jifunze kutengeneza video za kuvutia kwa kutumia Artificial Intelligence."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="sw"><body>{children}</body></html>;
}