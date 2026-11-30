import type {Metadata} from "next";
import {notFound} from "next/navigation";
import GameDetail from "../../../../components/GameDetail";
import {isProductSport} from "../../../../lib/clientTypes";

export const metadata:Metadata={title:"Game · The Rounders",robots:{index:false}};
export default async function GamePage({params}:{params:Promise<{sport:string;id:string}>}){
 const {sport:slug,id}=await params;const sport=slug.toUpperCase();
 if(!isProductSport(sport)||!/^\d{1,20}$/.test(id))notFound();
 return <main className="home"><GameDetail sport={sport} eventId={id}/></main>;
}
