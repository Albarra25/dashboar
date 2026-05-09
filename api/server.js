const express = require('express')
const Docker = require('dockerode')

const app = express()
const docker = new Docker({ socketPath: '/var/run/docker.sock' })

const services = [
  { id: 'jellyfin', name: 'Jellyfin', container: 'jellyfin' },
  { id: 'portainer', name: 'Portainer', container: 'portainer' },
]

app.get('/services', async (_req, res) => {
  try {
    const results = await Promise.allSettled(
      services.map(async (s) => {
        const container = docker.getContainer(s.container)
        const info = await container.inspect()
        return { id: s.id, status: info.State.Status }
      }),
    )

    const data = services.map((s, i) => ({
      id: s.id,
      status: results[i].status === 'fulfilled' ? results[i].value.status : 'unknown',
    }))

    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(3001, '0.0.0.0', () => {
  console.log('API listening on port 3001')
})
