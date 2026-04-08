// footer.jsx
import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { NAV_ITEMS, ROUTES } from './constants.jsx';

export const DashboardFooter = ({ 
  activeTab, 
  setActiveTab, 
  totalMessagesCount, 
  unreadSupportCount,
  t 
}) => {
  const navigate = useNavigate();

  const navItemsWithCounts = useMemo(() => {
    return NAV_ITEMS.map(item => {
      if (item.id === 'messages') {
        return { ...item, count: totalMessagesCount };
      }
      if (item.id === 'support') {
        return { ...item, count: unreadSupportCount };
      }
      return item;
    });
  }, [totalMessagesCount, unreadSupportCount]);

  const handleNavClick = useCallback((tabId, e) => {
    e?.preventDefault();
    
    const routeMap = {
      'browse': ROUTES.DASHBOARD,
      'messages': ROUTES.MESSAGES,
      'account': ROUTES.ACCOUNT,
      'support': ROUTES.SUPPORT
    };

    if (tabId === 'post') {
      setActiveTab('post');
      window.scrollTo(0, 0);
    } else if (routeMap[tabId]) {
      navigate(routeMap[tabId]);
    }
  }, [navigate, setActiveTab]);

  return (
    <footer className="dash-dashboard-footer">
      <div className="dash-nav-tabs">
        {navItemsWithCounts.map(item => (
          <button
            key={item.id}
            type="button"
            className={`dash-nav-tab ${activeTab === item.id ? 'dash-active' : ''}`}
            onClick={(e) => handleNavClick(item.id, e)}
          >
            <span className="dash-nav-icon">{item.icon}</span>
            <span className="dash-nav-label">{t(item.label)}</span>
            {item.showCount && item.count > 0 && (
              <span className="dash-unread-messages-badge">{item.count}</span>
            )}
          </button>
        ))}
      </div>
    </footer>
  );
};

export default DashboardFooter;