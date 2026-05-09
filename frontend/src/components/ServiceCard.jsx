const ServiceCard = ({ name, icon, url, status }) => {
  const isOnline = status === 'running'

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block p-6 rounded-2xl border border-gray-800 bg-gray-900/50
                 hover:border-gray-700 hover:bg-gray-900 transition-all duration-200"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-3xl">{icon}</span>
        <span
          className={`w-3 h-3 rounded-full ${
            isOnline
              ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]'
              : 'bg-red-500/60'
          }`}
        />
      </div>
      <h3 className="text-base font-medium text-gray-200 mb-4">{name}</h3>
      <span
        className="inline-block text-xs px-4 py-2 rounded-lg bg-gray-800 text-gray-500
                   group-hover:bg-gray-700 group-hover:text-gray-200 group-hover:border-gray-600
                   transition-colors"
      >
        {isOnline ? 'Abrir →' : 'Offline'}
      </span>
    </a>
  )
}

export default ServiceCard
