import { Inter_Tight } from "next/font/google";

const grotesk = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

export default function CaptureLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={grotesk.variable}>{children}</div>;
}
