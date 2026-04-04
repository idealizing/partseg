import React, { useState } from 'react'
import { useApiConfig } from '../context/ApiConfigContext'

const ImageGenerator = () => {
  const { getApiKey, config } = useApiConfig()
  const [prompt, setPrompt] = useState('')
  const [size, setSize] = useState('1024x1024')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [generatedImages, setGeneratedImages] = useState([])
  const [currentImage, setCurrentImage] = useState(null)

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('请输入图像描述')
      return
    }

    setLoading(true)
    setError(null)
    setCurrentImage(null)

    try {
      const response = await fetch('http://localhost:8000/api/v1/image/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          size: size,
          api_key: getApiKey() || undefined,
        }),
      })

      const data = await response.json()

      if (data.success) {
        const imageUrl = `http://localhost:8000${data.data.path}`
        setCurrentImage({
          url: imageUrl,
          filename: data.data.filename,
          prompt: data.data.prompt,
        })
        setGeneratedImages(prev => [
          {
            url: imageUrl,
            filename: data.data.filename,
            prompt: data.data.prompt,
            timestamp: new Date().toLocaleString(),
          },
          ...prev.slice(0, 9),
        ])
      } else {
        setError(data.message || '图像生成失败')
      }
    } catch (err) {
      setError('请求失败: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = (url, filename) => {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  }

  const containerStyle = {
    display: 'flex',
    gap: '20px',
    marginTop: '20px',
  }

  const inputSectionStyle = {
    flex: '0 0 400px',
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
  }

  const resultSectionStyle = {
    flex: '1',
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
  }

  const textareaStyle = {
    width: '100%',
    height: '120px',
    padding: '15px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '16px',
    resize: 'vertical',
    marginBottom: '15px',
  }

  const selectStyle = {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '16px',
    marginBottom: '20px',
    background: 'white',
  }

  const buttonStyle = {
    background: loading
      ? '#ccc'
      : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '15px 40px',
    borderRadius: '25px',
    fontSize: '18px',
    cursor: loading ? 'not-allowed' : 'pointer',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
  }

  const errorStyle = {
    background: '#ffebee',
    color: '#f44336',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '15px',
    borderLeft: '4px solid #f44336',
  }

  const imageContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  }

  const imageStyle = {
    maxWidth: '100%',
    maxHeight: '500px',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
  }

  const promptDisplayStyle = {
    marginTop: '15px',
    padding: '10px 15px',
    background: '#f5f7fa',
    borderRadius: '8px',
    color: '#666',
    textAlign: 'center',
  }

  const historyTitleStyle = {
    marginTop: '30px',
    marginBottom: '15px',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    borderBottom: '2px solid #667eea',
    paddingBottom: '10px',
  }

  const historyGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: '15px',
    marginTop: '15px',
  }

  const historyItemStyle = {
    cursor: 'pointer',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s',
  }

  const historyImageStyle = {
    width: '100%',
    height: '150px',
    objectFit: 'cover',
  }

  const labelStyle = {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    color: '#333',
  }

  const placeholderStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '400px',
    color: '#999',
  }

  return (
    <div style={containerStyle}>
      {/* 左侧输入区 */}
      <div style={inputSectionStyle}>
        <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#333' }}>
          🎨 图像生成
        </h3>
        
        <label style={labelStyle}>图像描述</label>
        <textarea
          style={textareaStyle}
          placeholder="描述你想要生成的图像...&#10;例如：一只可爱的柴犬在樱花树下，动漫风格"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={loading}
        />

        <label style={labelStyle}>图像尺寸</label>
        <select
          style={selectStyle}
          value={size}
          onChange={(e) => setSize(e.target.value)}
          disabled={loading}
        >
          <option value="1024x1024">1024 × 1024 (正方形)</option>
          <option value="512x512">512 × 512 (小尺寸)</option>
          <option value="768x768">768 × 768 (中等)</option>
        </select>

        <button
          style={buttonStyle}
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
        >
          {loading ? (
            <>
              <span className="spinner">⏳</span>
              生成中...
            </>
          ) : (
            <>
              <span>✨</span>
              生成图像
            </>
          )}
        </button>

        {error && (
          <div style={errorStyle}>
            <strong>错误:</strong> {error}
          </div>
        )}

        <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#666' }}>
            💡 提示
          </h4>
          <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#666' }}>
            <li>使用具体、详细的描述</li>
            <li>可以指定风格：动漫、写实、油画等</li>
            <li>描述光线、颜色等细节</li>
          </ul>
        </div>
      </div>

      {/* 右侧结果区 */}
      <div style={resultSectionStyle}>
        <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#333' }}>
          🖼️ 生成结果
        </h3>

        {currentImage ? (
          <div style={imageContainerStyle}>
            <img
              src={currentImage.url}
              alt={currentImage.prompt}
              style={imageStyle}
            />
            <div style={promptDisplayStyle}>
              <strong>提示词:</strong> {currentImage.prompt}
            </div>
            <div style={{ marginTop: '15px' }}>
              <button
                style={{
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  padding: '10px 25px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  marginRight: '10px',
                }}
                onClick={() => handleDownload(currentImage.url, currentImage.filename)}
              >
                📥 下载
              </button>
              <button
                style={{
                  background: 'white',
                  color: '#667eea',
                  border: '1px solid #667eea',
                  padding: '10px 25px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                }}
                onClick={() => window.open(currentImage.url, '_blank')}
              >
                🔍 查看原图
              </button>
            </div>
          </div>
        ) : (
          <div style={placeholderStyle}>
            <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎨</div>
            <div>输入描述并点击生成按钮</div>
            <div style={{ fontSize: '14px', marginTop: '10px', color: '#aaa' }}>
              当前模型: {config.image_model || 'GLM-CogView3-Flash'}
            </div>
          </div>
        )}

        {/* 历史记录 */}
        {generatedImages.length > 0 && (
          <div>
            <h4 style={historyTitleStyle}>📚 生成历史</h4>
            <div style={historyGridStyle}>
              {generatedImages.map((img, index) => (
                <div
                  key={index}
                  style={historyItemStyle}
                  onClick={() => setCurrentImage(img)}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  <img
                    src={img.url}
                    alt={img.prompt}
                    style={historyImageStyle}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ImageGenerator
