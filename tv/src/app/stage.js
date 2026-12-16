export const W = 1920;
export const H = 1080;

export const TYPE = '"IBM Plex Mono", "Courier New", monospace';

const THEMES = {
  black: {
    ground: "#0b0b0c",
    word: "#ffffff",
    no: "#e5413f",
    accent: "#e5413f",
    eyeBody: "#0b0b0c",
    eyeLine: "#e6e9ee",
    iris: "#e6e9ee",
    pupil: "#e5413f",
    number: "#ffffff",
    tagLight: "#d4d4d8",
    tagDark: "#38383c",
    plate: "#ece7da",
    code: "#b3241c",
    small: "#ece7da",
    dark: "#000000",
    shade: 1,
    fade: 0.42,
    font: 'Inter, "Helvetica Neue", Arial, sans-serif',
    weight: 900,
    size: 108,
    lift: 0.04,
  },
  red: {
    ground: "#bf221b",
    word: "#f3ead6",
    no: "#0d0b0a",
    accent: "#0d0b0a",
    eyeBody: "#0d0b0a",
    eyeLine: "#f3ead6",
    iris: "#f3ead6",
    pupil: "#bf221b",
    number: "#f3ead6",
    tagLight: "#f3ead6",
    tagDark: "#3a0f0c",
    plate: "#f3ead6",
    code: "#0d0b0a",
    small: "#f3ead6",
    dark: "#2a0504",
    shade: 0.85,
    fade: 0.72,
    font: 'Anton, Impact, "Arial Narrow", sans-serif',
    weight: 400,
    size: 142,
    lift: 0.15,
  },
  paper: {
    ground: "#e9e1cb",
    word: "#15130f",
    no: "#c1261c",
    accent: "#c1261c",
    eyeBody: "#15130f",
    eyeLine: "#15130f",
    iris: "#f3edda",
    pupil: "#c1261c",
    number: "#15130f",
    tagLight: "#bdb39b",
    tagDark: "#2a2622",
    plate: "#f6f1e2",
    code: "#a5281f",
    small: "#15130f",
    dark: "#1b140b",
    shade: 0.8,
    fade: 0.6,
    font: 'Anton, Impact, "Arial Narrow", sans-serif',
    weight: 400,
    size: 142,
    lift: 0.15,
  },
};
const DEFAULT = "paper";

export const T =
  THEMES[new URLSearchParams(location.search).get("theme")] || THEMES[DEFAULT];

export const rgba = (hex, a) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
export const mixHex = (a, b, t) =>
  "#" +
  [1, 3, 5]
    .map((i) => {
      const x = parseInt(a.slice(i, i + 2), 16);
      const y = parseInt(b.slice(i, i + 2), 16);
      return Math.round(x + (y - x) * t)
        .toString(16)
        .padStart(2, "0");
    })
    .join("");
