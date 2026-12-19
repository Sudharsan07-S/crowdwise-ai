import { useCallback, useEffect, useMemo, useState } from 'react'
import { ROLE_METADATA, USER_ROLES } from '../constants/roles'
import { authApi, getStoredToken, setStoredToken } from '../services/api'
import { AuthContext } from './AuthContext'

const USER_STORAGE_KEY = 'crowdwise_auth_user'

function readInitialUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && ROLE_METADATA[parsed.role]) {
      return parsed
    }
  } catch {
    // Ignore storage read errors
  }
  return null
}

/**
 * AuthProvider backed by Node.js/Express JWT authentication and SQLite/DynamoDB persistence.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser)
  const [previewRole, setPreviewRole] = useState(() => readInitialUser()?.role ?? USER_ROLES.VISITOR)

  const persistUser = useCallback((nextUser, token = null) => {
    setUser(nextUser)
    if (nextUser?.role) {
      setPreviewRole(nextUser.role)
    }
    if (token !== undefined && token !== null) {
      setStoredToken(token)
    } else if (!nextUser) {
      setStoredToken(null)
    }

    try {
      if (nextUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
      } else {
        localStorage.removeItem(USER_STORAGE_KEY)
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return
    authApi
      .me()
      .then((res) => {
        if (res.user) {
          persistUser(res.user, token)
        }
      })
      .catch(() => {
        persistUser(null, null)
      })
  }, [persistUser])

  const login = useCallback(
    async ({ email, password }) => {
      const res = await authApi.login({ email, password })
      persistUser(res.user, res.token)
      return res.user
    },
    [persistUser],
  )

  const register = useCallback(
    async ({ name, email, password, role = USER_ROLES.VISITOR, organization = '' }) => {
      const res = await authApi.register({ name, email, password, role, organization })
      persistUser(res.user, res.token)
      return res.user
    },
    [persistUser],
  )

  const switchRole = useCallback((role) => {
    if (ROLE_METADATA[role]) {
      setPreviewRole(role)
    }
  }, [])

  const logout = useCallback(() => {
    persistUser(null, null)
    setPreviewRole(USER_ROLES.VISITOR)
  }, [persistUser])

  const value = useMemo(
    () => ({
      user,
      activeRole: user?.role ?? previewRole,
      isAuthenticated: Boolean(user),
      login,
      register,
      switchRole,
      logout,
    }),
    [user, previewRole, login, register, switchRole, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
