import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "HyperFamily Branch Monitor",
  description: "Branch monitoring system for HyperFamily stores",
};

export default function RootLayout({ children }) {
  return (
    <main className="p-6">
      <h1>HyperFamily Branch Monitor</h1>
      {children}
    </main>
  );
}
