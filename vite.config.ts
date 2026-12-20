import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: "public-case-materials",
      apply: "build",
      generateBundle() {
        // Publish only the two recruiter files, keeping their public URLs stable.
        for (const fileName of ["case.pdf", "demo.mp4"]) {
          const file = new URL(`./output/telegram/01tech-support-${fileName}`, import.meta.url);
          this.emitFile({ type: "asset", fileName, source: readFileSync(file) });
        }
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
