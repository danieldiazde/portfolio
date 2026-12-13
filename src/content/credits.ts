export type PhotoCredit = {
  title: string;
  author: string;
  /** Page where the photo is published. */
  sourceUrl: string;
  license: string;
  licenseUrl: string;
};

/** Photos used on the site, with what their licenses ask us to show. */
export const photoCredits = {
  pittsburgh: {
    title: "Pittsburgh skyline panorama at night",
    author: "Dllu",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Pittsburgh_skyline_panorama_at_night.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  "mexico-city": {
    title: "Mexico City's sky: the Ángel de la Independencia at dusk (2024)",
    author: "Eneas De Troya",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Mexico_City_8_Feb_2024_-_Flickr_themed_sky.jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
  "tec-rectoria": {
    title: "Rectoría y CETEC - Campus Monterrey (ITESM)",
    author: "LordSpencer507",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Rector%C3%ADa_y_CETEC_-_Campus_Monterrey_(ITESM).jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
} satisfies Record<string, PhotoCredit>;

export type PhotoId = keyof typeof photoCredits;
export type CityId = Exclude<PhotoId, "tec-rectoria">;
