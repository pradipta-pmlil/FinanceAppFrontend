import api from "./axios";

export async function fetchBanks() {
  const response = await api.get("/banks");
  return response.data.data; 
}
