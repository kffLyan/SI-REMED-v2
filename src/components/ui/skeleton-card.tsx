export function TaskSkeleton() {
  return (
    <div className="card-bold flex items-center justify-between animate-pulse">
      <div className="flex-1 space-y-3">
        {/* Baris Label (Mapel & Kelas) */}
        <div className="flex gap-2">
          <div className="shimmer-bg h-4 w-16 rounded" />
          <div className="shimmer-bg h-4 w-24 rounded" />
        </div>
        {/* Baris Judul */}
        <div className="shimmer-bg h-5 w-3/4 rounded" />
        {/* Baris Deadline */}
        <div className="shimmer-bg h-3 w-1/2 rounded" />
      </div>
      
      {/* Ikon Panah di Kanan */}
      <div className="shimmer-bg h-5 w-5 rounded-full ml-2" />
    </div>
  );
}

export function StatSkeleton() {
  return (
    <div className="card-bold flex flex-col items-center justify-center p-4 text-center animate-pulse">
      <div className="shimmer-bg h-6 w-6 rounded-full mb-2" />
      <div className="shimmer-bg h-8 w-12 rounded mb-1" />
      <div className="shimmer-bg h-3 w-16 rounded" />
    </div>
  );
}