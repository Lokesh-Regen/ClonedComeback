import { flagCode } from "@/game/data";

export function Flag({
  nation,
  size = 22,
  className,
}: {
  nation: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={`https://flagcdn.com/${flagCode(nation)}.svg`}
      alt={nation}
      loading="lazy"
      width={size}
      height={Math.round(size * 0.7)}
      className={className ?? "shrink-0 rounded-[2px] object-cover ring-1 ring-border"}
      style={className ? undefined : { width: size, height: Math.round(size * 0.7) }}
    />
  );
}