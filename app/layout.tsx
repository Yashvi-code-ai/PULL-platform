import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PULL — Find People, Not Profiles.",
  description: "Tell PULL what you want to do. Find the people to make it happen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
