import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { changePasswordWithOtp } from '../services/api'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react'
import './Login.css'

const VerifyOtp = () => {
    const [username, setUsername] = useState('')
    const [otp, setOtp] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const navigate = useNavigate()

    useEffect(() => {
        document.title = 'Verify OTP – Retail Billing Admin'
        // Retrieve username from previous step
        const storedUsername = localStorage.getItem('reset_password_username')
        if (storedUsername) {
            setUsername(storedUsername)
        } else {
            // If no username found, redirect back to forgot password
            navigate('/forgot-password')
        }
    }, [navigate])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (!otp) {
            setError('Please enter the OTP sent to your email')
            return
        }

        if (otp.length !== 6) {
            setError('OTP must be 6 digits')
            return
        }

        if (!newPassword) {
            setError('Please enter a new password')
            return
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        setIsLoading(true)

        try {
            await changePasswordWithOtp({
                username,
                newPassword,
                otp
            })

            setSuccess(true)

            // Clear stored username
            localStorage.removeItem('reset_password_username')

            // Redirect to login after delay
            setTimeout(() => {
                navigate('/login')
            }, 2000)
        } catch (err: any) {
            console.error('Failed to reset password:', err)
            const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to reset password. Please check OTP and try again.'
            setError(msg)
            setIsLoading(false)
        }
    }

    if (success) {
        return (
            <>
                <div className="page-logo">
                    <img src="/thynktech.jpeg" alt="ThynkTech Logo" />
                </div>
                <div className="login-split-container">
                    <div className="login-left-hero">
                        <div className="hero-logo-container">
                            <img src="/Retail_Billing.jpg" alt="Retail Billing Logo" className="hero-logo" />
                        </div>
                    </div>
                    <div className="login-right-form">
                        <div className="form-container">
                            <div className="login-card">
                                <div className="login-card-content" style={{ textAlign: 'center', padding: '40px 20px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                                        <CheckCircle size={64} color="#059669" />
                                    </div>
                                    <h2 style={{ marginBottom: '12px', color: '#059669' }}>Password Reset Successful!</h2>
                                    <p style={{ color: '#4b5563', marginBottom: '24px' }}>
                                        Your password has been successfully updated. You will be redirected to the login page shortly.
                                    </p>
                                    <button onClick={() => navigate('/login')} className="submit-button">
                                        Return to Login
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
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
                        <p className="hero-tagline">Verify OTP</p>
                        <p className="hero-subtitle">Fast. Secure. Reliable.</p>
                    </div>
                </div>

                {/* RIGHT FORM PANEL */}
                <div className="login-right-form">
                    <div className="form-container">
                        <div className="login-card">
                            <div className="login-card-content">
                                <div className="form-header">
                                    <button onClick={() => navigate('/forgot-password')} className="back-link">
                                        <ArrowLeft size={16} /> Back
                                    </button>
                                    <h2>Reset Password</h2>
                                    <p>Enter the 6-digit OTP sent to your email for <strong>{username}</strong>.</p>
                                </div>

                                <form className="modern-form" onSubmit={handleSubmit}>
                                    {error && (
                                        <div className="error-alert">
                                            <AlertCircle size={16} />
                                            <span>{error}</span>
                                        </div>
                                    )}

                                    <div className="form-group">
                                        <label htmlFor="otp">One-Time Password (OTP)</label>
                                        <input
                                            id="otp"
                                            type="text"
                                            value={otp}
                                            onChange={(e) => {
                                                // Only allow numbers and max 6 chars
                                                const val = e.target.value.replace(/\D/g, '').slice(0, 6)
                                                setOtp(val)
                                            }}
                                            placeholder="000000"
                                            maxLength={6}
                                            autoComplete="one-time-code"
                                            style={{ letterSpacing: '4px', fontSize: '18px', textAlign: 'center' }}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="newPassword">New Password</label>
                                        <div className="password-input-wrapper">
                                            <input
                                                id="newPassword"
                                                type={showPassword ? 'text' : 'password'}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder="Enter new password"
                                                autoComplete="new-password"
                                            />
                                            <button
                                                type="button"
                                                className="toggle-password"
                                                onClick={() => setShowPassword(!showPassword)}
                                                tabIndex={-1}
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="confirmPassword">Confirm Password</label>
                                        <input
                                            id="confirmPassword"
                                            type={showPassword ? 'text' : 'password'}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Confirm new password"
                                            autoComplete="new-password"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="submit-button"
                                        disabled={isLoading}
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                                                Resetting...
                                            </>
                                        ) : 'Reset Password'}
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

export default VerifyOtp
