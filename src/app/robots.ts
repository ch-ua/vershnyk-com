import type {MetadataRoute} from "next";
export default function robots():MetadataRoute.Robots{
 return {rules:[{userAgent:"*",allow:"/",disallow:["/admin","/admin-login","/konto","/login","/registrieren","/passwort-neu","/passwort-vergessen","/auth"]}],sitemap:"https://www.vershnyk.com/sitemap.xml",host:"https://www.vershnyk.com"};
}
