const SVG_NS = "http://www.w3.org/2000/svg";

export const PLATFORM_OPTIONS = [
  { id: "github", label: "GitHub" },
  { id: "x", label: "X / Twitter" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "YouTube" },
  { id: "dribbble", label: "Dribbble" },
  { id: "behance", label: "Behance" },
  { id: "tiktok", label: "TikTok" },
  { id: "discord", label: "Discord" },
  { id: "telegram", label: "Telegram" },
  { id: "email", label: "Email" },
  { id: "website", label: "Website / Portfolio" },
  { id: "custom", label: "Other Link" },
];

const ICON_PATHS = {
  github: [
    "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z",
  ],
  x: [
    "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z",
  ],
  linkedin: [
    "M6.94 8.5a1.56 1.56 0 1 1 0-3.12 1.56 1.56 0 0 1 0 3.12ZM5.6 18.5h2.68V9.87H5.6V18.5Zm4.34-8.63h2.57v1.18h.04a2.82 2.82 0 0 1 2.54-1.39c2.72 0 3.22 1.79 3.22 4.11v4.73h-2.68v-4.19c0-1-.02-2.29-1.39-2.29-1.4 0-1.61 1.09-1.61 2.21v4.27H9.94V9.87Z",
  ],
  instagram: [
    "M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  ],
  youtube: [
    "M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49a2.75 2.75 0 0 0-1.94 1.95C2 8.91 2 12.5 2 12.5s0 3.59.42 5.31a2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95C22 16.09 22 12.5 22 12.5s0-3.59-.42-5.31ZM10 15.5v-6l5.2 3-5.2 3Z",
  ],
  dribbble: [
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.6 4.6a8.02 8.02 0 0 1 1.77 4.65c-.6-.13-2.66-.53-5.2-.15-.16-.38-.32-.77-.5-1.15 2.04-.84 3.43-2.06 3.93-3.35ZM12 4a7.96 7.96 0 0 1 5.14 1.88c-.44 1.07-1.69 2.13-3.57 2.86a35.2 35.2 0 0 0-2.92-4.63c.44-.07.9-.11 1.35-.11ZM8.48 4.82a33.3 33.3 0 0 1 2.9 4.53c-3.04.81-6.17.78-7.3.76A8.03 8.03 0 0 1 8.48 4.82ZM4 12.01v-.2c1.12.02 4.78.08 8.15-.85.15.3.29.6.43.91-3.3 1.01-5.6 3.45-6.77 5.2A7.95 7.95 0 0 1 4 12.01Zm8 7.99a7.96 7.96 0 0 1-4.8-1.6c1.05-1.68 3.2-4.01 6.23-4.96.71 1.86 1.24 3.81 1.51 5.79A7.97 7.97 0 0 1 12 20Zm4.82-1.65a24.8 24.8 0 0 0-1.36-5.26c2.06-.33 3.88-.05 4.44.07a8.02 8.02 0 0 1-3.08 5.19Z",
  ],
  behance: [
    "M8.22 11.4c1.1-.55 1.56-1.43 1.56-2.48 0-2.16-1.63-2.92-3.7-2.92H1v12h5.35c2.28 0 4.02-.95 4.02-3.42 0-1.45-.72-2.68-2.15-3.18ZM3.55 8.1h2.25c1 0 1.62.35 1.62 1.23 0 .87-.62 1.3-1.57 1.3H3.55V8.1Zm2.52 7.8H3.55v-3.2h2.6c1.15 0 1.76.5 1.76 1.57 0 1.15-.68 1.63-1.84 1.63ZM14.65 8.2h4.7V6.8h-4.7v1.4Zm2.45 1.2c-2.68 0-4.4 1.98-4.4 4.45 0 2.58 1.68 4.4 4.4 4.4 2.02 0 3.45-.94 4.05-2.68h-2.15c-.26.64-.9 1.03-1.82 1.03-1.22 0-1.95-.76-2.06-2.05h6.16c.14-2.97-1.25-5.15-4.18-5.15Zm-2 3.55c.14-1.08.84-1.85 1.96-1.85 1.13 0 1.8.77 1.92 1.85H15.1Z",
  ],
  tiktok: [
    "M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.78.12V9.77a5.7 5.7 0 0 0-.78-.05A5.68 5.68 0 1 0 15.54 15.4V9.1a7.35 7.35 0 0 0 4.3 1.38V7.39a4.3 4.3 0 0 1-3.24-1.57Z",
  ],
  discord: [
    "M19.27 5.33A16.5 16.5 0 0 0 15.2 4a11.3 11.3 0 0 0-.52 1.06 15.3 15.3 0 0 0-5.36 0A11.3 11.3 0 0 0 8.8 4a16.5 16.5 0 0 0-4.08 1.33C2.14 9.2 1.44 12.97 1.8 16.7a16.6 16.6 0 0 0 5.01 2.54 12.4 12.4 0 0 0 1.08-1.76 10.6 10.6 0 0 1-1.7-.82l.4-.32a11.8 11.8 0 0 0 10.82 0l.4.32c-.54.33-1.12.6-1.7.82.31.62.67 1.2 1.08 1.76a16.6 16.6 0 0 0 5.01-2.54c.42-4.32-.72-8.06-2.93-11.37ZM8.68 14.37c-.98 0-1.79-.9-1.79-2s.79-2 1.79-2c1 0 1.8.9 1.79 2 0 1.1-.79 2-1.79 2Zm6.64 0c-.98 0-1.79-.9-1.79-2s.79-2 1.79-2c1 0 1.8.9 1.79 2 0 1.1-.79 2-1.79 2Z",
  ],
  telegram: [
    "M20.66 3.72 2.93 10.56c-1.21.49-1.2 1.16-.22 1.46l4.55 1.42 10.54-6.65c.5-.3.95-.14.58.19l-8.54 7.7-.31 4.7c.46 0 .66-.21.92-.46l2.2-2.14 4.58 3.38c.84.47 1.45.23 1.66-.78l3-14.14c.31-1.24-.47-1.8-1.23-1.52Z",
  ],
  email: [
    "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.4l8 4.8 8-4.8V7H4Zm0 2.73V17h16V9.73l-7.49 4.5a1 1 0 0 1-1.02 0L4 9.73Z",
  ],
  website: [
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.93 9h-2.98a15.3 15.3 0 0 0-1.32-5.02A8.03 8.03 0 0 1 18.93 11ZM12 4.04c.83 1.2 1.65 3.63 1.94 6.96h-3.88C10.35 7.67 11.17 5.24 12 4.04ZM5.07 13h2.98c.2 1.8.65 3.55 1.32 5.02A8.03 8.03 0 0 1 5.07 13Zm2.98-2H5.07a8.03 8.03 0 0 1 4.3-5.02A15.3 15.3 0 0 0 8.05 11ZM12 19.96c-.83-1.2-1.65-3.63-1.94-6.96h3.88c-.29 3.33-1.11 5.76-1.94 6.96Zm2.63-1.94c.67-1.47 1.12-3.22 1.32-5.02h2.98a8.03 8.03 0 0 1-4.3 5.02Z",
  ],
  custom: [
    "M10.59 13.41a1.996 1.996 0 0 0 2.82 0l4.24-4.24a2 2 0 1 0-2.83-2.83l-1.41 1.41-1.42-1.41 1.42-1.42a4 4 0 1 1 5.65 5.66l-4.24 4.24a4 4 0 0 1-5.66 0l-.7-.7 1.41-1.42.72.71Zm2.82-2.82a1.996 1.996 0 0 0-2.82 0l-4.24 4.24a2 2 0 1 0 2.83 2.83l1.41-1.41 1.42 1.41-1.42 1.42a4 4 0 1 1-5.65-5.66l4.24-4.24a4 4 0 0 1 5.66 0l.7.7-1.41 1.42-.72-.71Z",
  ],
  chevronRight: ["M9.29 6.71a1 1 0 0 1 1.42 0l4.59 4.58a1 1 0 0 1 0 1.42l-4.59 4.58a1 1 0 1 1-1.42-1.41L13.17 12 9.29 8.12a1 1 0 0 1 0-1.41Z"],
  close: ["M6.7 5.3 12 10.6l5.3-5.3 1.4 1.4-5.3 5.3 5.3 5.3-1.4 1.4-5.3-5.3-5.3 5.3-1.4-1.4 5.3-5.3-5.3-5.3 1.4-1.4Z"],
  external: ["M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42L17.59 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"],
  sliders: ["M4 7h7v2H4V7Zm11 0h5v2h-5V7Zm-2-2a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM4 15h3v2H4v-2Zm7 0h9v2h-9v-2Zm-2-2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"],
  lock: ["M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Zm3 9.73V18h-2v-1.27a2 2 0 1 1 2 0Z"],
  play: ["M8 5.14v14l11-7-11-7Z"],
  pause: ["M6 5h4v14H6V5Zm8 0h4v14h-4V5Z"],
  volume: ["M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77ZM16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02ZM3 9v6h4l5 5V4L7 9H3Z"],
  volumeLow: ["M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02ZM3 9v6h4l5 5V4L7 9H3Z"],
  mute: ["M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63Zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71ZM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3ZM12 4 9.91 6.09 12 8.18V4Z"],
  up: ["M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41Z"],
  down: ["M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41Z"],
  trash: ["M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v8h-2V9Zm4 0h2v8h-2V9ZM6 9h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 9Z"],
  folder: ["M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2Zm0 2 1.41 1.41.59.59H20v10H4V6h6Z"],
  drawer: ["M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v5h16V5H4Zm0 7v7h16v-7H4Zm5-5h6v1.5H9V7Zm0 7.5h6V16H9v-1.5Z"],
  coffee: ["M4 7h13a3 3 0 0 1 0 6h-1.1A5.5 5.5 0 0 1 11 17.5H9A5.5 5.5 0 0 1 3.5 12V7.5A.5.5 0 0 1 4 7Zm12 4h1a1 1 0 0 0 0-2h-1v2ZM3 19h14v1.8H3V19Zm4-16.5c.9 1 .9 2 0 3-.9-1-.9-2 0-3Zm4 0c.9 1 .9 2 0 3-.9-1-.9-2 0-3Z"],
  croissant: ["M4.2 15.8c-.9-2.2.3-5.2 2.8-7.4 2.6-2.3 6.2-3.1 8.8-2 2.4 1 3.8 3.2 4 5.7.1 1.4-.5 2.7-1.6 3.3-1 .5-2.1.3-2.9-.4-.7-.6-1.6-.9-2.6-.7-1.1.2-2.1.9-2.9 1.8-.8.9-1.9 1.5-3.1 1.5-1.2 0-2.1-.7-2.5-1.8Zm4.4-5.4 2.5 3.6 1.3-.9-2.5-3.6-1.3.9Zm4.4-1.5 1.8 3.9 1.4-.7-1.8-3.9-1.4.7Z"],
  bread: ["M5 10.5C5 7.4 8.1 5 12 5s7 2.4 7 5.5c0 1.2-.4 2.2-1 3v4.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18v-4.5c-.6-.8-1-1.8-1-3Zm3.5-.8 2 2.4 1.1-.9-2-2.4-1.1.9Zm4.2 0 2 2.4 1.1-.9-2-2.4-1.1.9Z"],
  cake: ["M12 3.2c1.1 0 2 .9 2 2 0 .5-.2 1-.5 1.3L19.5 10c.3.2.5.6.5 1v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7c0-.4.2-.8.5-1l6-3.5c-.3-.3-.5-.8-.5-1.3 0-1.1.9-2 2-2Zm-6 9.3V14h12v-1.5H6Zm0 3.5v2h12v-2H6Z"],
  coffeeBean: ["M16.9 4.6c2.7 2.1 2.9 6.6.4 10.2-2.5 3.6-6.8 5-9.6 3-2.7-2.1-2.9-6.6-.4-10.2 2.5-3.6 6.8-5 9.6-3Zm-1.2 1.8c-1.1 1.7-1.2 3.3-2.3 5.1-1.1 1.7-2.7 2.8-4.1 4.2.5.4 1.1.6 1.7.7 1.3-1.4 2.8-2.5 3.9-4.1 1.1-1.7 1.3-3.3 2.3-4.9-.4-.4-.9-.8-1.5-1Z"],
  icedCoffee: ["M14.5 2 13 6h5a1 1 0 0 1 1 1v2h-1.2l-1.3 11.2A2 2 0 0 1 14.5 22h-5a2 2 0 0 1-2-1.8L6.2 9H5V7a1 1 0 0 1 1-1h5.3l1.7-4.5 1.5.5ZM8.2 9l1 9h5.6l1-9H8.2Z"],
  terminal: ["M4 6.5 9.5 12 4 17.5l1.4 1.4L12.3 12 5.4 5.1 4 6.5Zm8 10.5h8v2h-8v-2Z"],
  prompt: ["M6.5 5.5 13 12l-6.5 6.5 1.5 1.5L16 12 8 4 6.5 5.5Z"],
  code: ["M8.7 16.6 4.1 12l4.6-4.6L7.3 6l-6 6 6 6 1.4-1.4Zm6.6 0 4.6-4.6-4.6-4.6L16.7 6l6 6-6 6-1.4-1.4Zm-2.1 2.2-1.9-.5 2.6-12.6 1.9.5-2.6 12.6Z"],
  arrowUpRight: ["M7 17 16.2 7.8H9V6h10v10h-1.8V8.8L8 18 7 17Z"],
  mapPin: ["M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"],
};

export function createIcon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");

  const paths = ICON_PATHS[name] || ICON_PATHS.custom;
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

// Stroke-style inline SVGs (stroke="currentColor", stroke-width="2", round cap/join) for footer social links
const STROKE_SOCIAL_SHAPES = {
  github: [
    ["path", { d: "M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" }],
  ],
  x: [
    ["path", { d: "M4 4l16 16" }],
    ["path", { d: "M20 4L4 20" }],
  ],
  linkedin: [
    ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }],
    ["path", { d: "M8 11v5" }],
    ["path", { d: "M8 8v.01" }],
    ["path", { d: "M12 16v-5" }],
    ["path", { d: "M16 16v-3a2 2 0 0 0-4 0" }],
  ],
  website: [
    ["circle", { cx: "12", cy: "12", r: "9" }],
    ["path", { d: "M3 12h18" }],
    ["path", { d: "M12 3a14 14 0 0 1 0 18" }],
    ["path", { d: "M12 3a14 14 0 0 0 0 18" }],
  ],
  email: [
    ["rect", { x: "3", y: "5", width: "18", height: "14", rx: "2" }],
    ["path", { d: "M3 7l9 6 9-6" }],
  ],
  instagram: [
    ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "5" }],
    ["circle", { cx: "12", cy: "12", r: "4" }],
    ["path", { d: "M17.5 6.5h.01" }],
  ],
  youtube: [
    ["rect", { x: "2.5", y: "5.5", width: "19", height: "13", rx: "3" }],
    ["polygon", { points: "10 9.5 15 12 10 14.5 10 9.5" }],
  ],
  dribbble: [
    ["circle", { cx: "12", cy: "12", r: "9" }],
    ["path", { d: "M8.6 3.7c3 4 5.2 8.7 6.3 15.8" }],
    ["path", { d: "M3.6 10.6c5.3.2 10.1-.8 14.2-3.4" }],
    ["path", { d: "M5.5 18.2c2.9-3.9 7.2-5.7 15.3-5.1" }],
  ],
  behance: [
    ["path", { d: "M3 18V6h4.5a2.5 2.5 0 0 1 0 5H3m0 0h5a2.5 2.5 0 0 1 0 5H3" }],
    ["path", { d: "M14 13h7a3.5 3.5 0 1 0-1.2 2.7" }],
    ["path", { d: "M15 7h5" }],
  ],
  tiktok: [
    ["path", { d: "M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" }],
  ],
  discord: [
    ["path", { d: "M8.5 7.5a11 11 0 0 1 7 0l1.5 1.5c1.2 2.3 1.5 5 1 7.5l-2.5 1.5-1.2-1.5a9 9 0 0 1-4.6 0L8.5 18 6 16.5c-.5-2.5-.2-5.2 1-7.5l1.5-1.5Z" }],
    ["path", { d: "M9.5 12.5h.01M14.5 12.5h.01" }],
  ],
  telegram: [
    ["path", { d: "M21 4 3 11l6 2.5L19 6l-7.5 8.5V20l3.5-3.5L19 19l2-15Z" }],
  ],
  custom: [
    ["path", { d: "M10 13a5 5 0 0 0 7.1 0l2.1-2.1a5 5 0 0 0-7.1-7.1L10.5 5.4" }],
    ["path", { d: "M14 11a5 5 0 0 0-7.1 0L4.8 13.1a5 5 0 0 0 7.1 7.1l1.6-1.6" }],
  ],
};

