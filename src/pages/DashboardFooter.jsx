import React from 'react';

const DashboardFooter = React.memo(function DashboardFooter({
  navItems,
  activeTab,
  onNavClick
}) {
  return (
    <footer className="dash-dashboard-footer">
      <div className="dash-nav-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            type="button"
            className={`dash-nav-tab ${activeTab === item.id ? 'dash-active' : ''}`}
            onClick={(e) => onNavClick(item.id, e)}
            aria-label={item.label}
            aria-current={activeTab === item.id ? 'page' : undefined}
          >
            <span className="dash-nav-icon">{item.icon}</span>
            <span className="dash-nav-label">{item.label}</span>
            {item.showCount && item.count > 0 && (
              <span className="dash-unread-messages-badge">{item.count}</span>
            )}
          </button>
        ))}
      </div>
    </footer>
  );
});

export default DashboardFooter;