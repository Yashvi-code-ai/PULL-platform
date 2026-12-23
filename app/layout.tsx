import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./product.css";
import "./refined.css";
export const metadata: Metadata = {
 title: {default:"Pull — Find People, Not Profiles.",template:"%s · Pull"},
 description:"Find the people your next move needs. Discover collaborators, co-founders, project partners and people aligned with your intent.",
 applicationName:"Pull",
 metadataBase:new URL(process.env.NEXT_PUBLIC_APP_URL||"http://localhost:3000"),
 openGraph:{type:"website",siteName:"Pull",title:"Pull — Find People, Not Profiles.",description:"Tell Pull what you want to do. Find the people to make it happen."},
 twitter:{card:"summary_large_image",title:"Pull — Find People, Not Profiles.",description:"Find the people your next move needs."},
 robots:{index:true,follow:true},
};
export default function RootLayout({children}:Readonly<{children:ReactNode}>){return <html lang="en"><body>{children}</body></html>;}
