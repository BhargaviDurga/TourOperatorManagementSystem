export interface User {
    id?: string;  // Changed from number to string
    username: string;
    email: string;
    password: string;
    name?: string;
    role: string;
  }
  
  export interface LoginUser {
    username: string;
    password: string;
  }
  
  export interface AuthResponse {
    token: string;
    user: User;
  }