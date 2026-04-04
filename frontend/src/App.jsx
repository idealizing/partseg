import React, { useState, useCallback } from 'react'
import axios from 'axios'
import './App.css'

const API_BASE = '/api/v1'

function App() {
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [taskId, setTaskId] = useState(null)
  const [status, setStatus] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      handleFile(file)
    }
  }, [])

  const handleFile = (file) => {
    setImage(file)
    setPreview(URL.createObjectURL(file))
    setResult(null)
    setError(null)
  }

  const handleUpload = async () => {
    if (!image) return

    setLoading(true)
    setError(null)

    try {
      // Upload file
      const formData = new FormData()
      formData.append('file', image)
      const uploadRes = await axios.post(`${API_BASE}/upload`, formData)
      const fileId = uploadRes.data.file_id

      // Start segmentation
      const segRes = await axios.post(`${API_BASE}/segment`, null, {
        params: { file_id: fileId, max_depth: 2 }
      })
      setTaskId(segRes.data.task_id)

      // Poll for status
      pollStatus(segRes.data.task_id)
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      setLoading(false)
    }
  }

  const pollStatus = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/tasks/${id}`)
      setStatus(res.data.status)

      if (res.data.status === 'completed') {
        const resultRes = await axios.get(`${API_BASE}/tasks/${id}/result`)
        setResult(resultRes.data)
        setLoading(false)
      } else if (res.data.status === 'failed') {
        setError(res.data.error || 'Segmentation failed')
        setLoading(false)
      } else {
        setTimeout(() => pollStatus(id), 1000)
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message)
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>PartSegment</h1>
        <p>Automated Part Segmentation based on SAM3 and VLM</p>
      </header>

      <main className="main">
        <div
          className="upload-area"
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          {preview ? (
            <img src={preview} alt="Preview" className="preview" />
          ) : (
            <div className="upload-placeholder">
              <p>Drag & drop an image here</p>
              <p>or</p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFile(e.target.files[0])}
                id="file-input"
              />
              <label htmlFor="file-input" className="button">
                Choose File
              </label>
            </div>
          )}
        </div>

        <div className="controls">
          <button
            className="button primary"
            onClick={handleUpload}
            disabled={!image || loading}
          >
            {loading ? 'Processing...' : 'Start Segmentation'}
          </button>

          {status && (
            <div className="status">
              Status: {status}
            </div>
          )}

          {error && (
            <div className="error">
              Error: {error}
            </div>
          )}
        </div>

        {result && (
          <div className="results">
            <h2>Results</h2>
            <p>Found {result.total_parts} parts</p>
            <ul className="parts-list">
              {result.parts.map((part, i) => (
                <li key={i} className="part-item">
                  <span className="part-label">{part.label}</span>
                  <span className="part-score">{(part.score * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>PartSegment v1.0.0 | Powered by SAM3 and VLM</p>
      </footer>
    </div>
  )
}

export default App
