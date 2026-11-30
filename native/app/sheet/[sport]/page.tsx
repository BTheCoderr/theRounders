import type {Metadata} from "next";
import {notFound} from "next/navigation";
import PicksSheet from "../../../components/PicksSheet";
import {isProductSport} from "../../../lib/clientTypes";

export const metadata:Metadata={title:"Picks sheet · The Rounders",robots:{index:false}};
export default async function SheetPage({params}:{params:Promise<{sport:string}>}){
 const sport=(await params).sport.toUpperCase();
 if(!isProductSport(sport))notFound();
 return <main className="home sheetMain"><PicksSheet sport={sport}/></main>;
}
