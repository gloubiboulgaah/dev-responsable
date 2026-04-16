'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoaderOne } from '@/components/ui/loader'

export default function TestTorrentPageAlt() {
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('Non initialisé')
  const [error, setError] = useState(null)
  const [webTorrentReady, setWebTorrentReady] = useState(false)
  const [downloadSpeed, setDownloadSpeed] = useState(0)
  const [uploadSpeed, setUploadSpeed] = useState(0)
  const [peers, setPeers] = useState(0)
  const [downloaded, setDownloaded] = useState(0)
  const [totalSize, setTotalSize] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState(null)
  const [torrentName, setTorrentName] = useState('')
  const [files, setFiles] = useState([])
  const [debugInfo, setDebugInfo] = useState([])
  const [torrentStarted, setTorrentStarted] = useState(false)
  const videoRef = useRef(null)

  // Lien magnet du torrent "La Nuit des clowns"
  const magnetLink = "magnet:?xt=urn:btih:DTV5XQV2I2GOYDFQQ2C3O6IOC7NIDKH6&tr=udp://tracker.opentrackr.org:1337/announce&tr=udp://p4p.arenabg.com:1337/announce&tr=udp://open.stealth.si:80/announce&tr=udp://exodus.desync.com:6969/announce&tr=udp://explodie.org:6969/announce"

  useEffect(() => {
    // Charger WebTorrent depuis CDN
    const loadWebTorrent = () => {
      if (typeof window === 'undefined') return
      
      if (window.WebTorrent) {
        setStatus('WebTorrent déjà chargé')
        setWebTorrentReady(true)
        return
      }

      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/webtorrent@latest/webtorrent.min.js'
      script.onload = () => {
        if (window.WebTorrent) {
          setStatus('WebTorrent chargé avec succès')
          setWebTorrentReady(true)
        } else {
          setStatus('Erreur de chargement WebTorrent')
          setWebTorrentReady(false)
        }
      }
      script.onerror = () => {
        setStatus('Erreur de chargement du script WebTorrent')
        setWebTorrentReady(false)
      }
      document.head.appendChild(script)
    }

    loadWebTorrent()
  }, [])

  const addDebugInfo = (message) => {
    const timestamp = new Date().toLocaleTimeString()
    setDebugInfo(prev => [...prev, `[${timestamp}] ${message}`].slice(-10)) // Garde les 10 derniers messages
  }

  const startStreaming = () => {
    if (typeof window === 'undefined' || !window.WebTorrent) {
      setError('WebTorrent non disponible')
      return
    }

    setLoading(true)
    setError(null)
    setTorrentStarted(true)
    addDebugInfo('Début du streaming...')
    
    try {
      const client = new window.WebTorrent()
      addDebugInfo('Client WebTorrent créé')
      
      // Événements du client
      client.on('error', (err) => {
        console.error('Erreur client:', err)
        setError(`Erreur client: ${err.message}`)
        addDebugInfo(`Erreur client: ${err.message}`)
        setLoading(false)
      })

      addDebugInfo('Ajout du torrent au client...')
      
      client.add(magnetLink, (torrent) => {
        addDebugInfo(`Torrent ajouté: ${torrent.name}`)
        console.log('Torrent ajouté:', torrent.name)
        setStatus(`Torrent connecté: ${torrent.name}`)
        setTorrentName(torrent.name)
        setTotalSize(torrent.length)
        setLoading(false)
        
        // Lister tous les fichiers
        const allFiles = torrent.files.map(file => ({
          name: file.name,
          size: file.length,
          progress: 0
        }))
        setFiles(allFiles)
        addDebugInfo(`${allFiles.length} fichiers trouvés`)
        
        // Événements du torrent
        torrent.on('wire', (wire) => {
          addDebugInfo(`Nouvelle connexion peer: ${wire.remoteAddress}`)
        })

        torrent.on('ready', () => {
          addDebugInfo('Torrent prêt - métadonnées récupérées')
        })

        torrent.on('done', () => {
          addDebugInfo('Téléchargement terminé !')
        })
        
        // Trouver le premier fichier vidéo
        const videoFile = torrent.files.find(file => 
          file.name.endsWith('.mp4') || 
          file.name.endsWith('.mkv') || 
          file.name.endsWith('.avi') ||
          file.name.endsWith('.webm')
        )
        
        if (videoFile) {
          addDebugInfo(`Fichier vidéo trouvé: ${videoFile.name}`)
          
          // Créer une URL pour le fichier
          videoFile.getBlobURL((err, url) => {
            if (err) {
              console.error('Erreur blob URL:', err)
              setError('Erreur lors de la création de l\'URL de la vidéo')
              addDebugInfo(`Erreur blob URL: ${err.message}`)
              return
            }
            
            videoRef.current.src = url
            setStatus(`Prêt à lire: ${videoFile.name}`)
            addDebugInfo('URL vidéo créée - prêt à lire')
          })
        }

        // Mise à jour des statistiques en temps réel
        const updateStats = () => {
          const progressPercent = (torrent.progress * 100)
          const downloadedBytes = torrent.downloaded
          const downloadSpeedMB = torrent.downloadSpeed / 1024 / 1024
          const uploadSpeedMB = torrent.uploadSpeed / 1024 / 1024
          const numPeers = torrent.numPeers
          
          setProgress(progressPercent.toFixed(1))
          setDownloaded(downloadedBytes)
          setDownloadSpeed(downloadSpeedMB.toFixed(2))
          setUploadSpeed(uploadSpeedMB.toFixed(2))
          setPeers(numPeers)
          
          // Calcul du temps restant
          if (downloadSpeedMB > 0) {
            const remainingBytes = torrent.length - downloadedBytes
            const remainingSeconds = remainingBytes / torrent.downloadSpeed
            const minutes = Math.floor(remainingSeconds / 60)
            const seconds = Math.floor(remainingSeconds % 60)
            
            if (minutes > 0) {
              setTimeRemaining(`${minutes}m ${seconds}s`)
            } else if (seconds > 0) {
              setTimeRemaining(`${seconds}s`)
            } else {
              setTimeRemaining('Presque terminé')
            }
          } else {
            setTimeRemaining('Calcul...')
          }
          
          // Mettre à jour le statut selon le progrès
          if (progressPercent < 1) {
            setStatus('Connexion aux peers...')
          } else if (progressPercent < 5) {
            setStatus('Début du téléchargement...')
          } else if (progressPercent < 25) {
            setStatus('Téléchargement en cours - streaming bientôt possible')
          } else if (progressPercent < 100) {
            setStatus('Streaming disponible - téléchargement en arrière-plan')
          } else {
            setStatus('Téléchargement terminé !')
          }
        }

        // Mettre à jour toutes les 500ms
        const interval = setInterval(updateStats, 500)
        
        torrent.on('download', updateStats)
        torrent.on('upload', updateStats)
        torrent.on('wire', updateStats)
        
        // Premier appel immédiat
        updateStats()
        
        // Nettoyer l'intervalle quand le composant se démonte
        return () => clearInterval(interval)
      })

    } catch (err) {
      console.error('Erreur lors du démarrage:', err)
      setError(`Erreur: ${err.message}`)
      addDebugInfo(`Erreur lors du démarrage: ${err.message}`)
      setLoading(false)
    }
  }

  const playVideo = () => {
    if (videoRef.current && videoRef.current.src) {
      videoRef.current.play()
    }
  }

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Test Streaming Torrent (Alternative)</h1>
        <p className="text-muted-foreground">
          Version alternative avec WebTorrent via CDN
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contrôles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm">
            <strong>Status:</strong> {status}
          </div>
          
          {error && (
            <div className="text-red-500 text-sm">
              <strong>Erreur:</strong> {error}
            </div>
          )}

          <Button 
            onClick={startStreaming} 
            disabled={loading || !webTorrentReady}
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

          {torrentStarted && (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Progression: {progress}%</span>
                <span>{formatBytes(downloaded)} / {totalSize > 0 ? formatBytes(totalSize) : 'Calcul...'}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500 relative overflow-hidden" 
                  style={{ width: `${Math.max(progress, 2)}%` }} // Au minimum 2% pour l'animation
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="font-semibold text-blue-600">📥 Download</div>
                  <div className="text-blue-800">{downloadSpeed} MB/s</div>
                </div>
                <div className="text-center p-2 bg-green-50 rounded">
                  <div className="font-semibold text-green-600">📤 Upload</div>
                  <div className="text-green-800">{uploadSpeed} MB/s</div>
                </div>
                <div className="text-center p-2 bg-orange-50 rounded">
                  <div className="font-semibold text-orange-600">👥 Peers</div>
                  <div className="text-orange-800">{peers}</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded">
                  <div className="font-semibold text-purple-600">⏱️ Temps rest.</div>
                  <div className="text-purple-800">{timeRemaining || 'Calcul...'}</div>
                </div>
              </div>
            </div>
          )}

          <Button 
            onClick={playVideo}
            variant="outline"
            disabled={!videoRef.current?.src}
            className="w-full"
          >
            Lire la vidéo
          </Button>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Fichiers du torrent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {files.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{file.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatBytes(file.size)}
                    </div>
                  </div>
                  <div className="text-xs text-blue-600">
                    {file.name.match(/\.(mp4|mkv|avi|webm)$/i) ? '🎬 Vidéo' : '📄 Fichier'}
                  </div>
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

      {debugInfo.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Log en temps réel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm max-h-40 overflow-y-auto">
              {debugInfo.map((info, index) => (
                <div key={index} className="mb-1">{info}</div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informations détaillées</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p><strong>WebTorrent:</strong> {webTorrentReady ? '✅ Prêt' : '❌ Non prêt'}</p>
              <p><strong>Support WebRTC:</strong> {typeof window !== 'undefined' && window?.RTCPeerConnection ? '✅ Oui' : '❌ Non'}</p>
              <p><strong>Service Worker:</strong> {typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? '✅ Oui' : '❌ Non'}</p>
            </div>
            <div>
              {torrentName && <p><strong>Nom du torrent:</strong> {torrentName}</p>}
              {totalSize > 0 && <p><strong>Taille totale:</strong> {formatBytes(totalSize)}</p>}
              {files.length > 0 && <p><strong>Nombre de fichiers:</strong> {files.length}</p>}
            </div>
          </div>
          <div className="mt-4">
            <p><strong>Magnet Link:</strong></p>
            <code className="text-xs break-all block p-2 bg-gray-100 rounded mt-1">{magnetLink}</code>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}