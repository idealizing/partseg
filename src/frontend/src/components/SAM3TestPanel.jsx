import React, { useState, useCallback } from 'react'
import { useApiConfig } from '../context/ApiConfigContext'
import axios from 'axios'

const SAM3TestPanel = () => {
  const { config } = useApiConfig()
  
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [prompts, setPrompts] = useState('')
  const [scoreThreshold, setScoreThreshold] = useState(0.3)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [dragOver, setDragOver] = useState(false)

  // 文件选择
  const handleFileSelect = useCallback((selectedFile) => {
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
    setResult(null)
    setError(null)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  const handleFileInput = useCallback((e) => {
    const files = Array.from(e.target.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  // 执行分割
  const handleSegment = useCallback(async () => {
    if (!file || !prompts.trim()) {
      setError('请先选择图像并输入分割词')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('prompts', prompts)
      formData.append('score_threshold', scoreThreshold.toString())

      const response = await axios.post('/api/v1/sam3-test/segment-direct', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000
      })

      setResult(response.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || '分割失败')
    } finally {
      setLoading(false)
    }
  }, [file, prompts, scoreThreshold])

  // 重置
  const handleReset = useCallback(() => {
    setFile(null)
    setPreview(null)
    setPrompts('')
    setResult(null)
    setError(null)
  }, [])

  // 快速填充
  const quickPrompts = [
    { label: '狗的部件', prompts: 'head, body, leg, tail, ear, eye, nose' },
    { label: '汽车部件', prompts: 'wheel, door, window, headlight, mirror' },
    { label: '人物部件', prompts: 'head, face, body, arm, leg, hand' },
    { label: '飞机部件', prompts: 'wing, engine, tail, fuselage, wheel' },
  ]

  // 样式
  const containerStyle = {
    padding: '24px',
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const uploadStyle = {
    border: `3px dashed ${dragOver ? '#667eea' : '#ddd'}`,
    borderRadius: '12px',
    padding: preview ? '20px' : '40px',
    textAlign: 'center',
    background: dragOver ? '#f0f4ff' : '#fafafa',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    marginBottom: '20px',
  }

  const rowStyle = {
    marginBottom: '20px',
  }

  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '8px',
    color: '#333',
  }

  const inputStyle = {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
  }

  const textareaStyle = {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    minHeight: '100px',
    resize: 'vertical',
    boxSizing: 'border-box',
  }

  const buttonStyle = (type = 'primary', disabled = false) => ({
    background: type === 'primary' 
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : '#666',
    color: 'white',
    border: 'none',
    padding: '12px 30px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    marginRight: '10px',
    opacity: disabled ? 0.6 : 1,
  })

  const quickButtonStyle = {
    background: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '15px',
    padding: '6px 12px',
    fontSize: '12px',
    cursor: 'pointer',
    marginRight: '8px',
    marginBottom: '8px',
    color: '#666',
  }

  const errorStyle = {
    background: '#ffebee',
    color: '#f44336',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '15px',
    borderLeft: '4px solid #f44336',
  }

  const resultStyle = {
    background: '#e8f5e9',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '20px',
  }

  const imageContainerStyle = {
    marginTop: '20px',
    textAlign: 'center',
  }

  const imageStyle = {
    maxWidth: '100%',
    maxHeight: '600px',
    borderRadius: '8px',
    border: '1px solid #ddd',
  }

  return (
    <div style={containerStyle}>
      <h3 style={{ marginTop: 0, marginBottom: '8px' }}>🧪 SAM3 分割测试</h3>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        自定义分割词，测试 SAM3 的分割效果。输入多个分割词（用逗号分隔），查看每个词的分割结果。
      </p>

      {/* 上传区域 */}
      <div
        style={uploadStyle}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('sam3-file-input').click()}
      >
        {preview ? (
          <div>
            <img
              src={preview}
              alt="预览"
              style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', borderRadius: '8px' }}
            />
            <p style={{ marginTop: '12px', color: '#666' }}>{file?.name}</p>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>📷</div>
            <div style={{ fontSize: '16px', color: '#666', marginBottom: '10px' }}>
              拖拽图片到这里，或点击选择
            </div>
            <div style={{ fontSize: '14px', color: '#999' }}>
              支持 JPG, PNG 格式
            </div>
          </div>
        )}
        <input
          id="sam3-file-input"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />
      </div>

      {/* 分割词输入 */}
      <div style={rowStyle}>
        <label style={labelStyle}>分割词（用逗号分隔）</label>
        <textarea
          style={textareaStyle}
          placeholder="输入分割词，例如：head, body, leg, tail"
          value={prompts}
          onChange={(e) => setPrompts(e.target.value)}
          disabled={loading}
        />
        
        {/* 快速填充 */}
        <div style={{ marginTop: '10px' }}>
          <span style={{ fontSize: '12px', color: '#888', marginRight: '10px' }}>快速填充：</span>
          {quickPrompts.map((item) => (
            <button
              key={item.label}
              style={quickButtonStyle}
              onClick={() => setPrompts(item.prompts)}
              disabled={loading}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 分数阈值 */}
      <div style={rowStyle}>
        <label style={labelStyle}>
          分数阈值: {scoreThreshold.toFixed(2)}
        </label>
        <input
          type="range"
          min="0.1"
          max="0.9"
          step="0.05"
          value={scoreThreshold}
          onChange={(e) => setScoreThreshold(parseFloat(e.target.value))}
          style={{ width: '100%' }}
          disabled={loading}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#888' }}>
          <span>低（更多结果）</span>
          <span>高（更精准）</span>
        </div>
      </div>

      {/* 操作按钮 */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          style={buttonStyle('primary', loading || !file || !prompts.trim())}
          onClick={handleSegment}
          disabled={loading || !file || !prompts.trim()}
        >
          {loading ? '⏳ 分割中...' : '🔬 开始分割'}
        </button>
        
        {(file || result) && (
          <button
            style={buttonStyle('secondary', loading)}
            onClick={handleReset}
            disabled={loading}
          >
            🔄 重置
          </button>
        )}
      </div>

      {/* 错误提示 */}
      {error && (
        <div style={errorStyle}>
          <strong>错误:</strong> {error}
        </div>
      )}

      {/* 结果展示 */}
      {result && (
        <div style={resultStyle}>
          <h4 style={{ margin: '0 0 12px 0' }}>
            ✅ 分割完成：找到 {result.total_masks} 个区域
          </h4>
          
          {/* 结果图像 */}
          {result.visualization_url && (
            <div style={imageContainerStyle}>
              <img
                src={`http://localhost:8000${result.visualization_url}`}
                alt="分割结果"
                style={imageStyle}
              />
            </div>
          )}
          
          {/* 结果列表 */}
          {result.results && result.results.length > 0 && (
            <div style={{ marginTop: '20px' }}>
              <h5 style={{ margin: '0 0 10px 0' }}>分割结果：</h5>
              <div style={{ 
                maxHeight: '200px', 
                overflow: 'auto',
                background: '#fff',
                borderRadius: '8px',
                padding: '10px'
              }}>
                {result.results.map((r, idx) => (
                  <div key={idx} style={{
                    padding: '8px 12px',
                    borderBottom: idx < result.results.length - 1 ? '1px solid #eee' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <span style={{ fontWeight: 500 }}>{r.prompt}</span>
                    <span style={{ color: '#666', fontSize: '13px' }}>
                      Score: {r.score.toFixed(2)} | Area: {r.area.toLocaleString()} px
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 使用说明 */}
      <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
        <h4 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>💡 使用说明</h4>
        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#666' }}>
          <li>上传一张图片</li>
          <li>输入想分割的部件名称，用逗号分隔</li>
          <li>调整分数阈值过滤低置信度结果</li>
          <li>点击"开始分割"查看结果</li>
          <li>分割结果会以不同颜色叠加显示</li>
        </ul>
      </div>
    </div>
  )
}

export default SAM3TestPanel
