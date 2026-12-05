import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";

export const poppins = loadPoppins("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["latin"],
}).fontFamily;

export const anton = loadAnton("normal", {
  weights: ["400"],
  subsets: ["latin"],
}).fontFamily;

export const colors = {
  purple: "#7a62e8",
  purpleSoft: "#ece8fd",
  ink: "#171717",
  black: "#000000",
  white: "#ffffff",
  muted: "#5c5c66",
  mutedOnDark: "#b4b4bf",
};
