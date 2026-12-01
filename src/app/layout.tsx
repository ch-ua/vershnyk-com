import "./globals.css";
import SiteFooter from "./components/SiteFooter";
import {Analytics} from "@vercel/analytics/next";
import GoogleAdsTracking from "./components/GoogleAdsTracking";
import type {Metadata} from "next";
const baseUrl="https://www.vershnyk.com";
export const metadata:Metadata={
 metadataBase:new URL(baseUrl),
 title:"VERSHNYK | Handwerker in Memmingen – Montage, Trockenbau, Garten",
 description:"Handwerker aus Memmingen: Küchen- und Möbelmontage, Zaunmontage, Trockenbau, Spachteln, Renovierung und Gartenarbeiten im Allgäu. 48 € netto pro Stunde.",
 alternates:{canonical:"/"},
 openGraph:{type:"website",locale:"de_DE",siteName:"VERSHNYK",title:"VERSHNYK | Handwerk & Montage in Memmingen",description:"Küchen- und Möbelmontage, Zaunmontage, Trockenbau, Renovierung und Gartenarbeiten im Allgäu."}
};
const jsonLd={
 "@context":"https://schema.org",
 "@type":"HomeAndConstructionBusiness",
 "@id":baseUrl+"/#business",
 name:"VERSHNYK Handwerk & Montage",
 url:baseUrl,
 image:baseUrl+"/images/zaun/Anthrazit-Metallzaun.jpg",
 telephone:"+491627586510",
 priceRange:"48 € netto pro Stunde",
 address:{"@type":"PostalAddress",streetAddress:"Neue Priel 22",postalCode:"87700",addressLocality:"Memmingen",addressRegion:"Bayern",addressCountry:"DE"},
 areaServed:{"@type":"GeoCircle",geoMidpoint:{"@type":"GeoCoordinates",latitude:47.9831,longitude:10.1869},geoRadius:200000},
 sameAs:["https://www.instagram.com/vershnyk_com","https://youtube.com/@vershnyk_com"],
 hasOfferCatalog:{"@type":"OfferCatalog",name:"Leistungen",itemListElement:["Küchenmontage","Möbelmontage","Zaunmontage","Trockenbau","Spachtelarbeiten und Renovierung","Gartenpflege","Gartenbau"].map(n=>({"@type":"Offer",itemOffered:{"@type":"Service",name:n}}))}
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="de"><body><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>{children}<SiteFooter/><Analytics/><GoogleAdsTracking/></body></html>}
