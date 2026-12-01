import type {MetadataRoute} from "next";
const base="https://www.vershnyk.com";
const paths=["/","/leistungen/kuechenmontage","/leistungen/moebelmontage","/leistungen/zaunmontage","/leistungen/renovierung","/leistungen/trockenbau","/leistungen/gartenpflege","/leistungen/gartenbau","/einsatzgebiet","/en","/es","/impressum","/datenschutz","/agb","/widerruf"];
export default function sitemap():MetadataRoute.Sitemap{
 return paths.map(p=>({url:base+(p==="/"?"":p),changeFrequency:p==="/"?"weekly":"monthly",priority:p==="/"?1:p.startsWith("/leistungen")?0.9:0.5}));
}
