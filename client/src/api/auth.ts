import { httpClient } from "./http";

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload extends LoginPayload {
  name: string;
  role: "admin" | "operator";
}

export const authApi = {
  async login(payload: LoginPayload) {
    const { data } = await httpClient.post("/auth/login", payload);
    return data.data as { token: string; user: { id: string; name: string; email: string; role: "admin" | "operator" } };
  },

  async register(payload: RegisterPayload) {
    const { data } = await httpClient.post("/auth/register", payload);
    return data.data;
  },

  async me() {
    const { data } = await httpClient.get("/auth/me");
    return data.data as { id: string; name: string; email: string; role: "admin" | "operator" };
  },
};


