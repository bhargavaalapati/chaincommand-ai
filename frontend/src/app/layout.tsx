import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChainCommand AI | Autonomous Supply Chain",
  description: "Enterprise GenAI agent for proactive inventory management and PO staging.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-slate-900 text-slate-100">
        {children}
      </body>
    </html>
  );
}
