import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#101820",
        field: "#17212b",
        score: "#20c997",
        gold: "#f6c453"
      },
      boxShadow: {
        panel: "0 18px 50px rgba(0, 0, 0, 0.16)"
      }
    }
  },
  plugins: []
};

export default config;
