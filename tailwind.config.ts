import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    pulse: {50:"#ecfdf5",100:"#d1fae5",200:"#a7f3d0",300:"#6ee7b7",400:"#34d399",500:"#0d9488",600:"#0f766e",700:"#115e59",800:"#134e4a",900:"#0b2e2b"},
    amber2: "#f59e0b"
  }, fontFamily: { sans: ["system-ui","-apple-system","Segoe UI","Roboto","sans-serif"] } } },
  plugins: [],
};
export default config;
