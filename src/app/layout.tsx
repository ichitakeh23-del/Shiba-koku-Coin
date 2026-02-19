import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { MarketProvider } from "@/contexts/MarketContext";
import { ToastProvider } from "@/components/Toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Shiba-koku Coin - 仮想通貨取引シミュレーション",
    description: "仮想通貨取引を体験できるシミュレーションアプリ。Shiba-koku Coinを売買して資産を増やそう！",
    keywords: ["仮想通貨", "シミュレーション", "取引", "Shiba-koku Coin"],
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="ja">
            <body className={inter.className}>
                <AuthProvider>
                    <MarketProvider>
                        <ToastProvider>
                            {children}
                        </ToastProvider>
                    </MarketProvider>
                </AuthProvider>
            </body>
        </html>
    );
}
