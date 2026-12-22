export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  nombres: string;
  apellidos: string;
  telefono?: string | null;
}

export interface AuthUsuario {
  usuarioId: number;
  email: string;
  nombres: string;
  apellidos: string;
  roles: string[];
  empresasIds: number[];
  tiendasIds: number[];
}

export interface AuthResponse {
  token: string;
  tipo: string;
  expiraEn: string;
  usuario: AuthUsuario;
}
