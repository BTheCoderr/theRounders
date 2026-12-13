import {notFound} from "next/navigation";
import type {ReactNode} from "react";
import {launchModes} from "../launch";
export default function Layout({children}:{children:ReactNode}){
 if(!launchModes.football)notFound();
 return children;
}
