import Image from "next/image";
import SantaHat from "./SantaHat";

export default function Logo({ width = 201, hat = true }: { width?: number; hat?: boolean }) {
  const height = Math.round((width / 201) * 88);
  return (
    <span className="logo" style={{ width, height }}>
      <Image src="/logo.png" alt="Anarchia.gg" width={width} height={height} priority />
      {hat && <SantaHat className="logo__hat" />}
    </span>
  );
}
