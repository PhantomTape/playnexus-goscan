import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        prism: ["system-ui", "ui-sans-serif", "Inter", "sans-serif"],
      },
      colors: {
        prism: {
          cyan: "#22f7ff",
          teal: "#14f4d1",
          indigo: "#4f46e5",
          violet: "#8b5cf6",
          magenta: "#db2777",
          amber: "#fbbf24",
          void: "#020617",
        },
      },
      backgroundImage: {
        "prism-field":
          "radial-gradient(circle at 0% 0%, rgba(56,189,248,0.4), transparent 55%), radial-gradient(circle at 100% 0%, rgba(139,92,246,0.45), transparent 55%), radial-gradient(circle at 0% 100%, rgba(251,191,36,0.35), transparent 60%), radial-gradient(circle at 100% 100%, rgba(219,39,119,0.38), transparent 60%)",
      },
      boxShadow: {
        "prism-soft":
          "0 0 48px rgba(56,189,248,0.7), 0 0 96px rgba(139,92,246,0.6)",
      },
      keyframes: {
        "prism-orbit": {
          "0%, 100%": {
            transform: "translate3d(-10px, 6px, 0) rotateX(10deg)",
          },
          "50%": {
            transform: "translate3d(10px, -8px, 0) rotateX(-8deg)",
          },
        },
        "prism-glow": {
          "0%, 100%": { opacity: 0.7, filter: "blur(18px)" },
          "50%": { opacity: 1, filter: "blur(26px)" },
        },
        "prism-scan": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "prism-orbit": "prism-orbit 26s ease-in-out infinite",
        "prism-glow": "prism-glow 20s ease-in-out infinite",
        "prism-scan": "prism-scan 3s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;


