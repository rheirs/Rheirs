'use client'

export default function RoomDemo({ host }: { host: string }) {
  return (
    <div className="bg-gradient-to-br from-purple-900 via-purple-800 to-blue-900 rounded-2xl p-8 text-white">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold mb-2">Create Your Space</h3>
          <p className="text-purple-200">
            Build a personalized profile with customizable sections
          </p>
        </div>

        <p className="text-center text-xs text-purple-300 mb-4">{host}/yourname</p>

        <div className="bg-white/10 backdrop-blur rounded-xl p-6 space-y-4">
          <div className="bg-white/20 rounded-lg p-4">
            <div className="h-4 bg-white/40 rounded w-3/4 mb-2" />
            <div className="h-3 bg-white/30 rounded w-1/2" />
          </div>

          <div className="bg-white/20 rounded-lg p-4">
            <div className="h-4 bg-white/40 rounded w-2/3 mb-2" />
            <div className="h-32 bg-white/30 rounded" />
          </div>

          <div className="bg-white/20 rounded-lg p-4">
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="aspect-square bg-white/30 rounded" />
              ))}
            </div>
          </div>
        </div>

        <div className="text-center mt-6 text-sm text-purple-200">
          Add text, images, galleries, audio, and more
        </div>
      </div>
    </div>
  )
}
