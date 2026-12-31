import { PopularComparisons } from "../Home/HomeProducts";
import { usePopularPhonePairs } from "../Home/homeCatalog";
import "../Home/home.css";

export default function PopularMobileComparisonsStrip({ directory }) {
  const pairs = usePopularPhonePairs();
  if (!pairs.length) return null;
  return (
    <div className="mxh mx-comparison-strip">
      <PopularComparisons pairs={pairs} directory={directory} />
    </div>
  );
}
