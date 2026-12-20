import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { breadcrumbLd, ldJson, storeLd } from "@/lib/structuredData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "@/i18n/client";

export const metadata: Metadata = {
  title: "Showroom in Dhaka (South Banasree)",
  // the page is English only: the Bangla address points to this one
  alternates: { canonical: "https://khushbuwaala.com/stores" },
  description: "Visit the Khushbuwaala showroom in Dhaka: Shop G/138, Eastern Banabithi Shopping Complex, South Banasree, Khilgaon. Open every day, 10 AM to 10 PM.",
  openGraph: {
    title: "Khushbuwaala showroom in Dhaka (South Banasree)",
    description: "Shop G/138, Eastern Banabithi Shopping Complex, South Banasree, Khilgaon, Dhaka. Open every day, 10 AM to 10 PM.",
    url: "https://khushbuwaala.com/stores",
    type: "website",
    siteName: siteConfig.name,
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: "Khushbuwaala perfume oils and attars" }],
  },
};

export default function StoresPage() {
  const stores = [
    {
      name: "Flagship Showroom",
      address: "Shop-G/138, Eastern Banabithi Shopping Complex, South Banasree, Khilgaon, Dhaka-1219",
      phone: "+8801777152588",
      hours: "10:00 AM – 10:00 PM (Daily)",
      mapLink: "https://maps.app.goo.gl/kEXvaRHQ46CbRh7f7", // Replace with real Google Maps link
    },
    // Add more stores if available
  ];

  return (
    <>
      {/* the showroom for search engines (a <Head> here never reached the page) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(storeLd()) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd([{ name: "Home", href: "/" }, { name: "Store locator", href: "/stores" }], "en")) }}
      />
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-4">Find Us</Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 mb-3">Our showroom</h1>
            <p className="text-base text-gray-600">Smell the collection in person at our showroom in Dhaka.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {stores.map((store, index) => (
              <Card key={index} className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-emerald-700" />
                    {store.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-gray-700">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                    <p className="text-sm">{store.address}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-500" />
                    <a href={`tel:${store.phone}`} className="text-sm font-medium text-emerald-700 hover:underline">{store.phone}</a>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <p className="text-sm">{store.hours}</p>
                  </div>
                  <Button variant="outline" asChild className="w-full">
                    <a href={store.mapLink} target="_blank" rel="noopener noreferrer">Get Directions</a>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-8">
            <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}