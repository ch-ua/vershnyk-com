import {serviceTexts} from "@/data/serviceTexts";
export default function ServiceAbout({keys}:{keys:string[]}){
 return <section className="serviceAbout">{keys.map(k=>{const t=serviceTexts[k];return <article key={k}><h2>{t.title}</h2>{t.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</article>})}</section>
}
