import type {MetadataRoute} from "next";
import {getAllArticles} from "@/lib/journal";
const base="https://www.vershnyk.com";
const paths=["/","/leistungen/kuechenmontage","/leistungen/moebelmontage","/leistungen/zaunmontage","/leistungen/renovierung","/leistungen/gartenpflege","/leistungen/gartenbau","/einsatzgebiet","/journal","/en","/es","/impressum","/datenschutz","/agb","/widerruf"];
export default function sitemap():MetadataRoute.Sitemap{
 const pages:MetadataRoute.Sitemap=paths.map(p=>({url:base+(p==="/"?"":p),changeFrequency:p==="/"||p==="/journal"?"weekly":"monthly",priority:p==="/"?1:p.startsWith("/leistungen")?0.9:p==="/journal"?0.7:0.5}));
 return [...pages,...getAllArticles().map(a=>({url:base+"/journal/"+a.slug,lastModified:a.date,changeFrequency:"monthly" as const,priority:0.6}))];
}
