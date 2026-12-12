const DB_NAME = 'StudyFlowOfflineDB'
const DB_VERSION = 2

let dbPromise = null

const COLLECTION_STORES = [
  'subjects',
  'tasks',
  'schedules',
  'dailyRoutines',
  'notifications'
]

const SNAPSHOT_STORES = ['dashboard', 'profile']

const openDatabase = () => {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = event => {
      const db = event.target.result

      // Existing Subjects store
      if (!db.objectStoreNames.contains('subjects')) {
        const store = db.createObjectStore('subjects', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Tasks store
      if (!db.objectStoreNames.contains('tasks')) {
        const store = db.createObjectStore('tasks', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Schedule store
      if (!db.objectStoreNames.contains('schedules')) {
        const store = db.createObjectStore('schedules', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Daily Routine store
      if (!db.objectStoreNames.contains('dailyRoutines')) {
        const store = db.createObjectStore('dailyRoutines', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Notifications store
      if (!db.objectStoreNames.contains('notifications')) {
        const store = db.createObjectStore('notifications', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Dashboard snapshot store
      if (!db.objectStoreNames.contains('dashboard')) {
        const store = db.createObjectStore('dashboard', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Profile snapshot store
      if (!db.objectStoreNames.contains('profile')) {
        const store = db.createObjectStore('profile', {
          keyPath: 'cacheKey'
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })
      }

      // Existing Sync Queue store
      if (!db.objectStoreNames.contains('syncQueue')) {
        const store = db.createObjectStore('syncQueue', {
          keyPath: 'id',
          autoIncrement: true
        })

        store.createIndex('accountId', 'accountId', {
          unique: false
        })

        store.createIndex('status', 'status', {
          unique: false
        })
      }
    }

    request.onsuccess = () => {
      const db = request.result

      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }

      resolve(db)
    }

    request.onerror = () => {
      dbPromise = null
      reject(request.error)
    }

    request.onblocked = () => {
      console.warn(
        'StudyFlow offline database upgrade is blocked. Close other StudyFlow tabs and retry.'
      )
    }
  })

  return dbPromise
}

// -----------------------------------------
// COMMON HELPERS
// -----------------------------------------

const getRecordId = (record, index) => {
  return record.id ?? record._id ?? `record-${index}`
}

const saveAccountCollection = async (storeName, accountId, records) => {
  if (!accountId) {
    throw new Error('Account ID is required for offline storage.')
  }

  if (!Array.isArray(records)) {
    throw new Error('Offline collection must be an array.')
  }

  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    const store = transaction.objectStore(storeName)
    const accountIndex = store.index('accountId')

    const request = accountIndex.getAll(accountId)

    request.onsuccess = () => {
      request.result.forEach(item => {
        store.delete(item.cacheKey)
      })

      records.forEach((record, index) => {
        const recordId = getRecordId(record, index)

        store.put({
          ...record,
          cacheKey: `${accountId}:${recordId}`,
          accountId
        })
      })
    }

    request.onerror = () => {
      transaction.abort()
    }

    transaction.oncomplete = () => resolve(true)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () =>
      reject(
        transaction.error || new Error('Offline storage operation aborted.')
      )
  })
}

const getAccountCollection = async (storeName, accountId) => {
  if (!accountId) return []

  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const store = transaction.objectStore(storeName)
    const request = store.index('accountId').getAll(accountId)

    request.onsuccess = () => {
      const records = request.result.map(
        ({ cacheKey, accountId: storedAccountId, ...record }) => record
      )

      resolve(records)
    }

    request.onerror = () => reject(request.error)
  })
}

const saveAccountSnapshot = async (storeName, accountId, data) => {
  if (!accountId) {
    throw new Error('Account ID is required for offline storage.')
  }

  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    const store = transaction.objectStore(storeName)
    const accountIndex = store.index('accountId')

    const request = accountIndex.getAll(accountId)

    request.onsuccess = () => {
      request.result.forEach(item => {
        store.delete(item.cacheKey)
      })

      store.put({
        cacheKey: `${accountId}:snapshot`,
        accountId,
        data,
        updatedAt: new Date().toISOString()
      })
    }

    request.onerror = () => transaction.abort()

    transaction.oncomplete = () => resolve(true)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () =>
      reject(
        transaction.error || new Error('Snapshot storage operation aborted.')
      )
  })
}

const getAccountSnapshot = async (storeName, accountId) => {
  if (!accountId) return null

  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const store = transaction.objectStore(storeName)
    const request = store.get(`${accountId}:snapshot`)

    request.onsuccess = () => {
      resolve(request.result?.data ?? null)
    }

    request.onerror = () => reject(request.error)
  })
}

// -----------------------------------------
// SUBJECTS
// -----------------------------------------

export const saveSubjectsOffline = (accountId, subjects) =>
  saveAccountCollection('subjects', accountId, subjects)

export const getSubjectsOffline = accountId =>
  getAccountCollection('subjects', accountId)

// -----------------------------------------
// TASKS
// -----------------------------------------

export const saveTasksOffline = (accountId, tasks) =>
  saveAccountCollection('tasks', accountId, tasks)

export const getTasksOffline = accountId =>
  getAccountCollection('tasks', accountId)

// -----------------------------------------
// SCHEDULE
// -----------------------------------------

export const saveSchedulesOffline = (accountId, schedules) =>
  saveAccountCollection('schedules', accountId, schedules)

export const getSchedulesOffline = accountId =>
  getAccountCollection('schedules', accountId)

// -----------------------------------------
// DAILY ROUTINES
// -----------------------------------------

export const saveDailyRoutinesOffline = (accountId, routines) =>
  saveAccountCollection('dailyRoutines', accountId, routines)

export const getDailyRoutinesOffline = accountId =>
  getAccountCollection('dailyRoutines', accountId)

// -----------------------------------------
// DASHBOARD
// -----------------------------------------

export const saveDashboardOffline = (accountId, dashboardData) =>
  saveAccountSnapshot('dashboard', accountId, dashboardData)

export const getDashboardOffline = accountId =>
  getAccountSnapshot('dashboard', accountId)

// -----------------------------------------
// PROFILE
// -----------------------------------------

// Only safe profile fields are stored.
// Passwords, JWT tokens and authentication secrets
// are never included in this cache.

export const saveProfileOffline = (accountId, user) => {
  if (!user || typeof user !== 'object') {
    throw new Error('Valid profile data is required.')
  }

  const safeProfile = {
    _id: user._id || user.id || '',
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
    mobileNumber: user.mobileNumber || '',
    educationType: user.educationType || 'Self Study',
    institution: user.institution || '',
    course: user.course || '',
    className: user.className || '',
    semester: user.semester || '',
    academicYear: user.academicYear || '',
    profilePhoto: user.profilePhoto || '',
    status: user.status || 'Active'
  }

  return saveAccountSnapshot('profile', accountId, safeProfile)
}

export const getProfileOffline = accountId =>
  getAccountSnapshot('profile', accountId)

// -----------------------------------------
// NOTIFICATIONS
// -----------------------------------------

export const saveNotificationsOffline = (accountId, notifications) =>
  saveAccountCollection('notifications', accountId, notifications)

export const getNotificationsOffline = accountId =>
  getAccountCollection('notifications', accountId)

// -----------------------------------------
// FUTURE SYNC QUEUE
// -----------------------------------------

export const addToSyncQueue = async ({
  accountId,
  operation,
  entity,
  entityId = null,
  data = null
}) => {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('syncQueue', 'readwrite')
    const store = transaction.objectStore('syncQueue')

    store.add({
      accountId,
      operation,
      entity,
      entityId,
      data,
      status: 'pending',
      createdAt: new Date().toISOString()
    })

    transaction.oncomplete = () => resolve(true)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

export default openDatabase
