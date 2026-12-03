import React from 'react'

function RowActionMenu({ open, onToggle, onClose, items = [] }) {
  return (
    <div className="action-menu">
      <button
        type="button"
        className="btn btn-secondary btn-icon-responsive action-menu-trigger"
        onClick={onToggle}
        title="More options"
        aria-label="More options"
        aria-expanded={open}
      >
        <span className="btn-icon" aria-hidden="true">⋮</span>
        <span className="btn-label">More</span>
      </button>

      {open && (
        <>
          <div className="action-menu-backdrop" onClick={onClose} aria-hidden="true" />
          <div
            className="action-menu-dropdown"
            ref={(el) => {
              if (!el) return
              const button = el.parentElement?.querySelector('.action-menu-trigger')
              if (!button) return
              const buttonRect = button.getBoundingClientRect()
              const windowHeight = window.innerHeight
              const spaceBelow = windowHeight - buttonRect.bottom
              const spaceAbove = buttonRect.top
              const menuHeight = Math.max(120, items.length * 48)
              const shouldOpenUp = spaceBelow < menuHeight && spaceAbove > menuHeight

              if (shouldOpenUp) {
                el.style.bottom = `${windowHeight - buttonRect.top + 4}px`
                el.style.top = 'auto'
              } else {
                el.style.top = `${buttonRect.bottom + 4}px`
                el.style.bottom = 'auto'
              }
              el.style.right = `${Math.max(8, window.innerWidth - buttonRect.right)}px`
            }}
          >
            {items.map((item, index) => (
              <button
                key={item.key || item.label}
                type="button"
                className={`action-menu-item ${item.danger ? 'danger' : ''}`}
                onClick={item.onClick}
                style={index > 0 ? { borderTop: '1px solid #e5e7eb' } : undefined}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default RowActionMenu
