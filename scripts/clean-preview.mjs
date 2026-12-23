// The Vite plugin emits local preview bindings in dist/server. The local
// launcher reads the original file directly, so no build needs this copy.
import { rmSync } from "node:fs";
rmSync("dist/server/.dev.vars", { force: true });
