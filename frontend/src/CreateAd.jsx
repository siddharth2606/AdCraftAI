
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './CreateAd.css'
import API_BASE_URL from './api'

function CreateAd() {
  const navigate = useNavigate()
  const token = sessionStorage.getItem('adminToken')

  const [prompt, setPrompt] = useState('')
  const [narration, setNarration] = useState('')
  const [generatedImage, setGeneratedImage] = useState('')
  const [generatedVideo, setGeneratedVideo] = useState('')
  const [uploadedImage, setUploadedImage] = useState(null)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [voiceGender, setVoiceGender] = useState('male')
  const [language, setLanguage] = useState('auto')
  const [loading, setLoading] = useState(false)
  const [videoLoading, setVideoLoading] = useState(false)
  const [error, setError] = useState('')
  const [videoImageFile, setVideoImageFile] = useState(null)
  const [videoFile, setVideoFile] = useState(null)
  const [videoPrompt, setVideoPrompt] = useState('')

  const handleUnauthorized = () => {
    sessionStorage.removeItem('adminToken')
    navigate('/admin')
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG and WEBP images are supported.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be under 10 MB.')
      return
    }

    setUploadedImage(URL.createObjectURL(file))
    setUploadedFile(file)
    setError('')
  }

  const handleGenerate = async () => {
    if (!prompt.trim()) return

    setLoading(true)
    setError('')
    setGeneratedImage('')
    setGeneratedVideo('')

    try {
      const formData = new FormData()
      formData.append('prompt', prompt.trim())

      if (uploadedFile) {
        formData.append('image', uploadedFile)
      }

      const response = await fetch(
        `${API_BASE_URL}/api/generate-image`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      )

      if (response.status === 401) {
        handleUnauthorized()
        return
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Image generation failed.')
      }

      setGeneratedImage(data.image)

    } catch (err) {
      setError(err.message || 'Image generation failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) {
      setError('Please enter your video advertisement prompt first.')
      return
    }

    setVideoLoading(true)
    setError('')
    setGeneratedVideo('')

    try {
      const formData = new FormData()

      formData.append('prompt', videoPrompt.trim())
      formData.append('narration', narration)
      formData.append('voice_gender', voiceGender)
      formData.append('language', language)

      if (videoImageFile) {
        formData.append('image', videoImageFile)
      }

      if (videoFile) {
        formData.append('video', videoFile)
      }

      const response = await fetch(
        `${API_BASE_URL}/api/generate-video`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      )

      if (response.status === 401) {
        handleUnauthorized()
        return
      }

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Video generation failed.')
      }

      const videoBlob = await response.blob()
      const videoUrl = URL.createObjectURL(videoBlob)

      setGeneratedVideo(videoUrl)

    } catch (err) {
      console.error('Video Generation Error:', err)
      setError(err.message || 'Something went wrong.')
    } finally {
      setVideoLoading(false)
    }
  }

  const handleVideoImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG and WEBP images are allowed.')
      return
    }

    setVideoImageFile(file)
    setVideoFile(null)
    setError('')
  }

  const handleReferenceVideoUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(file.type)) {
      setError('Only MP4, MOV and WEBM videos are allowed.')
      return
    }

    setVideoFile(file)
    setVideoImageFile(null)
    setError('')
  }

  return (
    <div className="create-ad-page">
      <div className="studio-header">
        <div>
          <span className="studio-label">ADCRAFTAI WORKSPACE</span>
          <h1>Creative Studio</h1>
          <p>Create professional image and video advertisements with AI.</p>
        </div>

        <div className="studio-status">
          <span />
          Workspace Ready
        </div>
      </div>

      <div className="studio-workspace">
        <div className="prompt-panel">
          <div className="prompt-heading">
            <div>
              <h2>What would you like to create?</h2>
              <p>Describe your product and advertisement idea.</p>
            </div>
            <span className="prompt-sparkle">✦</span>
          </div>

          <label className="field-label" htmlFor="ad-prompt">
            Advertisement Prompt
          </label>

          <textarea
            id="ad-prompt"
            className="prompt-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your product, scenes, camera movements, lighting and advertisement style..."
          />

          <div className="image-upload-section">
            <label htmlFor="product-image" className="upload-label">
              <span>📁 Upload Product Image <small>(Optional)</small></span>
              <small>PNG, JPG or WEBP — Max 10 MB</small>
            </label>

            <input
              id="product-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
            />

            {uploadedImage && (
              <div className="uploaded-image-preview">
                <img src={uploadedImage} alt="Uploaded product" />
                <button
                  type="button"
                  onClick={() => {
                    setUploadedImage(null)
                    setUploadedFile(null)
                    document.getElementById('product-image').value = ''
                  }}
                >
                  Remove image
                </button>
              </div>
            )}
          </div>

          <div className="prompt-bottom">
            <span>{prompt.length} characters</span>
            <button
              type="button"
              className="generate-image-btn"
              disabled={!prompt.trim() || loading}
              onClick={handleGenerate}
            >
              {loading ? 'Generating Image...' : '✨ Generate Image Ad'}
            </button>
          </div>

          <div className="video-settings">
            <div className="video-section-heading">
              <div className="video-heading-icon">▶</div>
              <div>
                <h2>Video Advertisement</h2>
                <p>Generate a cinematic video directly from your prompt.</p>
              </div>
            </div>

            <div className="video-info">
              <span>🎬</span>
              <p>
                No image generation required. Your prompt is enough to create
                a video. Product image upload is optional.
              </p>
            </div>

            <label className="field-label" htmlFor="video-prompt">
              Video Advertisement Prompt
            </label>

            <textarea
              id="video-prompt"
              className="prompt-textarea"
              value={videoPrompt}
              onChange={(e) => setVideoPrompt(e.target.value)}
              placeholder="Describe your video advertisement, product, location, scenes and camera movements..."
            />

            <div className="video-upload-options">
              <div className="video-upload-box">
                <label>Upload Product / Location Image (Optional)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleVideoImageUpload}
                />
                {videoImageFile && (
                  <p>Selected: {videoImageFile.name}</p>
                )}
              </div>

              <div className="video-upload-box">
                <label>Upload Reference Video (Optional)</label>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  onChange={handleReferenceVideoUpload}
                />
                {videoFile && (
                  <p>Selected: {videoFile.name}</p>
                )}
              </div>
            </div>

            <div className="voice-section">
              <label className="field-label" htmlFor="voice-narration">
                Voice Narration <span>(Optional)</span>
              </label>

              <textarea
                id="voice-narration"
                className="narration-textarea"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Enter the words you want the AI voice to speak. Leave empty to use your advertisement prompt."
              />

              <div className="voice-controls">
                <div className="voice-control">
                  <label className="field-label" htmlFor="voice-gender">
                    Voice
                  </label>
                  <select
                    id="voice-gender"
                    value={voiceGender}
                    onChange={(e) => setVoiceGender(e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div className="voice-control">
                  <label className="field-label" htmlFor="voice-language">
                    Language
                  </label>
                  <select
                    id="voice-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="auto">Auto Detect</option>
                    <option value="hindi">Hindi</option>
                    <option value="english">English</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="generate-video-btn"
              onClick={handleGenerateVideo}
              disabled={!videoPrompt.trim() || videoLoading}
            >
              {videoLoading ? (
                <>⏳ Generating Video...</>
              ) : (
                <>🎬 Generate Video Ad</>
              )}
            </button>

            <p className="video-time-note">
              Video generation may take a few minutes. Please keep this page open.
            </p>
          </div>

          {error && <p className="studio-error">{error}</p>}
        </div>

        <div className="result-panel">
          <div className="result-heading">
            <h2>Creative Preview</h2>
            <span>YOUR OUTPUT</span>
          </div>

          {loading || videoLoading ? (
            <div className="empty-preview">
              <div className="preview-icon">✦</div>
              <h3>{videoLoading ? 'Creating your video...' : 'Creating your image...'}</h3>
              <p>Please wait. This may take a few minutes.</p>
            </div>

          ) : generatedVideo ? (
            <div className="output-preview">
              <video src={generatedVideo} controls playsInline />
              <a
                href={generatedVideo}
                download="AdCraftAI-Advertisement.mp4"
                className="download-image-btn"
              >
                ⬇ Download MP4 Advertisement
              </a>
            </div>

          ) : generatedImage ? (
            <div className="output-preview">
              <img src={generatedImage} alt="Generated advertisement" />
              <a
                href={generatedImage}
                download="AdCraftAI-Advertisement.png"
                className="download-image-btn"
              >
                ⬇ Download Image
              </a>
            </div>

          ) : (
            <div className="empty-preview">
              <div className="preview-icon">✦</div>
              <h3>Your creativity starts here</h3>
              <p>Your generated image and video advertisements will appear here.</p>
            </div>
          )}
        </div>
      </div>

      <div className="studio-note">
        <span>✦</span>
        <p>One prompt. Multiple creative possibilities.</p>
      </div>
    </div>
  )
}

export default CreateAd
