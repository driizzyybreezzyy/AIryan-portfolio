import FutCard from "./FutCard";
import type { CardFinishId } from "../data/cardFinishes";

/* Thin wrapper around FutCard so any consumer importing CardFallback gets the
   exact same razor-sharp shield player card. */
export default function CardFallback({ finish = "special" }: { finish?: CardFinishId }) {
  return <FutCard finish={finish} interactive={false} />;
}
