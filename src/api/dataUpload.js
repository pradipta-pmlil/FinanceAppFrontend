import api from "./axiosInstance";

export const uploadFiles = (fileType, files) => {
  const formData = new FormData();
  formData.append("file_type", fileType.toLowerCase());

  Array.from(files).forEach((file) => {
    formData.append("files", file);
  });

  return api.post("/upload-files/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};


export const processFiles = (fileType) => {
  return api.post("/process-files/", {
    file_type: fileType.toLowerCase(),
  });
};
