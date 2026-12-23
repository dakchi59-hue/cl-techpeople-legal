import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Syne } from "next/font/google";
import { OwnerBar } from "@/components/OwnerBar";
import { OwnerModeProvider } from "@/components/OwnerMode";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { isOwner } from "@/lib/admin";
import { getContentMap } from "@/lib/content";
import { getSessionUser } from "@/lib/session";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default:
      "CL Technology GmbH — Softwarequalität, agile Transformation, IT-Lösungen",
    template: "%s · CL Technology GmbH",
  },
  description:
    "CL Technology GmbH unterstützt Unternehmen bei Softwarequalität, individueller Entwicklung von IT-Lösungen und agiler Transformation.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [content, owner, user] = await Promise.all([
    getContentMap(),
    isOwner(),
    getSessionUser(),
  ]);

  return (
    <html
      lang="de"
      className={`${syne.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <OwnerModeProvider owner={owner} content={content}>
          <SiteHeader signedIn={Boolean(user)} isAdmin={owner} />
          <OwnerBar />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </OwnerModeProvider>
      </body>
    </html>
  );
}
