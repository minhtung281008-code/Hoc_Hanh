import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Tự học Python & SQL",
  description: "Website tự học Python và SQL từ con số 0",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
