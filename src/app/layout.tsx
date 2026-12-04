import type { Metadata } from "next";
import { Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import "./globals.css";

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoSerifTC = Noto_Serif_TC({
  variable: "--font-noto-serif-tc",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "杏林醫案 — 香港中醫診所及飲片配藥系統",
  description:
    "香港私人註冊中醫單人診所專用內科飲片電子病歷（EHR）、百子櫃藥房庫存及 CMCHK 合規處方列印系統。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-HK"
      className={`${notoSansTC.variable} ${notoSerifTC.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F4EE] text-[#1E2421] font-sans selection:bg-[#1F4E43]/15 selection:text-[#163B32]">
        {children}
      </body>
    </html>
  );
}
