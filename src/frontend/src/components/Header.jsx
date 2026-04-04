import React from 'react'

const Header = () => {
  const headerStyle = {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '20px 40px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  }

  const titleStyle = {
    fontSize: '28px',
    fontWeight: 'bold',
    marginBottom: '5px',
  }

  const subtitleStyle = {
    fontSize: '14px',
    opacity: 0.9,
  }

  return (
    <header style={headerStyle}>
      <div style={titleStyle}>🔬 SAM3 部件分割系统</div>
      <div style={subtitleStyle}>
        基于 SAM3 和 Qwen2-VL 的递归式物体部件分割
      </div>
    </header>
  )
}

export default Header
