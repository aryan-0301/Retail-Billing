import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import './Login.css'

const Login = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Login – Retail Billing Admin'
  }, [])

  // Redirect if already authenticated
  if (isAuthenticated) {
    navigate('/loan-requests')
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!username || !password) {
      setError('Please enter both username and password')
      return
    }

    setIsLoading(true)

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500))

    const success = await login(username, password)

    if (success) {
      navigate('/loan-requests')
    } else {
      setError('Invalid username or password')
    }

    setIsLoading(false)
  }

  return (
    <>
      {/* LOGO - Left Side of Page */}
      <div className="page-logo">
        <img src="/thynktech.jpeg" alt="ThynkTech Logo" />
      </div>

      <div className="login-split-container">
        {/* LEFT HERO PANEL */}
        <div className="login-left-hero">
          <div className="hero-logo-container">
            <img src="/Retail_Billing.jpg" alt="Retail Billing Logo" className="hero-logo" />
          </div>

          <div className="hero-branding">
            <h1 className="hero-title">Retail Billing | Admin Panel</h1>
            <p className="hero-tagline">Empowering Your Business Growth</p>
            <p className="hero-subtitle">Fast. Secure. Reliable.</p>
          </div>
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="login-right-form">
          <div className="form-container">
            <div className="login-card">
              <div className="login-card-content">
                <div className="form-header">
                  <h2>Welcome Back</h2>
                  <p>Enter your username and password to access your account.</p>
                </div>

                <form className="modern-form" onSubmit={handleSubmit}>
                  {error && (
                    <div className="error-alert">
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="form-group">
                    <label htmlFor="username">Username</label>
                    <input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="user@company.com"
                      autoComplete="username"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <div className="password-input-wrapper">
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        className="toggle-password"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-options">
                    <label className="checkbox-frame">
                      <input type="checkbox" className="hidden-checkbox" />
                      <span className="styled-checkbox"></span>
                      <span>Remember Me</span>
                    </label>
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={() => navigate('/forgot-password')}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      Change Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="submit-button"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Logging In...' : 'Log In'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Login
