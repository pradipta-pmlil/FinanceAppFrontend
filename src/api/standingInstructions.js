import api from "./axios";

export const fetchStandingInstructions = async (bank_code) => {
  const params = {};
  if (bank_code && bank_code !== "all") params.bank_code = bank_code;
  const res = await api.get("/standing-instructions/", { params });
  return res?.data?.data ?? res?.data ?? [];
};

export const createStandingInstruction = async ({ bank_code, message }) => {
  const res = await api.post("/standing-instructions/", { bank_code, message });
  return res?.data;
};

export const deleteStandingInstruction = async (instruction_id) => {
  const res = await api.delete("/standing-instructions/", {
    data: { instruction_id },
  });
  return res?.data;
};