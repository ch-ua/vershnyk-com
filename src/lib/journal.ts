import {readdirSync,readFileSync} from "node:fs";
import {join} from "node:path";

/* Journal articles live as Markdown files in /content/journal.
   Each file starts with a small frontmatter block:
   ---
   title: …
   description: …        (meta description, ~150 characters)
   date: 2026-12-02
   category: Küchenmontage
   image: /images/montage-k/Kuechenmontage-01.jpg
   imageAlt: …
   service: kuechenmontage   (optional, slug under /leistungen)
   draft: true               (optional, hides the article)
   ---
   Files starting with "_" are ignored. */

export type JournalArticle={slug:string;title:string;description:string;date:string;category:string;image:string;imageAlt:string;service?:string;draft:boolean;body:string;readingMinutes:number};

const dir=join(process.cwd(),"content","journal");

function parseFrontmatter(raw:string){
 const m=raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
 if(!m) return {data:{} as Record<string,string>,body:raw};
 const data:Record<string,string>={};
 for(const line of m[1].split(/\r?\n/)){
  const i=line.indexOf(":");
  if(i<1) continue;
  data[line.slice(0,i).trim()]=line.slice(i+1).trim().replace(/^["']|["']$/g,"");
 }
 return {data,body:m[2]};
}

export function getAllArticles():JournalArticle[]{
 let files:string[]=[];
 try{files=readdirSync(dir).filter(f=>f.endsWith(".md")&&!f.startsWith("_"));}catch{return [];}
 return files.map(f=>{
  const {data,body}=parseFrontmatter(readFileSync(join(dir,f),"utf8"));
  const words=body.split(/\s+/).filter(Boolean).length;
  return {slug:f.replace(/\.md$/,""),title:data.title||f,description:data.description||"",date:data.date||"",category:data.category||"Journal",image:data.image||"/images/montage-k/Kuechenmontage-01.jpg",imageAlt:data.imageAlt||data.title||"",service:data.service||undefined,draft:data.draft==="true",body,readingMinutes:Math.max(2,Math.round(words/200))};
 }).filter(a=>!a.draft&&a.date<=new Date().toISOString().slice(0,10)).sort((a,b)=>b.date.localeCompare(a.date));
}

export function getArticle(slug:string){return getAllArticles().find(a=>a.slug===slug);}

export function formatDate(d:string){
 const [y,m,day]=d.split("-").map(Number);
 if(!y) return d;
 return new Date(Date.UTC(y,m-1,day)).toLocaleDateString("de-DE",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
}

const esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function inline(s:string){
 return esc(s)
  .replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,"$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,t,u)=>{const ext=/^https?:/.test(u);return `<a href="${u}"${ext?' target="_blank" rel="noopener"':""}>${t}</a>`;});
}

/* Minimal Markdown: ![Bildunterschrift](/pfad.jpg) lines (several in a row = gallery), ## / ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*, [links](url). */
export function markdownToHtml(md:string){
 const out:string[]=[];
 const blocks=md.replace(/\r/g,"").split(/\n{2,}/);
 for(const b of blocks){
  const block=b.trim();
  if(!block) continue;
  const lines=block.split("\n");
  const img=/^!\[([^\]]*)\]\(([^)\s]+)\)$/;
  if(lines.every(l=>img.test(l.trim()))){
   const figs=lines.map(l=>{const [,alt,src]=l.trim().match(img)!;return `<figure><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"/>${alt?`<figcaption>${esc(alt)}</figcaption>`:""}</figure>`;});
   out.push(`<div class="journalGallery journalGallery${Math.min(figs.length,3)}">${figs.join("")}</div>`);
  }
  else if(/^###\s/.test(block)) out.push(`<h3>${inline(block.replace(/^###\s+/,""))}</h3>`);
  else if(/^##\s/.test(block)) out.push(`<h2>${inline(block.replace(/^##\s+/,""))}</h2>`);
  else if(lines.every(l=>/^[-*]\s/.test(l))) out.push("<ul>"+lines.map(l=>`<li>${inline(l.replace(/^[-*]\s+/,""))}</li>`).join("")+"</ul>");
  else if(lines.every(l=>/^\d+\.\s/.test(l))) out.push("<ol>"+lines.map(l=>`<li>${inline(l.replace(/^\d+\.\s+/,""))}</li>`).join("")+"</ol>");
  else if(lines.every(l=>/^>\s?/.test(l))) out.push(`<blockquote><p>${inline(lines.map(l=>l.replace(/^>\s?/,"")).join(" "))}</p></blockquote>`);
  else out.push(`<p>${inline(lines.join(" "))}</p>`);
 }
 return out.join("\n");
}
