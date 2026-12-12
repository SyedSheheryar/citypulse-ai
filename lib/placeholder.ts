import { categoryById } from "./constants";
/** Generated placeholder graphic for seeded sample issues.
 *  Deliberately NOT a photograph; labelled SAMPLE. */
export function samplePhoto(category: string, label: string): string {
  const c = categoryById(category);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">
<rect width="640" height="400" fill="${c.color}"/>
<rect y="300" width="640" height="100" fill="#0b2e2b" opacity="0.85"/>
<text x="320" y="185" font-size="110" text-anchor="middle">${c.icon}</text>
<text x="320" y="345" font-family="sans-serif" font-size="26" font-weight="bold" fill="#ffffff" text-anchor="middle">${label}</text>
<text x="320" y="378" font-family="sans-serif" font-size="17" fill="#a7f3d0" text-anchor="middle">SAMPLE / SIMULATED DATA — placeholder graphic, not a photo</text>
</svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
