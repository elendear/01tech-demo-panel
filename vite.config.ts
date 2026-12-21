import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const materials = ["case.pdf", "case-en.pdf", "demo.mp4"];

export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: "public-case-materials",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const fileName = materials.find((name) => req.url === "/" + name);
          if (fileName) req.url = "/output/telegram/01tech-support-" + fileName;
          next();
        });
      },
      generateBundle() {
        // Publish only the listed recruiter files, keeping their public URLs stable.
        for (const fileName of materials) {
          const file = new URL(
            `./output/telegram/01tech-support-${fileName}`,
            import.meta.url,
          );
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(file),
          });
        }
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
