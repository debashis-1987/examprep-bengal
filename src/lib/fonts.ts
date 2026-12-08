import localFont from "next/font/local";

/**
 * Bengali face, served from this repository.
 *
 * It used to come from `next/font/google`, which fetches the TTF from Google at BUILD time. That
 * turned every CI run and every production deploy into a coin flip: when the fetch fails the build
 * dies with `An error occurred in next/font … Cannot read properties of null (reading '1')`, which
 * looks like a code defect and is not. Vendoring the two weights removes the network from the build
 * path entirely, and it also means no request to Google from a visitor's browser.
 *
 * Only Regular and Bold are vendored on purpose; 500/600/800 render as synthesised weights.
 * The files are subsetted woff2 (Bengali block + Latin + the punctuation we actually print): 144 KB
 * of TTF became 50 KB per weight, which matters on a 3G connection in a district town.
 */
export const notoSansBengali = localFont({
  src: [
    { path: "../fonts/NotoSansBengali-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/NotoSansBengali-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-noto-bengali",
  fallback: ["system-ui", "sans-serif"],
});
