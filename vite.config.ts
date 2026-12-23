import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: "invest-support-materials",
      apply: "build",
      generateBundle() {
        for (const lang of ["RU", "EN"]) {
          const dir = `output/telegram/Invest-Support/${lang}`;
          for (const [kind, ext] of [["Case", "pdf"], ["Demo", "mp4"]]) {
            this.emitFile({
              type: "asset",
              fileName: `${kind.toLowerCase()}-${lang.toLowerCase()}.${ext}`,
              source: readFileSync(`${dir}/Invest-Support-${kind}-${lang}.${ext}`),
            });
          }
        }
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
