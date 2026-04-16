import { createContext, useContext, useMemo, useState } from "react";

const AppStoreContext = createContext(null);

export function AppStoreProvider({ children }) {
  const [organizations, setOrganizations] = useState([]);
  const [chatbotsByOrg, setChatbotsByOrg] = useState({});
  const [botCache, setBotCache] = useState({});

  function clearAllCache() {
    setOrganizations([]);
    setChatbotsByOrg({});
    setBotCache({});
  }

  function clearOrganizationChatbots(organizationId) {
    setChatbotsByOrg((prev) => {
      const next = { ...prev };
      delete next[organizationId];
      return next;
    });
  }

  function clearBotCache(botId) {
    setBotCache((prev) => {
      const next = { ...prev };
      delete next[botId];
      return next;
    });
  }

  const value = useMemo(
    () => ({
      organizations,
      setOrganizations,
      chatbotsByOrg,
      setChatbotsByOrg,
      botCache,
      setBotCache,
      clearAllCache,
      clearOrganizationChatbots,
      clearBotCache
    }),
    [organizations, chatbotsByOrg, botCache]
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const context = useContext(AppStoreContext);

  if (!context) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }

  return context;
}