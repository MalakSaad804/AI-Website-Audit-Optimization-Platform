import axios from "axios";

const backendApi = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:5001/api",

  timeout: 30000,

  headers: {
    "Content-Type": "application/json",
  },
});

// Attach authentication token
backendApi.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(
      "websiteAuditToken"
    );

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

export default backendApi;