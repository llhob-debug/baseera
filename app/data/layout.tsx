import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "التقرير المالي المتقدم | بصيرة",
  description: "احسب نقطة التعادل، واختبر أثر تغيّر السعر والحجم والتكاليف، وصدّر النتائج إلى PDF.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
