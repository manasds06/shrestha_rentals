import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        surface: "#FAFAFA",
        muted: "#F5F5F5",
        border: "#E5E5E5",
        accent: "#737373",
        foreground: "#1A1A1A",
        "foreground-muted": "#404040",
      },
    },
  },
  plugins: [],
};

export default config;
