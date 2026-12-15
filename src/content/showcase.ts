export type ShowcaseItem = {
  title: string;
  /** Shown in capitals under the title. */
  tagline: string;
  /** Opens in a new tab. Leave out while a project is not ready to show. */
  href?: string;
  /** Banner image; leave out for the soft placeholder panel. */
  image?: string;
  /** CSS object-position for cropping the image to the wide banner. */
  focus?: string;
  /** The artwork's credit, shown small on the banner (all public domain). */
  credit?: string;
};

/** The Projects list on the home page, in order. */
export const showcase: ShowcaseItem[] = [
  {
    title: "Archer",
    tagline: "S&P 500 volatility forecasting system",
    href: "https://github.com/danieldiazde/archer",
    image: "/images/projects/archer-art.jpg",
    focus: "50% 45%",
    credit: "N. C. Wyeth, The Passing of Robin Hood, 1917",
  },
  {
    title: "In the works",
    tagline: "A Swift Student Challenge 2027 entry",
    image: "/images/projects/works-art.jpg",
    focus: "60% 55%",
    credit: "Utagawa Hiroshige, Swallow Dance",
  },
  {
    title: "Irongrad",
    tagline: "Deep learning framework in C++20",
    href: "https://github.com/danieldiazde/irongrad",
    image: "/images/projects/irongrad-art.jpg",
    focus: "50% 55%",
    credit: "Adolph Menzel, The Iron Rolling Mill, 1875",
  },
];
