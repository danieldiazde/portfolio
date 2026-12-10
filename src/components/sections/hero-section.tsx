"use client";

import { Download, Github, Linkedin, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { createT } from "@/content/copy";
import { Button } from "@/components/ui/button";
import { resumes } from "@/content/resumes";
import { getSocial } from "@/content/socials";

export function HeroSection() {
  const t = createT("home");
  const tNav = createT("nav");
  const github = getSocial("GitHub");
  const linkedIn = getSocial("LinkedIn");
  const email = getSocial("Email");
  const resume = resumes[0];

  return (
    <section className="relative">
      <div className="site-container flex min-h-[calc(100svh-4rem)] items-center pb-16 pt-8 sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="max-w-4xl"
        >
          <h1 className="text-balance font-serif text-[clamp(2.75rem,8vw,5.5rem)] leading-[1.02] tracking-[-0.03em] text-foreground">
            {t("heroName")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            {t("heroDescription")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            {linkedIn?.href ? (
              <Button asChild>
                <a href={linkedIn.href} target="_blank" rel="noreferrer">
                  <Linkedin className="h-4 w-4" />
                  LinkedIn
                </a>
              </Button>
            ) : null}
            {resume.available ? (
              <Button asChild variant="outline">
                <a
                  href={resume.href}
                  target={resume.external ? "_blank" : undefined}
                  rel={resume.external ? "noreferrer" : undefined}
                >
                  <Download className="h-4 w-4" />
                  {tNav("resume")}
                </a>
              </Button>
            ) : (
              <Button variant="outline" disabled>
                <Download className="h-4 w-4" />
                {tNav("resume")}
              </Button>
            )}
            {github?.href ? (
              <Button asChild variant="outline">
                <a href={github.href} target="_blank" rel="noreferrer">
                  <Github className="h-4 w-4" />
                  GitHub
                </a>
              </Button>
            ) : null}
            {email?.href ? (
              <Button asChild variant="outline">
                <a href={email.href}>
                  <Mail className="h-4 w-4" />
                  Email
                </a>
              </Button>
            ) : null}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
