import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [{
        postcssPlugin: "rafeeq-dark-palette",
        Declaration(declaration) {
          const property = declaration.prop;
          const background = /^(background|background-color)$/.test(property);
          const border = /^(border|outline)/.test(property);
          if (!(background || border || property === "color")) return;
          const original = declaration.value;
          if (original.includes("var(--rafeeq-") || original.includes("url(")) return;
          if (background && /^white$/i.test(original)) {
            declaration.value = "var(--rafeeq-surface,white)";
            return;
          }
          const themed = (literal: string, rgb: number[]) => {
            const [r,g,b] = rgb;
            const lightness = (Math.max(...rgb) + Math.min(...rgb)) / 2;
            const token = background ? lightness > 215 ? (lightness > 244 ? "surface" : "raised") : null
              : border ? lightness > 170 ? "border" : null
              : lightness < 195 ? (r > g * 1.15 && g > b * 1.12 ? "accent" : lightness < 100 ? "ink" : "muted") : null;
            return token ? `var(--rafeeq-${token},${literal})` : literal;
          };
          declaration.value = original.replace(
            /rgb\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/[^)]*)?\)|#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![0-9a-f])/gi,
            (literal, r, g, b, hex) => {
              if (!hex) return themed(literal, [Number(r), Number(g), Number(b)]);
              if (hex.length === 4 || hex.length === 8) return literal;
              const full = hex.length === 3 ? [...hex].map(c => c + c).join("") : hex;
              return themed(literal, full.match(/../g)!.map(c => parseInt(c, 16)));
            },
          );
        },
      }],
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    testTimeout: 15_000,
  },
});

