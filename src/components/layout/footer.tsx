import { Download } from "lucide-react";
import Link from "next/link";
import { primaryNavItems } from "@/config/navigation";
import { createT } from "@/content/copy";
import { resumes } from "@/content/resumes";
import { site } from "@/content/site";
import { getVisibleSocials } from "@/content/socials";

const iconLink =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sand hover:text-foreground";

export function Footer() {
  const t = createT("nav");
  const visibleSocials = getVisibleSocials();
  const resume = resumes[0];

  return (
    <footer className="mt-12 border-t border-line">
      <div className="site-container flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <p className="font-serif text-xl text-foreground">
            Daniel Díaz de León
          </p>
          <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
            {primaryNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex gap-1">
          {visibleSocials.map((social) => (
            <div key={social.label} className="contents">
              <a
                href={social.href}
                target={social.label === "Email" ? undefined : "_blank"}
                rel={social.label === "Email" ? undefined : "noreferrer"}
                aria-label={social.label}
                className={iconLink}
              >
                <social.icon className="h-5 w-5" />
              </a>
              {social.label === "LinkedIn" && resume.available ? (
                <a
                  href={resume.href}
                  target={resume.external ? "_blank" : undefined}
                  rel={resume.external ? "noreferrer" : undefined}
                  aria-label="Resume"
                  className={iconLink}
                >
                  <Download className="h-5 w-5" />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div className="site-container border-t border-line py-5 text-sm text-muted-foreground">
        © {new Date().getFullYear()} {site.name}
      </div>
    </footer>
  );
}
