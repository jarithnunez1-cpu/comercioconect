export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-white overflow-hidden shrink-0 ${className}`}
    >
      <img
        src="/assets/aistudio/IMG-20261128-WA0136_357fa64e.jpg"
        alt="Comercio Conect"
        className="w-full h-full object-contain scale-[1.18]"
      />
    </span>
  );
}
