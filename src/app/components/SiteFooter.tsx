import {CookieSettingsLink} from "./GoogleAdsTracking";
export default function SiteFooter(){
 return <footer className="globalSiteFooter">
  <div className="globalFooterBrand"><strong>VERSHNYK</strong><small>HANDWERK &amp; MONTAGE</small></div>
  <p>IDEEN. MONTAGE. ERGEBNISSE.</p>
  <nav aria-label="Rechtliche Informationen">
   <a href="/journal">Journal</a>
   <a href="/impressum">Impressum</a>
   <a href="/datenschutz">Datenschutz</a>
   <a href="/agb">AGB</a>
   <a href="/widerruf">Widerrufsrecht</a>
   <CookieSettingsLink/>
  </nav>
 </footer>;
}
