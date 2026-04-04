import React, { useState, useRef, useEffect } from 'react'
import { useApiConfig } from '../context/ApiConfigContext'

const VLMChat = () => {
  const { getApiKey, config } = useApiConfig()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSelectImage = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const clearImage = () => {
    setSelectedImage(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const sendMessage = async () => {
    if (!input.trim() && !selectedImage) return
    
    if (!config.has_key) {
      setMessages(prev => [...prev, { role: 'system', content: '请先在 API 设置中配置 API Key' }])
      return
    }

    const userMessage = { role: 'user', content: input, image: selectedImage }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      setMessages(prev => [...prev, { role: 'system', content: '🤖 正在调用 API...', isLoading: true }])

      const formData = new FormData()
      formData.append('message', input)
      formData.append('api_key', getApiKey())
      if (selectedImage) {
        formData.append('image', selectedImage)
      }

      const response = await fetch('http://localhost:8000/api/v1/vlm/chat', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      setMessages(prev => prev.filter(m => !m.isLoading))
      
      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `❌ 错误: ${data.error}` }])
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
      }
    } catch (error) {
      setMessages(prev => prev.filter(m => !m.isLoading))
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ 网络错误: ${error.message}` }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const containerStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    marginTop: '20px',
    maxWidth: '800px',
    margin: '20px auto',
  }

  const messagesStyle = {
    height: '400px',
    overflowY: 'auto',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '15px',
    marginBottom: '15px',
    background: '#fafafa',
  }

  const messageStyle = (role) => ({
    maxWidth: '80%',
    padding: '10px 15px',
    borderRadius: '12px',
    marginBottom: '10px',
    wordBreak: 'break-word',
    alignSelf: role === 'user' ? 'flex-end' : 'flex-start',
    background: role === 'user' ? '#667eea' : role === 'system' ? '#fff3e0' : '#fff',
    color: role === 'user' ? '#fff' : '#333',
    border: role === 'assistant' ? '1px solid #e0e0e0' : 'none',
    marginLeft: role === 'user' ? 'auto' : '0',
  })

  const inputAreaStyle = {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
  }

  const inputStyle = {
    flex: '1',
    minWidth: '200px',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    outline: 'none',
  }

  const buttonStyle = {
    padding: '12px 24px',
    background: loading ? '#ccc' : '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: loading ? 'not-allowed' : 'pointer',
    fontSize: '14px',
  }

  const imagePreviewStyle = {
    maxWidth: '150px',
    maxHeight: '100px',
    borderRadius: '8px',
    marginTop: '5px',
    position: 'relative',
  }

  const clearBtnStyle = {
    position: 'absolute',
    top: '-8px',
    right: '-8px',
    background: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '20px',
    height: '20px',
    cursor: 'pointer',
    fontSize: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }

  return (
    <div style={containerStyle}>
      <h2 style={{ marginTop: 0, marginBottom: '15px', color: '#333' }}>🤖 VLM 直接对话</h2>
      
      <div style={messagesStyle}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: '#888', marginTop: '150px' }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>💬</div>
            <div>发送消息开始对话</div>
            <div style={{ fontSize: '12px', marginTop: '5px' }}>支持发送图片进行视觉问答</div>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div key={idx} style={{ display: 'flex', ...messageStyle(msg.role) }}>
            <div>
              {msg.isLoading && <span>⏳ </span>}
              {msg.content}
              {msg.image && (
                <div style={imagePreviewStyle}>
                  <img src={URL.createObjectURL(msg.image)} alt="attachment" style={{ maxWidth: '100%', borderRadius: '4px' }} />
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {imagePreview && (
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: '10px' }}>
          <img src={imagePreview} alt="preview" style={{ maxWidth: '100px', borderRadius: '8px' }} />
          <button style={clearBtnStyle} onClick={clearImage}>×</button>
        </div>
      )}

      <div style={inputAreaStyle}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入消息... (支持图片)"
          style={inputStyle}
          disabled={loading}
        />
        
        <input
          type="file"
          accept="image/*"
          onChange={handleSelectImage}
          ref={fileInputRef}
          style={{ display: 'none' }}
          id="image-input"
        />
        
        <button
          onClick={() => fileInputRef.current?.click()}
          style={{ ...buttonStyle, background: '#4CAF50' }}
          title="选择图片"
        >
          🖼️
        </button>
        
        <button
          onClick={sendMessage}
          style={buttonStyle}
          disabled={loading}
        >
          {loading ? '发送中...' : '发送'}
        </button>
      </div>

      <div style={{ marginTop: '10px', fontSize: '12px', color: '#888' }}>
        <strong>模型:</strong> {config.model || 'GLM-4V-Flash'}
      </div>
    </div>
  )
}

export default VLMChat
