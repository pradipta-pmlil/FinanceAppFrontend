import axiosInstance from "./axiosInstance";

export const fetchReconList = (filter) =>
  axiosInstance.get("/recon-list", { params: { filter } });

export const fetchReconDetail = (batch_id) =>
  axiosInstance.get("/recon-detail", { params: { batch_id } });

export const approveRecon = (payload) =>
  axiosInstance.post("/recon-approve", payload);
