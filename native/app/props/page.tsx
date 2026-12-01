import PlayerProps from "../../components/PlayerProps";
export const metadata={title:"NBA player props · The Rounders",description:"NBA player prop projections for points, rebounds, assists, threes and PRA, locked before tip-off and graded."};
export default function PropsPage(){
 return <main className="home">
  <section className="hero compact"><p className="eyebrow">PLAYER PROPS</p><h1>NBA player props.</h1>
   <p className="heroSub">Projected minutes, points, rebounds, assists, threes and PRA for every rotation player, locked before tip-off and graded from the box score.</p></section>
  <PlayerProps showRecord/>
 </main>;
}
