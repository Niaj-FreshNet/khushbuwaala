import { MetadataRoute } from "next";

const PRIVATE = ["/cart", "/checkout", "/thank-you", "/orders", "/my-account", "/wishlist", "/login", "/sign-up", "/auth"];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            // the same private pages under the Bangla address (/bn/...)
            disallow: ["/api", ...PRIVATE, ...PRIVATE.map((p) => `/bn${p}`)],
        },
        sitemap: "https://khushbuwaala.com/sitemap.xml",
    };
}
