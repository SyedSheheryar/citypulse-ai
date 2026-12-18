import type { Config } from "tailwindcss";
/* Civic Calm tokens. pulse = teal family (600 #0f766e, 900 #0b2e2b);
   amber2 = single primary-action amber. Existing class names unchanged. */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      pulse: {50:"#f0f6f3",100:"#e0ede6",200:"#bcd8cc",300:"#8fbfa9",400:"#4da58c",500:"#178a7a",600:"#0f766e",700:"#115e59",800:"#0d3d38",900:"#0b2e2b"},
      amber2: "#f59e0b", cream: "#faf8f4", line: "#e7e2d9",
    },
    boxShadow: { calm: "0 1px 2px rgba(11,46,43,0.05), 0 8px 24px -16px rgba(11,46,43,0.18)" },
    fontFamily: { sans: ["system-ui","-apple-system","Segoe UI","Roboto","sans-serif"] },
  } },
  plugins: [],
};
export default config;
