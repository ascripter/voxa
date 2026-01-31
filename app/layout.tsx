"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "./globals.css";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link href={href} className={isActive ? "active" : ""}>
      {children}
    </Link>
  );
}

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50">
        <nav className="flex items-center justify-between px-lg py-sm">
          <div className="flex items-center gap-sm">
            <span className="accent font-semibold text-lg">vox∴ink</span>
          </div>
          <div className="flex items-center gap-sm">
            <NavLink href="/">Home</NavLink>
            <NavLink href="/search">Search</NavLink>
            <NavLink href="/settings">Settings</NavLink>
          </div>
        </nav>
        <main className="min-h-screen flex flex-col">{children}</main>
      </body>
    </html>
  );
}

