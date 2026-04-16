export async function loadOrganizationsOnce(store) {
    const { organizations, setOrganizations } = store;
  
    if (organizations.length > 0) {
      return organizations;
    }
  
    const response = await fetch("/api/organizations/list");
    const data = await response.json();
  
    if (!response.ok) {
      throw new Error(data.error || "Failed to load organizations.");
    }
  
    const orgs = data.organizations || [];
    setOrganizations(orgs);
    return orgs;
  }
  
  export async function loadChatbotsForOrgOnce(store, organizationId) {
    const { chatbotsByOrg, setChatbotsByOrg } = store;
  
    if (chatbotsByOrg[organizationId]) {
      return chatbotsByOrg[organizationId];
    }
  
    const response = await fetch(
      `/api/chatbots/list?organizationId=${organizationId}`
    );
    const data = await response.json();
  
    if (!response.ok) {
      throw new Error(data.error || "Failed to load chatbots.");
    }
  
    const chatbots = data.chatbots || [];
  
    setChatbotsByOrg((prev) => ({
      ...prev,
      [organizationId]: chatbots
    }));
  
    return chatbots;
  }
  
  export async function loadBotByIdOnce(store, botId) {
    const { botCache, setBotCache } = store;
  
    if (botCache[botId]) {
      return botCache[botId];
    }
  
    const response = await fetch(`/api/chatbots/get?chatbotId=${botId}`);
    const data = await response.json();
  
    if (!response.ok) {
      throw new Error(data.error || "Failed to load chatbot.");
    }
  
    const bot = data.chatbot || null;
  
    if (bot) {
      setBotCache((prev) => ({
        ...prev,
        [botId]: bot
      }));
    }
  
    return bot;
  }