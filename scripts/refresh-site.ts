import { config } from "dotenv";
import { refreshLiveSite } from "../lib/cache/refresh-live";

/** Rebuild the live site's saved pages after changing the live database by hand: npx tsx scripts/refresh-site.ts */
config({ path: ".env.local", quiet: true });
refreshLiveSite().then((ok) => process.exit(ok ? 0 : 1));
