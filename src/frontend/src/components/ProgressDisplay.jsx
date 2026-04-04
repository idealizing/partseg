import React from 'react'

const ProgressDisplay = ({ progress, message, status }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'pending': return '#ff9800'
      case 'processing': return '#2196f3'
      case 'completed': return '#4caf50'
      case 'failed': return '#f44336'
      default: return '#999'
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'pending': return '⏳ 等待中'
      case 'processing': return '🔄 处理中'
      case 'completed': return '✅ 已完成'
      case 'failed': return '❌ 失败'
      default: return '未知'
    }
  }

  const containerStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const statusBarStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '15px',
  }

  const statusTextStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: getStatusColor(),
  }

  const progressContainerStyle = {
    height: '12px',
    background: '#eee',
    borderRadius: '6px',
    overflow: 'hidden',
    marginBottom: '10px',
  }

  const progressBarStyle = {
    height: '100%',
    background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '6px',
    transition: 'width 0.3s ease',
    width: `${Math.min(progress * 100, 100)}%`,
  }

  const messageStyle = {
    color: '#666',
    fontSize: '14px',
  }

  return (
    <div style={containerStyle}>
      <div style={statusBarStyle}>
        <span style={statusTextStyle}>{getStatusText()}</span>
        <span style={{ color: '#999' }}>{Math.round(progress * 100)}%</span>
      </div>
      <div style={progressContainerStyle}>
        <div style={progressBarStyle}></div>
      </div>
      {message && <div style={messageStyle}>{message}</div>}
    </div>
  )
}

export default ProgressDisplay
