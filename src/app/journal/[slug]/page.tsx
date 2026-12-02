import type {Metadata} from "next";
import {notFound} from "next/navigation";
import SiteHeader from "@/app/components/SiteHeader";
import ServiceCategoryNav from "@/app/components/ServiceCategoryNav";
import ContactStrip from "@/app/components/ContactStrip";
import {site} from "@/data/site";
import {getAllArticles,getArticle,formatDate,markdownToHtml} from "@/lib/journal";

export const revalidate=3600;
const base="https://www.vershnyk.com";
const serviceNames:Record<string,string>={kuechenmontage:"Küchenmontage",moebelmontage:"Möbelmontage",zaunmontage:"Zaunmontage",renovierung:"Renovierung & Innenausbau",gartenpflege:"Gartenpflege",gartenbau:"Gartenbau & Konstruktionen"};

export function generateStaticParams(){return getAllArticles().map(a=>({slug:a.slug}));}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const a=getArticle((await params).slug);
 if(!a) return {};
 return {title:a.title+" | VERSHNYK Journal",description:a.description,alternates:{canonical:"/journal/"+a.slug},openGraph:{type:"article",locale:"de_DE",siteName:"VERSHNYK",title:a.title,description:a.description,publishedTime:a.date,images:[{url:a.image,alt:a.imageAlt}]}};
}

export default async function JournalArticlePage({params}:{params:Promise<{slug:string}>}){
 const a=getArticle((await params).slug);
 if(!a) notFound();
 const more=getAllArticles().filter(x=>x.slug!==a.slug).slice(0,3);
 const jsonLd={"@context":"https://schema.org","@type":"BlogPosting",headline:a.title,description:a.description,datePublished:a.date,image:base+a.image,inLanguage:"de-DE",mainEntityOfPage:base+"/journal/"+a.slug,author:{"@type":"Person",name:"Maksym Chyrka",url:base},publisher:{"@id":base+"/#business"}};
 return <main className="servicePage journalPage">
  <SiteHeader/>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
  <section className="journalArticleHero" style={{backgroundImage:`url("${a.image}")`}}><div className="detailOverlay"><a className="journalBack" href="/journal">← Journal</a><p className="hand">{a.category}</p><h1>{a.title}</h1><p className="journalMeta">{formatDate(a.date)} · {a.readingMinutes} Min. Lesezeit · Maksym Chyrka, VERSHNYK</p></div></section>
  <section className="journalArticleWrap">
   <article className="journalBody" dangerouslySetInnerHTML={{__html:markdownToHtml(a.body)}}/>
   <aside className="journalAside">
    <div className="journalCta"><p className="hand">Ihr Projekt</p><h2>FOTOS SENDEN.<br/>AUFWAND KLÄREN.</h2><p>Schicken Sie mir Fotos, Adresse und eine kurze Beschreibung. Abgerechnet wird nach tatsächlichem Aufwand: <strong>48 € netto pro Stunde</strong>, zzgl. Fahrtkosten.</p><a className="heroWa" href={site.whatsapp}>Über WhatsApp anfragen →</a>{a.service&&serviceNames[a.service]&&<a className="journalServiceLink" href={"/leistungen/"+a.service}>Mehr zu {serviceNames[a.service]} →</a>}</div>
   </aside>
  </section>
  {more.length>0&&<section className="journalList journalMoreList"><div className="sectionTitle"><p className="hand">Weiterlesen</p><h2>MEHR AUS DEM JOURNAL</h2></div><div className="journalGrid">{more.map(x=><a className="journalCard" href={"/journal/"+x.slug} key={x.slug}>
   <div className="journalCardImage" style={{backgroundImage:`url("${x.image}")`}} role="img" aria-label={x.imageAlt}/>
   <div className="journalCardText"><p className="eyebrow">{x.category} · {formatDate(x.date)}</p><h3>{x.title}</h3><span className="journalMore">Weiterlesen →</span></div>
  </a>)}</div></section>}
  <ContactStrip/>
  <ServiceCategoryNav/>
 </main>;
}
