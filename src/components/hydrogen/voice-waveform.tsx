export function VoiceWaveform({
  active = true,
  label = "Sahara speaking",
  className = "",
}: {
  active?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`flex h-7 items-end gap-[3px] ${className}`} role="img" aria-label={label}>
      {Array.from({ length: 32 }, (_, i) => (
        <span
          key={i}
          className={`w-[4px] rounded-full bg-terracotta ${active ? "anim-wave-bar" : ""}`}
          style={{
            height: 28,
            animationDelay: `${i * 45}ms`,
            transform: active ? undefined : "scaleY(0.35)",
          }}
        />
      ))}
    </div>
  );
}
