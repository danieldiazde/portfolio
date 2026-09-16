# Portfolio production baseline

The original project cards, Writing section, and articles were recovered from
`70e5dc039b9bc2589059e7fc1413361a03a8eba1`, whose rendered structure matched the
public Vercel site. Later local changes had replaced Writing with awards.

## Final behavior

- Homepage order: hero, Education, Experience, Projects, Writing.
- Original project card visuals; real screenshots appear in the drawers at their
  natural aspect ratios and open at full resolution.
- Eight projects, reachable with the carousel on desktop and mobile.
- Compact, text-only Education with scholarship emphasis and a one-time divider
  reveal. English GPA is approximately 3.9/4.0; Spanish is 96.9/100, per the CV.
- Updated bilingual CV content and direct PDF download.
- Shared navigation tracking keeps clicked links active during smooth scrolling,
  releases on manual interruption, and closes the mobile menu after selection.
- English and Spanish document languages and navigation labels match their routes.

## Publication checks

Run lint, type checking, formatting, and the production build. In the browser,
check both languages, mobile layouts, all eight project drawers and images,
Writing routes, education anchors, and navigation during rapid clicks and manual
scrolling. Confirm the public domain serves the new content after deployment;
a successful deployment record alone did not previously prove the domain changed.

See `portfolio-assets.md` for image provenance and reproduction details.
