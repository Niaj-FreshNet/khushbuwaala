// Runs before `npm run build`. Forgets the API answers saved by an earlier build in the same folder.
// Next trusts them while it lists the product pages, then asks the API again while drawing them,
// and one product that fails at that moment stops the build (see src/lib/productPrebuild.ts).
const { rmSync } = require("node:fs");
const { join } = require("node:path");

rmSync(join(process.env.NEXT_DIST_DIR || ".next", "cache", "fetch-cache"), { recursive: true, force: true });
