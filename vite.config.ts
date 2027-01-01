import { defineConfig } from "vite";
export default defineConfig({
  base: "/specdelta/",
  build: { license: { fileName: "third-party-licenses.md" } },
});
