import React from "react";
import "../styles/globals.css";
import { StripeProvider } from "@/components/providers/StripeProvider";

export const metadata = { 
  title: 'Friendsly',
  description: 'Connect with creators and book personalized sessions'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-gray-50 antialiased" suppressHydrationWarning>
        <StripeProvider>
          <div id="root" className="min-h-screen">
            {children}
          </div>
          {/* Modal root for portals */}
          <div id="modal-root"></div>
        </StripeProvider>
      </body>
    </html>
  );
}
