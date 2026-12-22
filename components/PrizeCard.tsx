import PixelArt from "./PixelArt";
import type { Prize } from "@/lib/config";

export default function PrizeCard({ prize }: { prize: Prize }) {
  return (
    <article className={`card ${prize.highlight ? "card--gold" : ""}`}>
      <div className="card__bar">Mikołajki</div>
      <div className="card__art">
        <PixelArt name={prize.icon} size={104} />
      </div>
      <div className="card__body">
        <h3 className="card__title">{prize.title}</h3>
        <div className="card__value">Wartość nagrody {prize.value}</div>
        <ul className="card__list">
          {prize.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <div className="card__foot">
          <span className="card__place">{prize.place}</span>
        </div>
      </div>
    </article>
  );
}
