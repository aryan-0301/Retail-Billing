import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import './NotFound.css'

const NotFound = () => {
  useEffect(() => {
    document.title = 'Page not found – Retail Billing Admin'
  }, [])

  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <FileQuestion size={64} className="not-found-icon" aria-hidden />
        <h1 className="not-found-title">Page not found</h1>
        <p className="not-found-desc">
          The page you’re looking for doesn’t exist or has been moved.
        </p>
        <Link to="/" className="not-found-link">
          Go to dashboard
        </Link>
      </div>
    </div>
  )
}

export default NotFound
