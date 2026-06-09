// Decodes the JWT payload without any library (base64 decode)
export const decodeToken = (token) => {
  try {
    const base64Payload = token.split(".")[1];
    const decoded = JSON.parse(atob(base64Payload));
    return decoded;
  } catch {
    return null;
  }
};

// Returns "Admin" > "Checker" > "Maker" by priority
export const getUserRole = () => {
  const token = localStorage.getItem("access_token");
  if (!token) return null;

  const decoded = decodeToken(token);
  if (!decoded) return null;

  // Priority: Admin > Checker > Maker
  if (decoded.is_admin) return "Admin";
  if (decoded.is_checker) return "Checker";
  if (decoded.is_maker) return "Maker";

  return null;
};

export const getGroups = () => {
  const token = localStorage.getItem("access_token");
  if (!token) return [];
  const decoded = decodeToken(token);
  return decoded?.groups || [];
};