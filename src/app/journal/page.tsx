import type {Metadata} from "next";
import SiteHeader from "@/app/components/SiteHeader";
import ServiceCategoryNav from "@/app/components/ServiceCategoryNav";
import ContactStrip from "@/app/components/ContactStrip";
import {getAllArticles,formatDate} from "@/lib/journal";

export const revalidate=3600;
export const metadata:Metadata={title:"Journal: Tipps zu Montage, Renovierung & Garten | VERSHNYK",description:"Praxiswissen vom Handwerker aus Memmingen: Küchen- und Möbelmontage, Trockenbau, Spachteln, Dekorputz und Gartenarbeiten im Allgäu – verständlich erklärt.",alternates:{canonical:"/journal"}};

export default function JournalIndex(){
 const articles=getAllArticles();
 const [first,...rest]=articles;
 return <main className="servicePage journalPage">
  <SiteHeader/>
  <section className="areaHero journalHero"><div><p className="hand">Aus der Werkstatt</p><h1>JOURNAL.</h1><p className="areaLead">Praxiswissen aus meinen Projekten rund um Memmingen: Montage, Renovierung, Trockenbau und Garten – ehrlich erklärt, damit Sie Ihr Vorhaben besser planen können.</p></div></section>
  <section className="journalList">
   {first?<a className="journalFeatured" href={"/journal/"+first.slug}>
    <div className="journalCardImage" style={{backgroundImage:`url("${first.image}")`}} role="img" aria-label={first.imageAlt}/>
    <div className="journalCardText"><p className="eyebrow">{first.category} · {formatDate(first.date)}</p><h2>{first.title}</h2><p>{first.description}</p><span className="journalMore">Weiterlesen →</span></div>
   </a>:<p className="journalEmpty">Die ersten Beiträge erscheinen in Kürze.</p>}
   {rest.length>0&&<div className="journalGrid">{rest.map(a=><a className="journalCard" href={"/journal/"+a.slug} key={a.slug}>
    <div className="journalCardImage" style={{backgroundImage:`url("${a.image}")`}} role="img" aria-label={a.imageAlt}/>
    <div className="journalCardText"><p className="eyebrow">{a.category} · {formatDate(a.date)}</p><h3>{a.title}</h3><p>{a.description}</p><span className="journalMore">Weiterlesen →</span></div>
   </a>)}</div>}
  </section>
  <ContactStrip/>
  <ServiceCategoryNav/>
 </main>;
}
