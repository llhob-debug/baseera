import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "مقارنة أداء فترتين | بصيرة",
  description: "قارن الإيرادات والتكاليف والربح واكتشف مقدار تأثير كل عامل على النتيجة.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
