import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15171a",
        paper: "#f7f4ee",
        mint: "#0f8f72",
        coral: "#d45543",
        brass: "#b8872d"
      }
    }
  },
  plugins: []
};

export default config;
