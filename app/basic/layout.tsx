import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "القراءة الأساسية | بصيرة",
  description: "احسب ما يتبقّى من كل ١٠٠ من المبيعات وسقف التكاليف المناسب لهامش الربح الذي تختاره.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
