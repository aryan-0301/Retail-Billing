import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { adminLogin } from '../services/api'

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  user: { username: string; id: number } | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<{ username: string; id: number } | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    const authStatus = localStorage.getItem('admin_authenticated')
    const storedUser = localStorage.getItem('admin_user')

    if (authStatus === 'true' && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser)
        setUser(parsedUser)
        setIsAuthenticated(true)
      } catch (e) {
        localStorage.removeItem('admin_authenticated')
        localStorage.removeItem('admin_user')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await adminLogin({ username, password })

      if (response && response.message === 'Login successful') {
        const userData = {
          username: response.username || username,
          id: response.adminId || 0
        }

        setIsAuthenticated(true)
        setUser(userData)
        localStorage.setItem('admin_authenticated', 'true')
        localStorage.setItem('admin_user', JSON.stringify(userData))
        return true
      }
      return false
    } catch (error) {
      console.error('Login failed:', error)
      return false
    }
  }

  const logout = () => {
    setIsAuthenticated(false)
    setUser(null)
    localStorage.removeItem('admin_authenticated')
    localStorage.removeItem('admin_user')
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
