"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AccountMenu } from "./account/account-menu";

const links = [
  ["/tracks", "المسارات"],
  ["/review/sample", "تقرير تجريبي"],
  ["/demo", "العرض"],
  ["/future", "مستقبل بُرهان"],
];
export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header
      className="site-header"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          document.getElementById("menu-toggle")?.focus();
        }
      }}
    >
      <div className="page-width header-inner">
        <Link
          href="/"
          className="brand"
          aria-label="بُرهان — الرئيسية"
          onClick={() => setOpen(false)}
        >
          <Image
            src="/brand/burhan-approved.jpeg"
            alt="بُرهان | BURHAN"
            width={80}
            height={70}
            priority
          />
        </Link>
        <button
          id="menu-toggle"
          className="button menu-toggle"
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          {open ? "إغلاق القائمة" : "القائمة"}
        </button>
        <nav
          id="main-navigation"
          className={open ? "main-navigation is-open" : "main-navigation"}
          aria-label="التنقل الرئيسي"
        >
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                path === href ||
                (href === "/tracks" && path.startsWith("/tracks/"))
                  ? "page"
                  : undefined
              }
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-account">
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
