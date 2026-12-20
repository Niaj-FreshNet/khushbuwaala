import { MetadataRoute } from "next";

const PRIVATE = ["/cart", "/checkout", "/thank-you", "/orders", "/my-account", "/wishlist", "/login", "/sign-up", "/auth", "/review", "/error", "/forgot-password", "/reset-password", "/verify-email"];

// Search results inside the shop (?q=...) are endless and thin: crawlers are kept out of them.
// Filtered and sorted views stay crawlable (they say noindex themselves and their links lead to products).
const SEARCH = ["/*?q=", "/*&q=", "/*?search=", "/*&search="];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            // the same private pages under the Bangla address (/bn/...)
            disallow: ["/api", ...PRIVATE, ...PRIVATE.map((p) => `/bn${p}`), ...SEARCH],
        },
        sitemap: "https://khushbuwaala.com/sitemap.xml",
        host: "https://khushbuwaala.com",
    };
}
