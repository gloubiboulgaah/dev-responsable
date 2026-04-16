'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoaderOne } from '@/components/ui/loader'

export default function TestTorrentDebugPage() {
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('Non initialisé')
  const [error, setError] = useState(null)
  const [webTorrentReady, setWebTorrentReady] = useState(false)
  const [debugInfo, setDebugInfo] = useState([])
  const [selectedTorrent, setSelectedTorrent] = useState('big-buck-bunny')
  const videoRef = useRef(null)

  // Différents torrents de test
  const testTorrents = {
    'big-buck-bunny': {
      name: 'Big Buck Bunny (Test populaire)',
      magnet: 'magnet:?xt=urn:btih:dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c&dn=Big+Buck+Bunny&tr=udp%3A%2F%2Fexplodie.org%3A6969&tr=udp%3A%2F%2Ftracker.coppersurfer.tk%3A6969&tr=udp%3A%2F%2Ftracker.empire-js.us%3A1337&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.fastcast.nz&tr=wss%3A%2F%2Ftracker.openwebtorrent.com'
    },
    'sintel': {
      name: 'Sintel (Film libre)',
      magnet: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel&tr=udp%3A%2F%2Fexplodie.org%3A6969&tr=udp%3A%2F%2Ftracker.coppersurfer.tk%3A6969&tr=udp%3A%2F%2Ftracker.empire-js.us%3A1337&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337&tr=wss%3A%2F%2Ftracker.btorrent.xyz&tr=wss%3A%2F%2Ftracker.fastcast.nz&tr=wss%3A%2F%2Ftracker.openwebtorrent.com'
    },
    'original': {
      name: 'La Nuit des clowns (Original)',
      magnet: 'magnet:?xt=urn:btih:DTV5XQV2I2GOYDFQQ2C3O6IOC7NIDKH6&tr=udp://tracker.opentrackr.org:1337/announce&tr=udp://p4p.arenabg.com:1337/announce&tr=udp://open.stealth.si:80/announce&tr=udp://exodus.desync.com:6969/announce&tr=udp://explodie.org:6969/announce'
    }
  }

  const addDebugInfo = (message) => {
    const timestamp = new Date().toLocaleTimeString()
    setDebugInfo(prev => [...prev, `[${timestamp}] ${message}`].slice(-15))
    console.log(`[DEBUG] ${message}`)
  }

  useEffect(() => {
    const loadWebTorrent = () => {
      if (typeof window === 'undefined') return
      
      addDebugInfo('Chargement de WebTorrent...')
      
      if (window.WebTorrent) {
        setStatus('WebTorrent déjà chargé')
        setWebTorrentReady(true)
        addDebugInfo('WebTorrent déjà disponible')
        return
      }

      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/webtorrent@latest/webtorrent.min.js'
      script.onload = () => {
        if (window.WebTorrent) {
          setStatus('WebTorrent chargé avec succès')
          setWebTorrentReady(true)
          addDebugInfo('WebTorrent chargé depuis CDN')
        } else {
          setStatus('Erreur de chargement WebTorrent')
          setWebTorrentReady(false)
          addDebugInfo('Erreur: WebTorrent non disponible après chargement')
        }
      }
      script.onerror = () => {
        setStatus('Erreur de chargement du script WebTorrent')
        setWebTorrentReady(false)
        addDebugInfo('Erreur: Impossible de charger le script WebTorrent')
      }
      document.head.appendChild(script)
    }

    loadWebTorrent()
  }, [])

  const startStreaming = () => {
    if (!webTorrentReady) {
      setError('WebTorrent non prêt')
      addDebugInfo('❌ WebTorrent non prêt')
      return
    }

    setLoading(true)
    setError(null)
    addDebugInfo(`🚀 Début du streaming avec: ${testTorrents[selectedTorrent].name}`)
    
    try {
      const client = new window.WebTorrent()
      addDebugInfo('✅ Client WebTorrent créé')
      
      // Stocker le client globalement pour debug
      window.webTorrentClient = client
      
      const magnetLink = testTorrents[selectedTorrent].magnet
      addDebugInfo(`🧲 Ajout du magnet...`)
      
      const torrent = client.add(magnetLink)
      
      torrent.on('metadata', () => {
        addDebugInfo(`📁 Métadonnées reçues: ${torrent.name}`)
        addDebugInfo(`📊 Taille: ${(torrent.length / 1024 / 1024).toFixed(2)} MB`)
        addDebugInfo(`📄 Fichiers: ${torrent.files.length}`)
        setStatus(`Torrent: ${torrent.name}`)
        setLoading(false)
        
        // Trouver un fichier vidéo
        const videoFile = torrent.files.find(file => 
          /\.(mp4|webm|mkv|avi)$/i.test(file.name)
        )
        
        if (videoFile) {
          addDebugInfo(`🎬 Fichier vidéo trouvé: ${videoFile.name}`)
          videoFile.select()
          addDebugInfo('⬇️ Téléchargement prioritaire du fichier vidéo')
          
          // Essayer de créer l'URL après un délai
          setTimeout(() => {
            videoFile.getBlobURL((err, url) => {
              if (err) {
                addDebugInfo(`❌ Erreur URL blob: ${err.message}`)
              } else if (url && videoRef.current) {
                videoRef.current.src = url
                addDebugInfo('✅ URL vidéo créée et assignée')
              }
            })
          }, 3000)
        }
      })

      torrent.on('download', () => {
        const progress = (torrent.progress * 100).toFixed(1)
        const speed = (torrent.downloadSpeed / 1024 / 1024).toFixed(2)
        const downloaded = (torrent.downloaded / 1024 / 1024).toFixed(2)
        addDebugInfo(`⬇️ ${progress}% - ${speed} MB/s - ${torrent.numPeers} peers - ${downloaded} MB`)
      })

      torrent.on('wire', (wire) => {
        addDebugInfo(`🔗 Nouvelle connexion: ${wire.remoteAddress || 'Adresse inconnue'}`)
      })

    } catch (err) {
      addDebugInfo(`❌ Erreur lors du démarrage: ${err.message}`)
      setError(`Erreur: ${err.message}`)
      setLoading(false)
    }
  }

  const clearDebug = () => {
    setDebugInfo([])
  }

  const forcePlay = () => {
    if (videoRef.current && videoRef.current.src) {
      addDebugInfo('🎬 Tentative de lecture forcée...')
      videoRef.current.play().then(() => {
        addDebugInfo('✅ Lecture démarrée')
      }).catch(err => {
        addDebugInfo(`❌ Erreur lecture: ${err.message}`)
      })
    } else {
      addDebugInfo('❌ Aucune source vidéo disponible')
    }
  }

  const checkVideoStatus = () => {
    if (videoRef.current) {
      const video = videoRef.current
      addDebugInfo(`📺 Video src: ${video.src ? 'Défini' : 'Non défini'}`)
      addDebugInfo(`📺 Video duration: ${video.duration || 'Non défini'}`)
      addDebugInfo(`📺 Video readyState: ${video.readyState}`)
      addDebugInfo(`📺 Video networkState: ${video.networkState}`)
    } else {
      addDebugInfo(`❌ Référence vidéo non trouvée`)
    }
  }

  const forceDownload = () => {
    addDebugInfo('🚀 Forçage du téléchargement...')
    
    if (window.webTorrentClient && window.webTorrentClient.torrents.length > 0) {
      const torrent = window.webTorrentClient.torrents[0]
      addDebugInfo(`📊 Torrent actuel: ${torrent.name}`)
      addDebugInfo(`📊 Progression: ${(torrent.progress * 100).toFixed(2)}%`)
      addDebugInfo(`📊 Téléchargé: ${(torrent.downloaded / 1024 / 1024).toFixed(2)} MB`)
      addDebugInfo(`📊 Peers: ${torrent.numPeers}`)
      
      const videoFile = torrent.files.find(f => f.name.includes('.mp4'))
      if (videoFile) {
        addDebugInfo('🎬 Fichier vidéo trouvé dans le torrent')
        
        // Forcer la priorité maximale
        videoFile.priority = 20
        addDebugInfo('⚡ Priorité maximale définie')
        
        // Essayer renderTo directement
        try {
          videoFile.renderTo(videoRef.current, (err) => {
            if (err) {
              addDebugInfo(`❌ renderTo échoué: ${err.message}`)
            } else {
              addDebugInfo('✅ renderTo réussi')
            }
          })
        } catch (renderErr) {
          addDebugInfo(`❌ Erreur renderTo: ${renderErr.message}`)
        }
      }
    } else {
      addDebugInfo(`❌ Aucun torrent actif trouvé`)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Debug Streaming Torrent</h1>
        <p className="text-muted-foreground">
          Version de debug avec torrents de test populaires
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sélection du torrent</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {Object.entries(testTorrents).map(([key, torrent]) => (
              <label key={key} className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="torrent"
                  value={key}
                  checked={selectedTorrent === key}
                  onChange={(e) => setSelectedTorrent(e.target.value)}
                  className="text-blue-600"
                />
                <span>{torrent.name}</span>
              </label>
            ))}
          </div>
          
          <div className="text-sm text-gray-600">
            <strong>Recommandation:</strong> Commencez par "Big Buck Bunny" qui a beaucoup de peers WebTorrent
          </div>
        </CardContent>
      </Card>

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

          <div className="flex gap-2 flex-wrap">
            <Button 
              onClick={startStreaming} 
              disabled={loading || !webTorrentReady}
              className="flex-1"
            >
              {loading ? (
                <>
                  <LoaderOne />
                  <span className="ml-2">Test en cours...</span>
                </>
              ) : (
                'Tester le streaming'
              )}
            </Button>
            
            <Button 
              onClick={clearDebug}
              variant="outline"
            >
              Clear Debug
            </Button>
            
            <Button 
              onClick={forcePlay}
              variant="secondary"
            >
              ▶️ Force Play
            </Button>
            
            <Button 
              onClick={checkVideoStatus}
              variant="outline"
            >
              📺 Check Video
            </Button>
            
            <Button 
              onClick={forceDownload}
              variant="destructive"
            >
              🚀 Force Download
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Log de debug en temps réel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm max-h-60 overflow-y-auto">
            {debugInfo.length === 0 ? (
              <div className="text-gray-500">Aucun log pour le moment...</div>
            ) : (
              debugInfo.map((info, index) => (
                <div key={index} className="mb-1">{info}</div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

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
          <CardTitle>Diagnostic système</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><strong>WebTorrent:</strong> {webTorrentReady ? '✅ Prêt' : '❌ Non prêt'}</p>
          <p><strong>WebRTC:</strong> {typeof window !== 'undefined' && window?.RTCPeerConnection ? '✅ Supporté' : '❌ Non supporté'}</p>
          <p><strong>Service Worker:</strong> {typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? '✅ Supporté' : '❌ Non supporté'}</p>
          <p><strong>Navigateur:</strong> {typeof navigator !== 'undefined' ? navigator.userAgent.split(' ').pop() : 'Inconnu'}</p>
        </CardContent>
      </Card>
    </div>
  )
}