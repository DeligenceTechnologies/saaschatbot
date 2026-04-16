export function checkAllowedDomain(allowedDomains, requestOrigin) {
    if (!allowedDomains || !allowedDomains.trim()) {
      return true;
    }
  
    if (!requestOrigin) {
      return false;
    }
  
    const normalizedOrigin = requestOrigin
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "")
      .toLowerCase();
  
    const domainList = allowedDomains
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
  
    return domainList.some((domain) => {
      const normalizedDomain = domain
        .replace(/^https?:\/\//, "")
        .replace(/\/$/, "")
        .toLowerCase();
  
      return (
        normalizedOrigin === normalizedDomain ||
        normalizedOrigin.endsWith(`.${normalizedDomain}`)
      );
    });
  }