export function createStrokeSocialIcon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const shapes = STROKE_SOCIAL_SHAPES[name] || STROKE_SOCIAL_SHAPES.custom;
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  }
  return svg;
}

// Clean stroke-style tech stack icons matched by tool name or category
const TECH_SHAPES = {
  gear: [
    ["circle", { cx: "12", cy: "12", r: "3.2" }],
    ["path", { d: "M12 2.5v2.3M12 19.2v2.3M4.2 7.5l2 1.1M17.8 15.4l2 1.1M4.2 16.5l2-1.1M17.8 8.6l2-1.1" }],
    ["circle", { cx: "12", cy: "12", r: "7.2" }],
  ],
  server: [
    ["rect", { x: "3", y: "4", width: "18", height: "6", rx: "2" }],
    ["rect", { x: "3", y: "14", width: "18", height: "6", rx: "2" }],
    ["path", { d: "M7 7h.01M7 17h.01M11 7h6M11 17h6" }],
  ],
  database: [
    ["ellipse", { cx: "12", cy: "5.5", rx: "8", ry: "3" }],
    ["path", { d: "M4 5.5v13c0 1.66 3.58 3 8 3s8-1.34 8-3v-13" }],
    ["path", { d: "M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" }],
  ],
  layout: [
    ["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }],
    ["path", { d: "M3 9h18M9 9v11" }],
  ],
  code: [
    ["path", { d: "M8 8 4 12l4 4" }],
    ["path", { d: "M16 8l4 4-4 4" }],
    ["path", { d: "M13.5 5.5 10.5 18.5" }],
  ],
  box: [
    ["path", { d: "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" }],
    ["path", { d: "M12 12 4 7.5M12 12l8-4.5M12 12v9" }],
  ],
  terminal: [
    ["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }],
    ["path", { d: "M7 9.5 10 12l-3 2.5M12.5 14.5h4.5" }],
  ],
  bolt: [
    ["path", { d: "M13 2 4.5 13H12l-1 9 8.5-11H12l1-9Z" }],
  ],
  layers: [
    ["path", { d: "M12 3 3 8l9 5 9-5-9-5Z" }],
    ["path", { d: "M3 12.5 12 17.5l9-5" }],
    ["path", { d: "M3 17 12 22l9-5" }],
  ],
  git: [
    ["circle", { cx: "6", cy: "6", r: "2.5" }],
    ["circle", { cx: "18", cy: "6", r: "2.5" }],
    ["circle", { cx: "12", cy: "18", r: "2.5" }],
    ["path", { d: "M6 8.5V11a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8.5M12 14v1.5" }],
  ],
  cloud: [
    ["path", { d: "M7 18h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.5 4.2 4.2 0 0 0 7 18Z" }],
  ],
  wrench: [
    ["path", { d: "M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-3-3 2.3-2.3Z" }],
  ],
  cpu: [
    ["rect", { x: "6", y: "6", width: "12", height: "12", rx: "2" }],
    ["rect", { x: "9.5", y: "9.5", width: "5", height: "5" }],
    ["path", { d: "M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" }],
  ],
  globe: [
    ["circle", { cx: "12", cy: "12", r: "9" }],
    ["path", { d: "M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" }],
  ],
  shield: [
    ["path", { d: "M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" }],
    ["path", { d: "m9.5 12 1.8 1.8 3.5-3.6" }],
  ],
};

export const TECH_ICON_OPTIONS = [
  { id: "auto", label: "Auto (match logo by name)" },
  { id: "html5", label: "HTML5" },
  { id: "css", label: "CSS3" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "react", label: "React" },
  { id: "nextdotjs", label: "Next.js" },
  { id: "vuedotjs", label: "Vue.js" },
  { id: "svelte", label: "Svelte" },
  { id: "astro", label: "Astro" },
  { id: "tailwindcss", label: "Tailwind CSS" },
  { id: "rust", label: "Rust / Cargo" },
  { id: "go", label: "Go (Golang)" },
  { id: "python", label: "Python" },
  { id: "nodedotjs", label: "Node.js" },
  { id: "bun", label: "Bun" },
  { id: "php", label: "PHP" },
  { id: "laravel", label: "Laravel" },
  { id: "cplusplus", label: "C++" },
  { id: "c", label: "C" },
  { id: "openjdk", label: "Java" },
  { id: "kotlin", label: "Kotlin" },
  { id: "flutter", label: "Flutter" },
  { id: "sqlite", label: "SQLite" },
  { id: "postgresql", label: "PostgreSQL" },
  { id: "mysql", label: "MySQL" },
  { id: "mongodb", label: "MongoDB" },
  { id: "redis", label: "Redis" },
  { id: "prisma", label: "Prisma" },
  { id: "graphql", label: "GraphQL" },
  { id: "vite", label: "Vite" },
  { id: "webpack", label: "Webpack" },
  { id: "cmake", label: "CMake" },
  { id: "gradle", label: "Gradle" },
  { id: "docker", label: "Docker" },
  { id: "kubernetes", label: "Kubernetes" },
  { id: "linux", label: "Linux" },
  { id: "ubuntu", label: "Ubuntu" },
  { id: "nginx", label: "Nginx" },
  { id: "cloudflare", label: "Cloudflare" },
  { id: "git", label: "Git" },
  { id: "github", label: "GitHub" },
  { id: "jenkins", label: "Jenkins" },
  { id: "figma", label: "Figma" },
];

// Official brand logos whose default color is near-black get a light tint for dark-theme legibility
const DARK_BRAND_SLUGS = new Set([
  "rust",
  "nextdotjs",
  "github",
  "linux",
  "express",
  "vercel",
  "prisma",
  "flask",
  "bun",
  "openjdk",
  "astro",
  "markdown",
]);

const BRAND_MATCHERS = [
  [/\b(html5?|html\s*&\s*css)\b/, "html5"],
  [/\b(css3?|scss|sass)\b/, "css"],
  [/\b(typescript|ts)\b/, "typescript"],
  [/\b(javascript|js)\b/, "javascript"],
  [/\b(next\.?js|nextjs)\b/, "nextdotjs"],
  [/\b(react|reactjs)\b/, "react"],
  [/\b(vue\.?js|vuejs|vue)\b/, "vuedotjs"],
  [/\b(svelte|sveltekit)\b/, "svelte"],
  [/\b(astro)\b/, "astro"],
  [/\b(tailwind|tailwindcss)\b/, "tailwindcss"],
  [/\b(rust|cargo|axum|actix)\b/, "rust"],
  [/\b(golang|go)\b/, "go"],
  [/\b(python|py|fastapi|django)\b/, "python"],
  [/\b(node\.?js|nodejs|node)\b/, "nodedotjs"],
  [/\b(bun)\b/, "bun"],
  [/\b(laravel)\b/, "laravel"],
  [/\b(php)\b/, "php"],
  [/\b(c\+\+|cpp)\b/, "cplusplus"],
  [/\b(java|spring)\b/, "openjdk"],
  [/\b(kotlin)\b/, "kotlin"],
  [/\b(flutter|dart)\b/, "flutter"],
  [/\b(sqlite)\b/, "sqlite"],
  [/\b(postgres|postgresql)\b/, "postgresql"],
  [/\b(mysql|mariadb)\b/, "mysql"],
  [/\b(mongo|mongodb)\b/, "mongodb"],
  [/\b(redis)\b/, "redis"],
  [/\b(prisma)\b/, "prisma"],
  [/\b(graphql)\b/, "graphql"],
  [/\b(vite)\b/, "vite"],
  [/\b(webpack)\b/, "webpack"],
  [/\b(cmake)\b/, "cmake"],
  [/\b(gradle)\b/, "gradle"],
  [/\b(docker|podman)\b/, "docker"],
  [/\b(kubernetes|k8s)\b/, "kubernetes"],
  [/\b(ubuntu)\b/, "ubuntu"],
  [/\b(linux|bash|shell)\b/, "linux"],
  [/\b(nginx)\b/, "nginx"],
  [/\b(cloudflare)\b/, "cloudflare"],
  [/\b(github)\b/, "github"],
  [/\b(git)\b/, "git"],
  [/\b(jenkins)\b/, "jenkins"],
  [/\b(figma)\b/, "figma"],
];

function resolveBrandSlug(name = "", explicitIcon = "") {
  const cleanExplicit = (explicitIcon || "").trim().toLowerCase();
  if (cleanExplicit && cleanExplicit !== "auto" && !TECH_SHAPES[cleanExplicit]) {
    if (/^[a-z0-9]+$/.test(cleanExplicit)) return cleanExplicit;
  }
  const lower = (name || "").trim().toLowerCase();
  for (const [pattern, slug] of BRAND_MATCHERS) {
    if (pattern.test(lower)) return slug;
  }
  return null;
}

function createFallbackTechSvg(name = "", category = "", explicitIcon = "") {
  const n = name.toLowerCase();
  const c = category.toLowerCase();

  let key = explicitIcon && TECH_SHAPES[explicitIcon] ? explicitIcon : "";
  if (!key) {
    key = "code";
    if (n.includes("rust") || n.includes("cargo")) key = "gear";
    else if (n.includes("vite") || n.includes("bun")) key = "bolt";
    else if (n.includes("docker") || n.includes("make")) key = "box";
    else if (n.includes("sql") || n.includes("db")) key = "database";
    else if (n.includes("linux") || n.includes("cli")) key = "terminal";
    else if (n.includes("git") || n.includes("ci")) key = "git";
    else if (n.includes("cloud") || n.includes("nginx")) key = "cloud";
    else if (n.includes("siem") || n.includes("sec")) key = "shield";
    else if (c.includes("front") || c.includes("ui")) key = "layout";
    else if (c.includes("back") || c.includes("server")) key = "server";
    else if (c.includes("build") || c.includes("tool")) key = "wrench";
    else if (c.includes("data")) key = "database";
    else if (c.includes("infra") || c.includes("devops")) key = "cloud";
  }

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  for (const [tag, attrs] of TECH_SHAPES[key]) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  }
  return svg;
}

const brandPathCache = new Map();
const brandFetchInflight = new Map();

function loadBrandPaths(slug) {
  if (brandPathCache.has(slug)) {
    return Promise.resolve(brandPathCache.get(slug));
  }
  try {
    const cached = sessionStorage.getItem(`cmn_si_${slug}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        brandPathCache.set(slug, parsed);
        return Promise.resolve(parsed);
      }
    }
  } catch {
    // ignore storage errors
  }

  if (brandFetchInflight.has(slug)) {
    return brandFetchInflight.get(slug);
  }

  const req = fetch(`https://cdn.simpleicons.org/${slug}`)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error("fetch failed"))))
    .then((svgText) => {
      const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
      const ds = Array.from(doc.querySelectorAll("path"))
        .map((p) => p.getAttribute("d"))
        .filter((d) => typeof d === "string" && d.trim().length > 0);
      if (ds.length === 0) throw new Error("empty svg");
      brandPathCache.set(slug, ds);
      try {
        sessionStorage.setItem(`cmn_si_${slug}`, JSON.stringify(ds));
      } catch {
        // ignore quota errors
      }
      return ds;
    })
    .finally(() => {
      brandFetchInflight.delete(slug);
    });

  brandFetchInflight.set(slug, req);
  return req;
}

function populateNeonSvg(svg, paths) {
  svg.replaceChildren();
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
}

export function createTechIcon(name = "", category = "", explicitIcon = "") {
  const slug = resolveBrandSlug(name, explicitIcon);
  if (slug) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "tech-logo-svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.15");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    if (brandPathCache.has(slug)) {
      populateNeonSvg(svg, brandPathCache.get(slug));
    } else {
      loadBrandPaths(slug)
        .then((ds) => populateNeonSvg(svg, ds))
        .catch(() => {
          svg.replaceWith(createFallbackTechSvg(name, category, explicitIcon));
        });
    }
    return svg;
  }
  return createFallbackTechSvg(name, category, explicitIcon);
}
