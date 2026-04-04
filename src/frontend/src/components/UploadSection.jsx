import React, { useCallback } from 'react'

const UploadSection = ({ onFileSelect, disabled, loading }) => {
  const [dragOver, setDragOver] = React.useState(false)

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      onFileSelect(files[0])
    }
  }, [onFileSelect])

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
      onFileSelect(files[0])
    }
  }, [onFileSelect])

  const uploadStyle = {
    border: `3px dashed ${dragOver ? '#667eea' : '#ddd'}`,
    borderRadius: '12px',
    padding: '40px',
    textAlign: 'center',
    background: dragOver ? '#f0f4ff' : '#fafafa',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all 0.3s ease',
    opacity: disabled ? 0.5 : 1,
  }

  const iconStyle = {
    fontSize: '48px',
    marginBottom: '15px',
  }

  const textStyle = {
    fontSize: '16px',
    color: '#666',
    marginBottom: '10px',
  }

  const buttonStyle = {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '12px 30px',
    borderRadius: '25px',
    fontSize: '16px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'transform 0.2s ease',
  }

  return (
    <div>
      <div
        style={uploadStyle}
        onDrop={!disabled ? handleDrop : undefined}
        onDragOver={!disabled ? handleDragOver : undefined}
        onDragLeave={!disabled ? handleDragLeave : undefined}
        onClick={() => !disabled && document.getElementById('file-input').click()}
      >
        <div style={iconStyle}>📷</div>
        <div style={textStyle}>
          {loading ? '上传中...' : '拖拽图片到这里，或点击选择'}
        </div>
        <div style={{ fontSize: '14px', color: '#999', marginBottom: '20px' }}>
          支持 JPG, PNG, GIF 格式
        </div>
        <button
          style={buttonStyle}
          disabled={disabled || loading}
        >
          {loading ? '⏳ 处理中...' : '选择图片'}
        </button>
        <input
          id="file-input"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileInput}
          disabled={disabled}
        />
      </div>
    </div>
  )
}

export default UploadSection
