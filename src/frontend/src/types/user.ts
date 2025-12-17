export type UserRole = "admin" | "zelador" | "engenheiro";

export interface User {
  id: string;
  name: string;
  role: UserRole;
  username: string;
}

export interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}
