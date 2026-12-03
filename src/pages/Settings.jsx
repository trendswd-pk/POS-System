import React, { useEffect, useState } from 'react'
import { getSettings, saveSettings, defaultSettings } from '../utils/storage'
import '../App.css'

function Settings() {
  const [formData, setFormData] = useState({ ...defaultSettings })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const load = async () => {
      try {
        const settings = await getSettings()
        if (mounted) {
          setFormData(settings)
        }
      } catch (err) {
        console.error(err)
        if (mounted) setError('Failed to load settings.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()
    return () => {
      mounted = false
    }
  }, [])

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    setMessage('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    if (!formData.brandName.trim()) {
      setError('Brand name is required.')
      setSaving(false)
      return
    }

    try {
      const saved = await saveSettings(formData)
      setFormData(saved)
      setMessage('Settings saved successfully.')
    } catch (err) {
      console.error(err)
      setError('Could not save settings. Make sure the app_settings table exists in Supabase (run setup-settings.sql).')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setFormData({ ...defaultSettings })
    setMessage('')
    setError('')
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <p>Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      <form className="settings-form" onSubmit={handleSubmit}>
        <section className="settings-section">
          <h2 className="settings-section-title">Brand</h2>
          <p className="settings-section-desc">
            Ye details navbar, login screen, aur invoices pe dikhengi.
          </p>

          <div className="form-group">
            <label className="form-label">Brand Name *</label>
            <input
              type="text"
              className="form-input"
              value={formData.brandName}
              onChange={handleChange('brandName')}
              placeholder="e.g. Lajpal Badminton"
              required
              maxLength={80}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tagline</label>
            <input
              type="text"
              className="form-input"
              value={formData.tagline}
              onChange={handleChange('tagline')}
              placeholder="e.g. Quality Sports Retail"
              maxLength={120}
            />
          </div>
        </section>

        <section className="settings-section">
          <h2 className="settings-section-title">Business Contact</h2>

          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea
              className="form-input"
              rows="3"
              value={formData.address}
              onChange={handleChange('address')}
              placeholder="Shop address"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={formData.phone}
                onChange={handleChange('phone')}
                placeholder="e.g. 03xx-xxxxxxx"
                maxLength={40}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange('email')}
                placeholder="e.g. shop@email.com"
                maxLength={80}
              />
            </div>
          </div>
        </section>

        {(message || error) && (
          <div className={error ? 'login-error' : 'settings-success'}>
            {error || message}
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={saving}>
            Reset Defaults
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default Settings
