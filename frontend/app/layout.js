import { Public_Sans } from "next/font/google";
import "./globals.css";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata = {
  title: "Fazenda Bela Vista — Painel",
  description: "Painel administrativo da Fazenda Bela Vista",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`h-full antialiased ${publicSans.variable}`}>
      <body
        className="min-h-full flex flex-col bg-background font-sans text-foreground"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
