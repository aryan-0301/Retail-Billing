import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { sendOtp } from '../services/api'
import { ArrowLeft, Loader2, AlertCircle, Mail } from 'lucide-react'
import './Login.css' // Reusing Login styles for consistency

const ForgotPassword = () => {
    const [username, setUsername] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        document.title = 'Change Password – Retail Billing Admin'
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setSuccessMessage('')

        if (!username) {
            setError('Please enter your username')
            return
        }

        setIsLoading(true)

        try {
            const response = await sendOtp(username)
            // Store username to pre-fill in the next step
            localStorage.setItem('reset_password_username', username)

            setSuccessMessage(response.message || 'OTP sent successfully')

            // Delay navigation slightly to show success message
            setTimeout(() => {
                navigate('/verify-otp')
            }, 1500)
        } catch (err: any) {
            console.error('Failed to send OTP:', err)
            const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to send OTP. Please try again.'
            setError(msg)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <>
            <div className="page-logo">
                <img src="/thynktech.jpeg" alt="ThynkTech Logo" />
            </div>

            <div className="login-split-container">
                {/* LEFT HERO PANEL - Same as Login */}
                <div className="login-left-hero">
                    <div className="hero-logo-container">
                        <img src="/Retail_Billing.jpg" alt="Retail Billing Logo" className="hero-logo" />
                    </div>

                    <div className="hero-branding">
                        <h1 className="hero-title">Retail Billing | Admin Panel</h1>
                        <p className="hero-tagline">Secure Account Recovery</p>
                        <p className="hero-subtitle">Fast. Secure. Reliable.</p>
                    </div>
                </div>

                {/* RIGHT FORM PANEL */}
                <div className="login-right-form">
                    <div className="form-container">
                        <div className="login-card">
                            <div className="login-card-content">
                                <div className="form-header">
                                    <button onClick={() => navigate('/login')} className="back-link">
                                        <ArrowLeft size={16} /> Back to Login
                                    </button>
                                    <h2>Change Password</h2>
                                    <p>Enter your username to receive a One-Time Password (OTP) for resetting your password.</p>
                                </div>

                                <form className="modern-form" onSubmit={handleSubmit}>
                                    {error && (
                                        <div className="error-alert">
                                            <AlertCircle size={16} />
                                            <span>{error}</span>
                                        </div>
                                    )}

                                    {successMessage && (
                                        <div className="success-alert" style={{
                                            padding: '12px',
                                            background: '#ecfdf5',
                                            color: '#047857',
                                            borderRadius: '8px',
                                            marginBottom: '16px',
                                            fontSize: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            border: '1px solid #a7f3d0'
                                        }}>
                                            <span>{successMessage}</span>
                                        </div>
                                    )}

                                    <div className="form-group">
                                        <label htmlFor="username">Username</label>
                                        <div className="input-wrapper" style={{ position: 'relative' }}>
                                            <input
                                                id="username"
                                                type="text"
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                placeholder="Enter your username"
                                                autoComplete="username"
                                                disabled={isLoading || !!successMessage}
                                                style={{ paddingRight: '40px' }}
                                            />
                                            <Mail size={18} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="submit-button"
                                        disabled={isLoading || !!successMessage}
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                                                Sending OTP...
                                            </>
                                        ) : 'Send OTP'}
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

export default ForgotPassword
