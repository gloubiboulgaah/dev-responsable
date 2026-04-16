'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoaderOne } from '@/components/ui/loader'

export default function TestTorrentPage() {
  const [client, setClient] = useState(null)
  const [torrent, setTorrent] = useState(null)
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [downloadSpeed, setDownloadSpeed] = useState(0)
  const [uploadSpeed, setUploadSpeed] = useState(0)
  const [peers, setPeers] = useState(0)
  const videoRef = useRef(null)

  // Lien magnet du torrent "La Nuit des clowns"
  const magnetLink = "magnet:?xt=urn:btih:DTV5XQV2I2GOYDFQQ2C3O6IOC7NIDKH6&tr=udp://tracker.opentrackr.org:1337/announce&tr=udp://p4p.arenabg.com:1337/announce&tr=udp://open.stealth.si:80/announce&tr=udp://exodus.desync.com:6969/announce&tr=udp://explodie.org:6969/announce"

  useEffect(() => {
    // Dynamically import WebTorrent only on client side
    const initWebTorrent = async () => {
      try {
        // Vérifier si on est côté client
        if (typeof window === 'undefined') return
        
        const WebTorrent = (await import('webtorrent/dist/webtorrent.min.js')).default
        const newClient = new WebTorrent()
        setClient(newClient)
        
        return () => {
          if (newClient) {
            newClient.destroy()
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement de WebTorrent:', error)
        // Fallback: essayer de charger depuis CDN
        try {
          const script = document.createElement('script')
          script.src = 'https://cdn.jsdelivr.net/npm/webtorrent@latest/webtorrent.min.js'
          script.onload = () => {
            if (window.WebTorrent) {
              const newClient = new window.WebTorrent()
              setClient(newClient)
            }
          }
          document.head.appendChild(script)
        } catch (fallbackError) {
          console.error('Erreur de fallback:', fallbackError)
        }
      }
    }

    initWebTorrent()
  }, [])

  const startStreaming = () => {
    if (!client) {
      console.error('Client WebTorrent non initialisé')
      return
    }

    setLoading(true)
    
    const torrentInstance = client.add(magnetLink, (torrent) => {
      console.log('Torrent ajouté:', torrent.name)
      setTorrent(torrent)
      
      // Trouver les fichiers vidéo
      const videoFiles = torrent.files.filter(file => 
        file.name.endsWith('.mp4') || 
        file.name.endsWith('.mkv') || 
        file.name.endsWith('.avi') ||
        file.name.endsWith('.webm')
      )
      
      setFiles(videoFiles)
      setLoading(false)

      // Mettre à jour les statistiques
      const updateStats = () => {
        setProgress((torrent.progress * 100).toFixed(1))
        setDownloadSpeed((torrent.downloadSpeed / 1024 / 1024).toFixed(2))
        setUploadSpeed((torrent.uploadSpeed / 1024 / 1024).toFixed(2))
        setPeers(torrent.numPeers)
      }

      torrent.on('download', updateStats)
      torrent.on('upload', updateStats)
      torrent.on('wire', updateStats)
    })

    torrentInstance.on('error', (err) => {
      console.error('Erreur torrent:', err)
      setLoading(false)
    })
  }

  const playVideo = (file) => {
    if (!file || !videoRef.current) return
    
    // Créer une URL blob pour le fichier
    file.getBlobURL((err, url) => {
      if (err) {
        console.error('Erreur lors de la création de l\'URL blob:', err)
        return
      }
      
      videoRef.current.src = url
      videoRef.current.play()
    })
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Test Streaming Torrent</h1>
        <p className="text-muted-foreground">
          Test de streaming avec WebTorrent - "La Nuit des clowns - Clown in a Cornfield"
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contrôles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={startStreaming} 
            disabled={loading || !client}
            className="w-full"
          >
            {loading ? (
              <>
                <LoaderOne />
                <span className="ml-2">Chargement du torrent...</span>
              </>
            ) : (
              'Démarrer le streaming'
            )}
          </Button>

          {torrent && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="font-semibold">Progression:</span>
                <div className="text-green-600">{progress}%</div>
              </div>
              <div>
                <span className="font-semibold">Download:</span>
                <div className="text-blue-600">{downloadSpeed} MB/s</div>
              </div>
              <div>
                <span className="font-semibold">Upload:</span>
                <div className="text-purple-600">{uploadSpeed} MB/s</div>
              </div>
              <div>
                <span className="font-semibold">Peers:</span>
                <div className="text-orange-600">{peers}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Fichiers vidéo disponibles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {files.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{file.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {formatFileSize(file.length)}
                    </div>
                  </div>
                  <Button 
                    onClick={() => playVideo(file)}
                    variant="outline"
                  >
                    Lire
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lecteur vidéo</CardTitle>
        </CardHeader>
        <CardContent>
          <video
            ref={videoRef}
            controls
            className="w-full max-w-4xl mx-auto rounded-lg"
            style={{ maxHeight: '70vh' }}
          >
            Votre navigateur ne supporte pas la lecture vidéo.
          </video>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><strong>Torrent:</strong> La Nuit des clowns - Clown in a Cornfield TRUEFRENCH WEBRIP 2025</p>
          <p><strong>Taille:</strong> 820.36 MB</p>
          <p><strong>Status WebTorrent:</strong> {client ? '✅ Initialisé' : '❌ Non initialisé'}</p>
          {torrent && (
            <>
              <p><strong>Nom du torrent:</strong> {torrent.name}</p>
              <p><strong>Hash:</strong> {torrent.infoHash}</p>
              <p><strong>Nombre de fichiers:</strong> {torrent.files.length}</p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}