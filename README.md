# Daniel Diaz de Leon

Personal site, live at [danieldiazdeleon.vercel.app](https://danieldiazdeleon.vercel.app).

One page: a diffusion-model hero (the name forms out of noise, then a 3D model
generates shapes), then Experience, Projects, Education and a footer.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and three.js
(through React Three Fiber). Deployed on Vercel: every push to `main` goes live.

## Run it

```bash
pnpm install
pnpm dev         # http://localhost:3000
pnpm build       # production build
pnpm lint
pnpm typecheck
pnpm format      # Prettier check
```

## Where things are

- `src/content/`: everything the page says. Jobs in `experience.ts`, projects in
  `showcase.ts`, school in `education.ts`, links in `socials.ts` and
  `resumes.ts`, title and description in `site.ts`, photo credits in
  `credits.ts`.
- `src/components/hero/`: the diffusion hero.
- `src/components/site/`: the menu, the sections and the footer.
- `public/images/`: photos and the share image. Each city photo is saved at four
  widths (1280 to 3840px), and the site picks one to suit the screen.
- `scripts/trace-outlines.py`: traces the city outlines drawn over the photos,
  into `src/content/outlines/`.

## Settings

All optional (see `.env.example`). Unset, each falls back to its value in
`src/content/`:

- `NEXT_PUBLIC_SITE_URL`: the site's address, for metadata, sitemap and share
  previews.
- `NEXT_PUBLIC_RESUME_URL`: where the CV link goes (the Google Drive folder by
  default).
- `NEXT_PUBLIC_EMAIL`, `NEXT_PUBLIC_LINKEDIN_URL`, `NEXT_PUBLIC_GITHUB_USERNAME`:
  contact links.
